// Load one immutable catalogue before the portfolio's existing scripts initialise.
(async()=>{
 const token=new URLSearchParams(location.search).get('preview');
 const request=async(url)=>{const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(7000)});if(!r.ok)throw Error('Content unavailable');return r.json();};
 let content,expiresAt;
 try{
  const config=await request('/content-config.json');
  if(config.firebaseProjectId){
   try{const path=token?'previews/'+encodeURIComponent(token):'vivaha/live';
    if(token&&!/^[a-f0-9]{32}$/.test(token))throw Error('Invalid preview');
    const doc=await request('https://firestore.googleapis.com/v1/projects/'+encodeURIComponent(config.firebaseProjectId)+'/databases/(default)/documents/'+path);
    expiresAt=doc.fields.expiresAt?.timestampValue;
    if(token&&(!expiresAt||Date.parse(expiresAt)<=Date.now()))throw Error('Expired preview');
    content=JSON.parse(doc.fields.contentJson.stringValue);
   }catch(error){if(token)throw error;}
  }else if(token)throw Error('Preview is not available yet');
  if(!content)content=await request('/content-defaults.json');
  if(content.schemaVersion!==1||!Array.isArray(content.sections)||!Array.isArray(content.albums))throw Error('Invalid catalogue');
  globalThis.VIVAHA_CONTENT=content;
 }catch(error){
  if(token){const panel=document.createElement('main');panel.style.cssText='min-height:100vh;display:grid;place-content:center;text-align:center;background:#f4f1eb;color:#576249;padding:30px';const title=document.createElement('h1');title.textContent='This preview is unavailable.';const copy=document.createElement('p');copy.textContent='The link may have expired. Create a fresh preview in Photo Studio.';const link=document.createElement('a');link.href='/';link.textContent='Visit the published website';panel.append(title,copy,link);document.body.replaceChildren(panel);return;}
  // Preserve the bundled website when its catalogue cannot be reached.
 }
 const section=id=>content?.sections.find(s=>s.id===id);
 const img=p=>{const image=document.createElement('img');image.src=p.src;image.alt=p.alt;image.loading='lazy';image.width=640;image.height=800;image.style.objectPosition=p.position;return image;};
 const category=document.body.dataset.portfolio;
 const hero=section(category+'-hero'),matrix=document.querySelector('#fashion-matrix');
 if(hero&&matrix){matrix.replaceChildren(...Array.from({length:hero.photos.length?15:0},(_,i)=>{const p=hero.photos[i%hero.photos.length],tile=document.createElement('div');tile.className='matrix-tile';tile.dataset.photo=String(i%hero.photos.length);tile.append(img(p));return tile;}));}
 const prints=section('weddings-polaroids'),track=document.querySelector('.polaroid-track');
 if(prints&&track)track.replaceChildren(...prints.photos.map((p,i)=>{const button=document.createElement('button');button.type='button';button.className='rope-polaroid';button.dataset.project=p.albumId;button.style.setProperty('--tilt',(i%2?5:-6)+'deg');button.setAttribute('aria-label','Open '+p.caption+' gallery');const clip=document.createElement('span');clip.className='polaroid-clip';clip.setAttribute('aria-hidden','true');const name=document.createElement('span');name.className='polaroid-name';name.textContent=p.caption;button.append(clip,img(p),name);return button;}));
 const stories=section('weddings-stories'),grid=document.querySelector('.wedding-collection .reels-grid');
 if(stories&&grid)grid.replaceChildren(...stories.photos.map(p=>{const article=document.createElement('article');article.className='reel-card';const button=document.createElement('button');button.type='button';button.className='wedding-album';button.dataset.project=p.albumId;const name=document.createElement('span');name.textContent=p.caption;button.append(img(p),name);article.append(button);return article;}));
 const strip=section('fashion-filmstrip');if(strip)for(const group of document.querySelectorAll('.film-group'))group.replaceChildren(...strip.photos.map(p=>{const frame=document.createElement('div');frame.className='film-frame';frame.append(img(p));return frame;}));
 const weddingVideos=section('weddings-videos'),filmViewport=document.querySelector('.film-viewport');
 const videoElement=p=>{const video=document.createElement('video');video.src=p.src;video.muted=true;video.autoplay=true;video.playsInline=true;video.preload='metadata';video.tabIndex=0;video.setAttribute('aria-label',p.caption||p.alt);if(p.poster)video.poster=p.poster;return video;};
 if(weddingVideos&&filmViewport){filmViewport.replaceChildren(...weddingVideos.photos.map(p=>{const slide=document.createElement('div');slide.className='film-slide';slide.setAttribute('role','group');slide.setAttribute('aria-roledescription','slide');const frame=document.createElement('div');frame.className='cinema-frame';const screen=document.createElement('div');screen.className='cinema-screen';screen.append(videoElement(p));const sound=document.createElement('button');sound.type='button';sound.className='film-sound';sound.textContent='Unmute';sound.setAttribute('aria-label','Unmute wedding video');frame.append(screen,sound);slide.append(frame);return slide;}));if(!weddingVideos.photos.length)filmViewport.closest('.wedding-film').hidden=true;}
 const fashionVideos=section('fashion-videos'),reels=document.querySelector('#reels .reels-grid');
 if(fashionVideos&&reels)reels.replaceChildren(...fashionVideos.photos.map(p=>{const card=document.createElement('article');card.className='reel-card';const video=videoElement(p);video.loop=true;card.append(video);return card;}));
 if(token){const banner=document.createElement('aside');banner.textContent='Temporary preview · expires '+new Date(expiresAt).toLocaleString();banner.style.cssText='position:fixed;bottom:10px;left:50%;transform:translateX(-50%);z-index:10000;background:#394b30;color:white;border-radius:30px;padding:12px 20px;font:11px Arial;max-width:90vw;text-align:center';document.body.append(banner);
  document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a)return;const u=new URL(a.href,document.baseURI);if(u.origin===location.origin){u.searchParams.set('preview',token);a.href=u.href;}},true);
 }
 for(const placeholder of document.querySelectorAll('script[data-src]')){await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=placeholder.dataset.src;script.onload=resolve;script.onerror=reject;document.head.append(script);});}
 globalThis.VIVAHA_CONTENT_READY=true;
})().catch(error=>console.error('Portfolio could not initialise:',error));
