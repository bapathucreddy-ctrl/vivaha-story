// A fixed concave gallery wall, matching the original perspective reference.
function createGalleryLayout(width, height, albumCount) {
  const columns=width<700?3:5;
  const firstCenter=(columns-1)/2;
  const travel=Math.max(0,albumCount-columns);
  const unit=height/900;
  const viewWidth=width/unit;
  const sceneScale=width<700?Math.min(1,viewWidth/760):1;
  const focal=960*unit*sceneScale;
  const photoWidth=500,photoHeight=690,pitch=550;
  function depth(x){return 1200+1200*Math.exp(-Math.pow(x/1600,2));}
  function screen(x,y,z){return {x:width/2+x*focal/z,y:height*.39+y*focal/z};}
  return {
    columns,firstCenter,travel,
    wallPoint(x,y=540){return screen(x,y,depth(x));},
    pose(index,progress) {
      const worldX=(index-firstCenter-progress*travel)*pitch;
      const z=depth(worldX);
      // Each picture is a rigid, upright plane tangent to the curved wall.
      // The shallower depth range keeps the centre portraits readable.
      const slope=-2400*worldX/(1600*1600)*Math.exp(-Math.pow(worldX/1600,2));
      const yaw=Math.atan(slope),cos=Math.cos(yaw),sin=Math.sin(yaw);
      const point=(u,v)=>screen(worldX+u*cos,v,z+u*sin);
      const corners=[point(-photoWidth/2,-photoHeight/2),point(photoWidth/2,-photoHeight/2),point(photoWidth/2,photoHeight/2),point(-photoWidth/2,photoHeight/2)];
      const xs=corners.map(p=>p.x),ys=corners.map(p=>p.y),centre=screen(worldX,0,z);
      return {
        ...centre,width:photoWidth,height:photoHeight,point,corners,depth:z,yaw,opacity:1,
        bounds:{left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys)}
      };
    }
  };
}

(() => {
  const canvas = document.querySelector('#photo-ribbon');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const stage = document.querySelector('.preface-stage');
  const preface = document.querySelector('.preface');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const category = document.body.dataset.gallery === 'fashion' ? 'fashion' : 'weddings';
  const assetBase = document.body.dataset.assetBase || '';
  const opening=globalThis.VIVAHA_CONTENT?.sections.find(s=>s.id===category+'-opening');
  const sequence=opening?opening.photos.map(p=>({...projects.find(a=>a.id===p.albumId),entryCover:p.src})).filter(a=>a.id&&a.photos.length):projects.filter(album=>album.category===category);

  const coverLayer = document.querySelector('.album-covers');
  const coverButtons = new Map(sequence.map(album => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'album-cover';
    button.dataset.album = album.id;
    button.setAttribute('aria-label', `Open ${album.title} album`);
    button.title = `View ${album.title}`;
    button.addEventListener('click', () => openAlbum(album.id, button));
    coverLayer.append(button);
    return [album.id, button];
  }));
  const photos = new Map();
  let width=1,height=1,target=0,progress=0,pending=0,lastFrame=0,layout;
  const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
  const coverId = album => album.entryCover || (album.id === 'niharika' ? 39 : album.cover);

  function imageTriangle(photo, source, destination) {
    const [s0,s1,s2]=source,[d0,d1,d2]=destination;
    const a=s1.x-s0.x,b=s1.y-s0.y,c=s2.x-s0.x,d=s2.y-s0.y;
    const det=a*d-b*c;
    const e=d1.x-d0.x,f=d1.y-d0.y,g=d2.x-d0.x,h=d2.y-d0.y;
    const aa=(e*d-g*b)/det,cc=(g*a-e*c)/det;
    const bb=(f*d-h*b)/det,dd=(h*a-f*c)/det;
    // Offset every triangle edge by a full pixel. Radial padding barely moved
    // the long edges of narrow strips, exposing pale rasterisation seams.
    const winding=(d1.x-d0.x)*(d2.y-d0.y)-(d1.y-d0.y)*(d2.x-d0.x)>0?1:-1;
    const padded=destination.map((p,index)=>{
      const previous=destination[(index+2)%3],next=destination[(index+1)%3];
      const normal=(a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)||1;return {x:winding*dy/length,y:-winding*dx/length};};
      const n0=normal(previous,p),n1=normal(p,next);
      const amount=1.1/Math.max(.00001,1+n0.x*n1.x+n0.y*n1.y);
      return {x:p.x+(n0.x+n1.x)*amount,y:p.y+(n0.y+n1.y)*amount};
    });
    ctx.save();ctx.beginPath();padded.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.clip();
    ctx.transform(aa,bb,cc,dd,d0.x-aa*s0.x-cc*s0.y,d0.y-bb*s0.x-dd*s0.y);
    ctx.drawImage(photo,0,0);ctx.restore();
  }
  function drawPhoto(album, pose) {
    const button=coverButtons.get(album.id);
    const bounds=pose.bounds;
    button.hidden=bounds.right<0 || bounds.left>width;
    if(button.hidden)return;
    const boxWidth=bounds.right-bounds.left,boxHeight=bounds.bottom-bounds.top;
    Object.assign(button.style,{
      left:`${bounds.left}px`,top:`${bounds.top}px`,width:`${boxWidth}px`,height:`${boxHeight}px`,
      clipPath:`polygon(${pose.corners.map(p=>`${(p.x-bounds.left)/boxWidth*100}% ${(p.y-bounds.top)/boxHeight*100}%`).join(',')})`,opacity:'1'
    });
    const photo=photos.get(coverId(album));
    if(!photo?.complete || !photo.naturalWidth)return;
    // One consistent portrait aperture; cropping never changes while scrolling.
    // Rakesh's landscape photograph is anchored on the bride rather than its centre.
    const aspect=pose.width/pose.height;
    let cropWidth=photo.naturalWidth,cropHeight=photo.naturalHeight;
    if(cropWidth/cropHeight>aspect)cropWidth=cropHeight*aspect;
    else cropHeight=cropWidth/aspect;
    const anchor=album.id==='rakesh'?.37:.5;
    const cropX=clamp(photo.naturalWidth*anchor-cropWidth/2,0,photo.naturalWidth-cropWidth);
    const cropY=(photo.naturalHeight-cropHeight)/2;
    // Rasterise the rigid perspective plane without any surrounding frame.
    ctx.save();ctx.beginPath();pose.corners.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.clip();
    const strips=18;
    for(let i=0;i<strips;i++) {
      const u0=-pose.width/2+pose.width*i/strips,u1=-pose.width/2+pose.width*(i+1)/strips;
      const a=pose.point(u0,-pose.height/2),b=pose.point(u1,-pose.height/2);
      const c=pose.point(u1,pose.height/2),d=pose.point(u0,pose.height/2);
      const sx0=cropX+cropWidth*i/strips,sx1=cropX+cropWidth*(i+1)/strips;
      imageTriangle(photo,[{x:sx0,y:cropY},{x:sx1,y:cropY},{x:sx1,y:cropY+cropHeight}],[a,b,c]);
      imageTriangle(photo,[{x:sx0,y:cropY},{x:sx1,y:cropY+cropHeight},{x:sx0,y:cropY+cropHeight}],[a,c,d]);
    }
    ctx.restore();
  }
  function draw() {
    ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);
    ctx.clearRect(0,0,width,height);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    const floor=ctx.createLinearGradient(0,0,0,height);
    floor.addColorStop(0,'#f2f1eb');floor.addColorStop(.55,'#e5e5db');floor.addColorStop(1,'#efeee8');
    ctx.fillStyle=floor;ctx.fillRect(0,0,width,height);
    // The wall geometry is stationary; only the albums travel along it.
    ctx.beginPath();ctx.moveTo(-width,-height);ctx.lineTo(width*2,-height);
    for(let x=9000;x>=-9000;x-=90){const p=layout.wallPoint(x);ctx.lineTo(p.x,p.y);}
    ctx.closePath();ctx.fillStyle='#f8f8f2';ctx.shadowColor='rgba(83,87,62,.1)';
    ctx.shadowBlur=22;ctx.shadowOffsetY=9;ctx.fill();ctx.shadowColor='transparent';
    const visible=sequence.map((album,index)=>({album,pose:layout.pose(index,progress)})).sort((a,b)=>b.pose.depth-a.pose.depth);
    visible.forEach(({album,pose},index)=>{coverButtons.get(album.id).style.zIndex=String(index+1);drawPhoto(album,pose);});
  }
  function animate(now) {
    pending=0;
    const elapsed=lastFrame?Math.min(now-lastFrame,50):1000/60;
    lastFrame=now;
    // Time-based easing behaves consistently on 60 Hz and 120 Hz displays.
    const amount=1-Math.exp(-elapsed/125);
    progress=motion.matches?target:progress+(target-progress)*amount;
    if(Math.abs(target-progress)<.00005)progress=target;
    draw();
    if(progress!==target)pending=requestAnimationFrame(animate);else lastFrame=0;
  }
  function requestDraw(){if(!pending)pending=requestAnimationFrame(animate);}
  function onScroll() {
    target=clamp(scrollY/Math.max(1,preface.offsetHeight-stage.offsetHeight),0,1);
    requestDraw();
  }
  function goTo(value) {
    scrollTo({top:clamp(value,0,1)*(preface.offsetHeight-stage.offsetHeight),behavior:motion.matches?'instant':'smooth'});
  }
  function resize() {
    width=stage.clientWidth;height=stage.clientHeight;
    const dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    layout=createGalleryLayout(width,height,sequence.length);
    onScroll();
  }
  function resetOpening() {
    target=progress=lastFrame=0;
    window.scrollTo({top:0,left:0,behavior:'instant'});
    requestDraw();
  }
  // Browser scroll restoration must not start a refreshed page halfway through.
  if('scrollRestoration' in history)history.scrollRestoration='manual';
  window.scrollTo({top:0,left:0,behavior:'instant'});
  for(const id of new Set(sequence.map(coverId))) {
    const photo=new Image();photo.onload=requestDraw;
    photo.src=typeof id==='string'&&id.startsWith('https:')?id:`${assetBase}images/${String(id).padStart(3,'0')}-1600.jpg`;photos.set(id,photo);
  }
  if(['#home','#main','#portfolio','#intro','#about','#contact','#top'].includes(location.hash)) {
    location.replace(`main.html${location.hash}`);return;
  }
  const dialog = document.querySelector('#album-dialog');
  const albumPhoto = document.querySelector('#album-photo');
  const thumbnails = document.querySelector('#album-thumbnails');
  let activeAlbum=null, photoIndex=0, albumTrigger=null, swipeX=0, routeClosing=false;
  const imageUrl = (id,size=1600) => typeof id==='string'&&id.startsWith('https:')?id:`${assetBase}images/${String(id).padStart(3,'0')}-${size}.jpg`;
  function showAlbumPhoto(index) {
    photoIndex=(index+activeAlbum.photos.length)%activeAlbum.photos.length;
    albumPhoto.src=imageUrl(activeAlbum.photos[photoIndex]);
    albumPhoto.alt=`${activeAlbum.title} — photograph ${photoIndex+1}`;
    document.querySelector('#album-position').textContent=`${String(photoIndex+1).padStart(2,'0')} / ${String(activeAlbum.photos.length).padStart(2,'0')}`;
    [...thumbnails.children].forEach((button,i)=>button.setAttribute('aria-pressed',String(i===photoIndex)));
    document.querySelector('#album-prev').hidden=activeAlbum.photos.length<2;
    document.querySelector('#album-next').hidden=activeAlbum.photos.length<2;
    thumbnails.children[photoIndex]?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  function openAlbum(id,trigger,pushRoute=true) {
    const album=sequence.find(album=>album.id===id);
    if(!album||!album.photos.length)return;
    activeAlbum=album;albumTrigger=trigger || coverButtons.get(id);
    document.querySelector('#album-title').textContent=album.title;
    document.querySelector('#album-category').textContent=album.label;
    document.querySelector('#album-website').href=`main.html?album=${encodeURIComponent(album.id)}${new URLSearchParams(location.search).has("preview")?"&preview="+encodeURIComponent(new URLSearchParams(location.search).get("preview")):""}#portfolio`;
    thumbnails.replaceChildren(...album.photos.map((id,index)=>{
      const button=document.createElement('button');button.type='button';
      button.setAttribute('aria-label',`View photograph ${index+1}`);
      const image=new Image();image.src=imageUrl(id,640);image.alt='';image.loading='lazy';
      button.append(image);button.addEventListener('click',()=>showAlbumPhoto(index));return button;
    }));
    if(!dialog.open)dialog.showModal();
    document.body.classList.add('album-open');
    showAlbumPhoto(0);
    if(pushRoute)history.pushState({prefaceAlbum:id},'',`#album=${encodeURIComponent(id)}`);
    document.querySelector('#album-close').focus();
  }
  function closeAlbum() {dialog.close();}
  dialog.addEventListener('close',()=>{
    document.body.classList.remove('album-open');
    if(!routeClosing && location.hash.startsWith('#album=')) {
      if(history.state?.prefaceAlbum)history.back();
      else history.replaceState(null,'',location.pathname+location.search);
    }
    albumTrigger?.focus({preventScroll:true});
  });
  function syncAlbumRoute() {
    const id=location.hash.startsWith('#album=')?decodeURIComponent(location.hash.slice(7)):null;
    if(id)openAlbum(id,null,false);
    else if(dialog.open){routeClosing=true;dialog.close();routeClosing=false;}
  }
  window.addEventListener('popstate',syncAlbumRoute);
  document.querySelector('#album-close').addEventListener('click',closeAlbum);
  document.querySelector('#album-prev').addEventListener('click',()=>showAlbumPhoto(photoIndex-1));
  document.querySelector('#album-next').addEventListener('click',()=>showAlbumPhoto(photoIndex+1));
  dialog.addEventListener('keydown',event=>{
    if(event.key==='ArrowRight'){event.preventDefault();showAlbumPhoto(photoIndex+1);}
    if(event.key==='ArrowLeft'){event.preventDefault();showAlbumPhoto(photoIndex-1);}
  });
  dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeAlbum();}});
  albumPhoto.addEventListener('touchstart',event=>{swipeX=event.changedTouches[0].screenX;},{passive:true});
  albumPhoto.addEventListener('touchend',event=>{const delta=event.changedTouches[0].screenX-swipeX;if(Math.abs(delta)>45)showAlbumPhoto(photoIndex+(delta<0?1:-1));},{passive:true});
  syncAlbumRoute();
  document.querySelector('[data-gallery-reset]')?.addEventListener('click',()=>goTo(0));
  window.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('resize',resize);
  window.addEventListener('pageshow',event=>{if(!event.persisted)resetOpening();});
  motion.addEventListener('change',requestDraw);resize();resetOpening();
})();
