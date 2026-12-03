// Sample without replacement so one turn cannot flip the same tile twice.
function sampleMatrixIndices(length, count, random = Math.random) {
  const values=Array.from({length},(_,index)=>index);
  for(let i=values.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[values[i],values[j]]=[values[j],values[i]];}
  return values.slice(0,Math.min(count,length));
}
(() => {
  const matrix=document.querySelector('#fashion-matrix');
  if(!matrix || typeof fashionMatrixPhotos==='undefined')return;
  if(!fashionMatrixPhotos.length)return;
  const hero=matrix.closest('.hero');
  const tiles=[...matrix.querySelectorAll('.matrix-tile')];
  const button=document.querySelector('#matrix-pause');
  const preference=matchMedia('(prefers-reduced-motion: reduce)');
  const animations=new Set(),reserved=new Set();
  let paused=false,timer=0,batchRunning=false;
  const canMove=()=>!paused&&!preference.matches&&!document.hidden&&
    !document.body.classList.contains('modal-open')&&hero.getBoundingClientRect().bottom>0&&hero.getBoundingClientRect().top<innerHeight;

  for(const tile of tiles) {
    const image=tile.querySelector('img');
    image.style.objectPosition=fashionMatrixPhotos[Number(tile.dataset.photo)].position;
    const fallback=()=>{
      if(image.dataset.fallback)return;
      image.dataset.fallback='true';image.src=document.body.dataset.portfolio==='weddings'?'images/039-640.jpg':'images/033-640.jpg';
    };
    image.addEventListener('error',fallback);
    if(image.complete&&!image.naturalWidth)fallback();
  }
  function stop() {
    clearInterval(timer);timer=0;
    animations.forEach(animation=>animation.cancel());animations.clear();
  }
  function schedule() {
    if(timer||!canMove())return;
    timer=setInterval(()=>{if(!batchRunning&&canMove())void changeBatch();},1000);
    if(!batchRunning)void changeBatch();
  }
  function nextPhoto() {
    const occupied=new Set(tiles.map(tile=>Number(tile.dataset.photo)));
    const available=fashionMatrixPhotos.map((_,index)=>index).filter(index=>!occupied.has(index)&&!reserved.has(index));
    if(!available.length)return null;
    const index=available[Math.floor(Math.random()*available.length)];reserved.add(index);return index;
  }
  async function flip(tile) {
    if(tile.dataset.flipping||!canMove())return;
    const next=nextPhoto();if(next===null)return;
    tile.dataset.flipping='true';
    const image=tile.querySelector('img'),photo=fashionMatrixPhotos[next],turns=[];
    try {
      const replacement=new Image();replacement.decoding='async';replacement.src=new URL(photo.src,document.baseURI).href;
      await replacement.decode();
      if(!canMove())return;
      const axis=Math.random()<.75?'Y':'X';
      const outgoing=image.animate([{transform:`rotate${axis}(0deg)`},{transform:`rotate${axis}(90deg)`}],{duration:220,easing:'ease-in',fill:'forwards'});
      turns.push(outgoing);animations.add(outgoing);await outgoing.finished;
      if(!canMove())return;
      image.src=replacement.src;image.style.objectPosition=photo.position;delete image.dataset.fallback;
      tile.dataset.photo=String(next);tile.dataset.turn=String(Number(tile.dataset.turn||0)+1);
      const incoming=image.animate([{transform:`rotate${axis}(-90deg)`},{transform:`rotate${axis}(0deg)`}],{duration:320,easing:'ease-out',fill:'forwards'});
      turns.push(incoming);animations.add(incoming);await incoming.finished;
    } catch {
      // A failed replacement or cancelled flip keeps a usable photograph visible.
    } finally {
      turns.forEach(animation=>{animation.cancel();animations.delete(animation);});
      delete tile.dataset.flipping;reserved.delete(next);
    }
  }
  async function changeBatch() {
    if(!canMove())return;
    batchRunning=true;
    try {
      const [index]=sampleMatrixIndices(tiles.length,1);
      await flip(tiles[index]);
    } finally {batchRunning=false;schedule();}
  }
  function sync() {
    if(button){button.hidden=preference.matches;button.textContent=paused?'Play images':'Pause images';button.setAttribute('aria-pressed',String(paused));}
    if(!canMove())stop();else schedule();
  }
  button?.addEventListener('click',()=>{paused=!paused;sync();});
  matrix.addEventListener('focusin',()=>{paused=true;sync();});
  matrix.addEventListener('focusout',()=>{paused=false;sync();});
  preference.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
  if('IntersectionObserver' in window)new IntersectionObserver(sync,{threshold:.1}).observe(hero);
  else window.addEventListener('scroll',sync,{passive:true});
  sync();
})();

// Six silent reels start together when their section enters view.
(() => {
  const section=document.querySelector('#reels');
  const reels=[...document.querySelectorAll('.reels-grid video')];
  if(!section||!reels.length)return;
  let visible=false,held=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  function syncReels(){
    const play=visible&&!document.hidden&&!held&&!reduced.matches;
    for(const reel of reels){reel.muted=true;if(play)void reel.play().catch(()=>{});else reel.pause();}
  }
  for(const reel of reels){
    reel.addEventListener('click',()=>{held=!held;syncReels();});
    reel.addEventListener('keydown',event=>{if(event.code==='Space'||event.code==='Enter'){event.preventDefault();held=!held;syncReels();}});
    reel.setAttribute('aria-label',reel.getAttribute('aria-label')+'. Silent looping film. Press Space to pause or play all films.');
  }
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;syncReels();},{threshold:0}).observe(section);
  else {visible=true;syncReels();}
  document.addEventListener('visibilitychange',syncReels);
  reduced.addEventListener('change',syncReels);
})();

// Hovering or scrolling over the trail must not stop its automatic movement.
for(const strip of document.querySelectorAll('.fashion-filmstrip')){
  const subject=document.body.dataset.portfolio==='weddings'?'wedding':'fashion';
  strip.setAttribute('aria-label',`Moving ${subject} photographs. Press Space to pause or resume.`);
  strip.addEventListener('keydown',event=>{if(event.code==='Space'||event.code==='Enter'){event.preventDefault();strip.dataset.paused=String(strip.dataset.paused!=='true');}});
}
