const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const image = (id, size = 1600) => typeof id==='string' && id.startsWith('https:') ? id : `images/${String(id).padStart(3, '0')}-${size}.jpg`;
function previewPhotos(project) {
  return [...new Set([project.cover, ...project.photos])];
}
function previewGroup(cards, phase) {
  return cards.filter((card, index) => (index % 3 === 1) === (phase === 'middle'));
}
// Sources retain each photograph’s project attribution in the downloaded image manifest.
const portfolioCategory = document.body?.dataset?.portfolio || null;
let activeFilter = portfolioCategory || 'all';
let visibleCount = 9;
const grid = $('#portfolio-grid');
let projectOrder = projects.filter(project => !portfolioCategory || project.category === portfolioCategory);
let portfolioPaused = false;
let portfolioSequence = { cards: [], phase: 'outer', step: 0, busy: false };
function renderPortfolio() {
  if(!grid)return;
  const filtered = projectOrder.filter(project => activeFilter === 'all' || project.category === activeFilter);
  const visible = filtered.slice(0, visibleCount);
  grid.replaceChildren(...visible.map((project, index) => {
    const card = document.createElement('button');
    card.className = 'portfolio-card';
    card.dataset.project = project.id;
    const frames = previewPhotos(project);
    if ($('#portfolio-pause')) { card.dataset.preview = frames.join(','); card.dataset.frame = '0'; card.dataset.turn = '0'; }
    card.style.animationDelay = `${Math.min(index, 5) * 45}ms`;
    card.setAttribute('aria-label', `View ${project.title} photographs`);
    const wrap = document.createElement('div'); wrap.className = 'image-wrap';
    const photo = document.createElement('img'); photo.src = image(project.cover,640); photo.alt = project.alt; photo.loading = 'lazy'; photo.width = 640; photo.height = 800;
    wrap.append(photo);
    const meta = document.createElement('div'); meta.className='card-meta';
    const text = document.createElement('div'); const title=document.createElement('h3');title.textContent=project.title;const label=document.createElement('p');label.textContent=project.label;text.append(title,label);
    meta.append(text);card.append(wrap,meta);return card;
  }));
  portfolioSequence = { cards: [...grid.children].filter(card => card.dataset.preview), phase: 'outer', step: 0, busy: false };
  $('#portfolio-count').textContent = `${String(visible.length).padStart(2,'0')} / ${String(filtered.length).padStart(2,'0')} stories`;
  $('#load-more').hidden = visible.length >= filtered.length;
  const pause = $('#portfolio-pause');
  if (pause) pause.hidden = reducedMotion.matches || !$('.portfolio-card[data-preview]', grid);
}
function setFilter(filter) {activeFilter=filter;visibleCount=9;$$('[data-filter]').forEach(button=>{const selected=button.dataset.filter===filter;button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));});renderPortfolio();}
$$('[data-filter]').forEach(button => button.addEventListener('click',()=>setFilter(button.dataset.filter)));
$$('[data-filter-link]').forEach(link=>link.addEventListener('click',()=>setFilter(link.dataset.filterLink)));
$('#load-more')?.addEventListener('click',()=>{const firstNewIndex=visibleCount;visibleCount+=9;renderPortfolio();$$('.portfolio-card')[firstNewIndex]?.focus({preventScroll:true});});
$('#shuffle-stories')?.addEventListener('click',event=>{for(let i=projectOrder.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[projectOrder[i],projectOrder[j]]=[projectOrder[j],projectOrder[i]];}visibleCount=9;renderPortfolio();$('#portfolio-count').textContent='A new arrangement. '+$('#portfolio-count').textContent;event.currentTarget.animate([{transform:'rotate(0)'},{transform:'rotate(-5deg)'},{transform:'rotate(4deg)'},{transform:'rotate(0)'}],{duration:420,easing:'ease-out'});});
const moodWords={natural:'true colour',golden:'golden hour',dreamy:'soft focus'};
$$('[data-mood]').forEach(button=>button.addEventListener('click',()=>{const mood=button.dataset.mood;$$('[data-mood]').forEach(chip=>{const selected=chip===button;chip.classList.toggle('mood-selected',selected);chip.setAttribute('aria-pressed',String(selected));});document.body.dataset.mood=mood;$('#mood-status').textContent=`Showing photographs in ${moodWords[mood]}.`;}));
grid?.addEventListener('pointermove',event=>{if(!matchMedia('(pointer:fine)').matches)return;const wrap=event.target.closest('.image-wrap');if(!wrap)return;const rect=wrap.getBoundingClientRect();wrap.style.setProperty('--pointer-x',`${event.clientX-rect.left}px`);wrap.style.setProperty('--pointer-y',`${event.clientY-rect.top}px`);});
renderPortfolio();

// One matrix-wide clock alternates all outer columns with the entire middle column.
function canPreview(card) {
  const bounds = card.getBoundingClientRect();
  return card.isConnected && !document.hidden && !reducedMotion.matches && !portfolioPaused &&
    !document.body.classList.contains('modal-open') && bounds.bottom > 0 && bounds.top < window.innerHeight &&
    !card.matches(':hover, :focus-within');
}
async function cyclePreview(card, photo) {
  if (!card.isConnected || card.dataset.loadingPreview) return;
  card.dataset.loadingPreview = 'true';
  const frames = card.dataset.preview.split(',').map(Number);
  const next = (Number(card.dataset.frame) + 1) % frames.length;
  const animated = canPreview(card);
  const wrap = $('.image-wrap', card);
  const animations = [];
  try {
    if (animated) {
      wrap.classList.add('is-flipping');
      animations.push(wrap.animate([
        {transform:'perspective(1100px) rotateY(0deg)'},
        {transform:'perspective(1100px) rotateY(90deg)'}
      ], {duration:450, easing:'ease-in', fill:'forwards'}));
      await animations[0].finished;
    }
    if (!card.isConnected) return;
    const cover = $('img', wrap);
    cover.src = photo.src;
    cover.alt = `${projects.find(project => project.id === card.dataset.project).title} — album preview`;
    card.dataset.frame = String(next);
    card.dataset.turn = String(Number(card.dataset.turn) + 1);
    if (animated) {
      animations.push(wrap.animate([
        {transform:'perspective(1100px) rotateY(-90deg)'},
        {transform:'perspective(1100px) rotateY(0deg)'}
      ], {duration:450, easing:'ease-out', fill:'forwards'}));
      await animations[1].finished;
    }
  } catch {
    // A failed image or paused flip leaves the last loaded photograph visible.
  } finally {
    animations.forEach(animation => animation.cancel());
    wrap.classList.remove('is-flipping');
    delete card.dataset.loadingPreview;
  }
}
async function cyclePortfolioGroup(sequence) {
  if (sequence.busy || !sequence.cards.some(canPreview)) return;
  let group = previewGroup(sequence.cards, sequence.phase);
  const length = Math.max(0, ...group.map(card => card.dataset.preview.split(',').length));
  if (sequence.step >= length) {
    sequence.phase = sequence.phase === 'outer' ? 'middle' : 'outer';
    group = previewGroup(sequence.cards, sequence.phase);
    if (!group.length) { sequence.phase = 'outer'; group = previewGroup(sequence.cards, sequence.phase); }
    sequence.step = 0;
    group.forEach(card => { card.dataset.turn = '0'; });
  }
  if (!group.some(canPreview) || group.some(card => card.matches(':hover, :focus-within'))) return;
  sequence.busy = true;
  try {
    // Decode the entire group before starting, so slow images cannot stagger the flips.
    const photos = await Promise.all(group.map(async card => {
      const frames = card.dataset.preview.split(',').map(Number);
      const photo = new Image(640, 800);
      photo.src = image(frames[(Number(card.dataset.frame) + 1) % frames.length], 640);
      await photo.decode();
      return photo;
    }));
    if (!sequence.cards.every(card => card.isConnected) || !group.some(canPreview) ||
        group.some(card => card.matches(':hover, :focus-within'))) return;
    await Promise.all(group.map((card, index) => cyclePreview(card, photos[index])));
    sequence.step++;
  } catch {
    // Keep the current group in place if any next image fails to load.
  } finally { sequence.busy = false; }
}
function pausePortfolio() {
  $$('.is-flipping', grid).forEach(wrap => wrap.getAnimations().forEach(animation => animation.cancel()));
}
$('#portfolio-pause')?.addEventListener('click', event => {
  portfolioPaused = !portfolioPaused;
  event.currentTarget.textContent = portfolioPaused ? 'Play photos' : 'Pause photos';
  event.currentTarget.setAttribute('aria-pressed', String(portfolioPaused));
  if (portfolioPaused) pausePortfolio();
});
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) pausePortfolio();
  const pause = $('#portfolio-pause');
  if (pause) pause.hidden = reducedMotion.matches || !$('.portfolio-card[data-preview]', grid);
});
setInterval(() => { void cyclePortfolioGroup(portfolioSequence); }, 3500);

// Only pages with slideshow controls need the slideshow timer.
if (document.querySelector('#slide-pause')) {
// Hero: timing pauses for hidden tabs, keyboard focus, and reduced motion preferences.
let slide=0,elapsed=0,lastTick=performance.now(),paused=reducedMotion.matches;
const heroPhotos=$$('.hero-image');
const captions=portfolioCategory==='fashion'?['The art of expression','Colour, character, confidence','A presence of your own']:['A moment before forever','In your own little world','The beauty of becoming'];
function showSlide(next){slide=(next+heroPhotos.length)%heroPhotos.length;heroPhotos.forEach((photo,index)=>photo.classList.toggle('active',index===slide));$('#slide-number').textContent=String(slide+1).padStart(2,'0');$('#hero-photo-title').textContent=captions[slide];elapsed=0;$('#slide-progress').style.width='0%';}
function updatePause(){const button=$('#slide-pause');button.textContent=paused?'▷':'Ⅱ';button.setAttribute('aria-label',paused?'Play slideshow':'Pause slideshow');button.setAttribute('aria-pressed',String(paused));}
$('#slide-prev').addEventListener('click',()=>showSlide(slide-1));$('#slide-next').addEventListener('click',()=>showSlide(slide+1));$('#slide-pause').addEventListener('click',()=>{paused=!paused;updatePause();});updatePause();
function tick(now){const delta=Math.min(now-lastTick,100);lastTick=now;if(!paused&&!document.hidden&&!$('.slide-controls').contains(document.activeElement)&&!document.body.classList.contains('modal-open')){elapsed+=delta;$('#slide-progress').style.width=`${Math.min(100,elapsed/75)}%`;if(elapsed>=7500)showSlide(slide+1);}requestAnimationFrame(tick);}requestAnimationFrame(tick);

}

// Project viewer, including focus restoration, keyboard support and touch navigation.
const gallery=$('#gallery-dialog');let currentProject=null,photoIndex=0,returnFocus=null,touchStart=0;
function showPhoto(index){if($('#gallery-photo-grid'))gallery.dataset.view='photo';photoIndex=(index+currentProject.photos.length)%currentProject.photos.length;const id=currentProject.photos[photoIndex];$('#gallery-image').src=image(id);$('#gallery-image').alt=`${currentProject.title} — photograph ${photoIndex+1}`;$('#gallery-position').textContent=`${String(photoIndex+1).padStart(2,'0')} / ${String(currentProject.photos.length).padStart(2,'0')}`;$$('#gallery-thumbnails button').forEach((button,i)=>{button.classList.toggle('active',i===photoIndex);button.setAttribute('aria-pressed',String(i===photoIndex));});$('#gallery-prev').hidden=currentProject.photos.length<2;$('#gallery-next').hidden=currentProject.photos.length<2;}
function openGallery(id,trigger){currentProject=projects.find(project=>project.id===id);if(!currentProject||!currentProject.photos.length)return;returnFocus=trigger;$('#gallery-title').textContent=currentProject.title;$('#gallery-category').textContent=currentProject.label;$('#gallery-thumbnails').replaceChildren(...currentProject.photos.map((id,index)=>{const button=document.createElement('button');button.setAttribute('aria-label',`View photograph ${index+1}`);const photo=document.createElement('img');photo.src=image(id,640);photo.alt='';photo.loading='lazy';button.append(photo);button.addEventListener('click',()=>showPhoto(index));return button;}));showPhoto(0);renderGalleryGrid();gallery.showModal();document.body.classList.add('modal-open');$('#gallery-close').focus();}
// Wedding albums open as a complete grid; select a frame for a closer look.
function renderGalleryGrid() {
  const photoGrid = $('#gallery-photo-grid');
  if (!photoGrid) return;
  photoGrid.replaceChildren(...currentProject.photos.map((id, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', `Enlarge ${currentProject.title} — photograph ${index + 1}`);
    const photo = document.createElement('img');
    photo.src = image(id, 640);
    photo.alt = `${currentProject.title} — photograph ${index + 1}`;
    photo.width = 640; photo.height = 800; photo.loading = 'lazy';
    button.append(photo);
    button.addEventListener('click', () => {
      showPhoto(index);
      $('#gallery-grid-back').focus({preventScroll:true});
      gallery.scrollTop = 0;
    });
    return button;
  }));
  $('#gallery-grid-summary').textContent = `${currentProject.photos.length} ${currentProject.photos.length === 1 ? 'photograph' : 'photographs'} · Select a frame for a closer look`;
  gallery.dataset.view = 'grid';
  gallery.scrollTop = 0;
}
$('#gallery-grid-back')?.addEventListener('click', () => {
  gallery.dataset.view = 'grid';
  $('#gallery-photo-grid').children[photoIndex]?.focus({preventScroll:true});
});
document.addEventListener('click',event=>{const card=event.target.closest('[data-project]');if(card)openGallery(card.dataset.project,card);});
$('#gallery-prev').addEventListener('click',()=>showPhoto(photoIndex-1));$('#gallery-next').addEventListener('click',()=>showPhoto(photoIndex+1));$('#gallery-close').addEventListener('click',()=>gallery.close());gallery.addEventListener('keydown',event=>{if(gallery.dataset.view==='grid')return;if(event.key==='ArrowRight'){event.preventDefault();showPhoto(photoIndex+1);}if(event.key==='ArrowLeft'){event.preventDefault();showPhoto(photoIndex-1);}});gallery.addEventListener('close',()=>{document.body.classList.remove('modal-open');returnFocus?.focus({preventScroll:true});});$('#gallery-image').addEventListener('touchstart',event=>{touchStart=event.changedTouches[0].screenX;},{passive:true});$('#gallery-image').addEventListener('touchend',event=>{const delta=event.changedTouches[0].screenX-touchStart;if(Math.abs(delta)>45)showPhoto(photoIndex+(delta<0?1:-1));},{passive:true});

// Mobile navigation.
const menuToggle=$('.menu-toggle'),mobileMenu=$('#mobile-menu');
function closeMenu(){menuToggle.setAttribute('aria-expanded','false');mobileMenu.hidden=true;menuToggle.setAttribute('aria-label','Open navigation');}
menuToggle.addEventListener('click',()=>{const opening=mobileMenu.hidden;mobileMenu.hidden=!opening;menuToggle.setAttribute('aria-expanded',String(opening));menuToggle.setAttribute('aria-label',opening?'Close navigation':'Open navigation');});$$('a,button',mobileMenu).forEach(link=>link.addEventListener('click',closeMenu));document.addEventListener('keydown',event=>{if(event.key==='Escape')closeMenu();});

// Enquiry composer. The user chooses the external channel; there is no pretend submission.
const enquiry=$('#enquiry-dialog'),form=$('#enquiry-form');let enquiryTrigger;
$$('[data-enquire]').forEach(button=>button.addEventListener('click',()=>{enquiryTrigger=button;enquiry.showModal();document.body.classList.add('modal-open');}));$('#enquiry-close').addEventListener('click',()=>enquiry.close());enquiry.addEventListener('click',event=>{if(event.target===enquiry){const rect=enquiry.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)enquiry.close();}});enquiry.addEventListener('close',()=>{document.body.classList.remove('modal-open');enquiryTrigger?.focus({preventScroll:true});});
form.addEventListener('submit',event=>{event.preventDefault();if(!form.reportValidity())return;const data=new FormData(form);const value=name=>String(data.get(name)||'').trim();const text=`Hello Manoj,\n\nI’d love to enquire about ${value('occasion').toLowerCase()}.\n\nName: ${value('name')}\nEmail: ${value('email')}\nPreferred date: ${value('date')||'To be discussed'}\nLocation: ${value('location')||'To be discussed'}\n\n${value('message')||'I’d love to discuss the details with you.'}\n\nSent from The Vivaha Stories portfolio.`;$('#enquiry-summary').textContent=text;$('#send-email').href=`mailto:info@thevivahastories.com?subject=${encodeURIComponent(`${value('occasion')} enquiry — ${value('name')}`)}&body=${encodeURIComponent(text)}`;$('#send-whatsapp').href=`https://wa.me/918977617100?text=${encodeURIComponent(text)}`;form.hidden=true;$('#enquiry-result').hidden=false;$('#send-email').focus();});$('#edit-enquiry').addEventListener('click',()=>{form.hidden=false;$('#enquiry-result').hidden=true;$('input[name=name]').focus();});

// Subtle progressive enhancement: all content is visible if motion or observation is unavailable.
if(!reducedMotion.matches&&'IntersectionObserver'in window){document.body.classList.add('motion-ready');const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target);}},{threshold:.1});$$('.reveal').forEach(element=>observer.observe(element));}
const cursor=$('.cursor-hint');if(matchMedia('(pointer:fine)').matches&&!reducedMotion.matches){document.addEventListener('pointermove',event=>{cursor.style.left=`${event.clientX}px`;cursor.style.top=`${event.clientY}px`;cursor.classList.toggle('visible',!!event.target.closest('.story-card .image-wrap,.portfolio-card .image-wrap,.memory-print[data-album]'));});document.addEventListener('pointerleave',()=>cursor.classList.remove('visible'));}$('#year').textContent=String(new Date().getFullYear());

window.addEventListener('scroll', () => cursor.classList.remove('visible'), {passive:true});

// Album links from the opening gallery land in the same portfolio and viewer.
const linkedAlbum = new URLSearchParams(location.search).get('album');
if (linkedAlbum) {
  const project = projects.find(project => project.id === linkedAlbum);
  if (project) {
    if (portfolioCategory && project.category !== portfolioCategory) {
      const destination = new URL(project.category === 'fashion' ? 'fashion/main.html' : 'main.html', document.baseURI);
      destination.searchParams.set('album', project.id);
      const previewToken=new URLSearchParams(location.search).get('preview');if(previewToken)destination.searchParams.set('preview',previewToken);
      destination.hash = 'portfolio';
      location.replace(destination.href);
    } else {
      setFilter(project.category);
      document.querySelector('#portfolio, #reels')?.scrollIntoView({behavior:'instant'});
      openGallery(project.id, document.querySelector(`[data-project="${project.id}"]`));
    }
  }
}
