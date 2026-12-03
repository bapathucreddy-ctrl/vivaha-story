// Add film-slide elements to the section to extend the carousel.
(() => {
  const viewport = document.querySelector('.film-viewport');
  if (!viewport) return;
  const slides = [...viewport.querySelectorAll('.film-slide')];
  if(!slides.length)return;
  const previous = document.querySelector('#film-prev');
  const next = document.querySelector('#film-next');
  const position = document.querySelector('#film-position');
  const seek = document.querySelector('#film-seek');
  const progressCurve = document.querySelector('.film-progress-played');
  const progressThumb = document.querySelector('.film-progress-thumb');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0, visible = false;
  let dragging = false, dragVideo = null, resumeAfterDrag = false, requestedProgress = null;
  const offset = index => slides[index].offsetLeft - slides[0].offsetLeft;

  const formatTime = seconds => {
    const value = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
    return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`;
  };
  function syncTimeline() {
    if (!seek) return;
    const video = slides[current].querySelector('video');
    const ready = video && video.readyState >= 1 && Number.isFinite(video.duration) && video.duration > 0;
    seek.disabled = !ready;
    if (dragging) return;
    const progress = requestedProgress ?? (ready ? Math.min(1, video.currentTime / video.duration) : 0);
    renderProgress(progress, video);
  }
  function renderProgress(progress, video) {
    seek.value = String(Math.round(progress * 1000));
    progressCurve.style.strokeDasharray = `${progress * 100} 100`;
    progressThumb.setAttribute('cx', String(4 + 252 * progress));
    progressThumb.setAttribute('cy', '22');
    seek.setAttribute('aria-valuetext', `${formatTime(progress * (video?.duration || 0))} of ${formatTime(video?.duration)}`);
  }
  seek?.addEventListener('pointerdown', () => {
    dragging = true;
    dragVideo = slides[current].querySelector('video');
    resumeAfterDrag = !dragVideo.paused;
    dragVideo.pause();
  });
  seek?.addEventListener('input', () => {
    const video = slides[current].querySelector('video');
    if (!video || !Number.isFinite(video.duration)) return;
    requestedProgress = Number(seek.value) / 1000;
    renderProgress(requestedProgress, video);
    if (!dragging) video.currentTime = requestedProgress * video.duration;
  });
  function finishDrag() {
    if (!dragging) return;
    dragging = false;
    if (requestedProgress !== null) dragVideo.currentTime = requestedProgress * dragVideo.duration;
    if (resumeAfterDrag) void dragVideo.play().catch(() => {});
    dragVideo = null;
  }
  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', finishDrag);

  // Start silently in view; keep hidden slides and background tabs paused.
  const manuallyPaused = new WeakSet();
  slides.forEach(slide => {
    const video = slide.querySelector('video');
    if (!video) return;
    video.muted = true;
    video.addEventListener('seeked', () => {
      if (slide === slides[current] && !dragging) { requestedProgress = null; syncTimeline(); }
    });
    for (const name of ['timeupdate', 'loadedmetadata', 'loadeddata', 'canplay', 'progress', 'durationchange']) {
      video.addEventListener(name, () => { if (slide === slides[current]) syncTimeline(); });
    }
    const sound = slide.querySelector('.film-sound');
    const syncSound = () => {
      if (!sound) return;
      sound.textContent = video.muted ? 'Unmute' : 'Mute';
      sound.setAttribute('aria-label', video.muted ? 'Unmute wedding video' : 'Mute wedding video');
      sound.setAttribute('aria-pressed', String(!video.muted));
    };
    sound?.addEventListener('click', () => { video.muted = !video.muted; syncSound(); });
    video.addEventListener('volumechange', syncSound);
    syncSound();
    const togglePlayback = () => {
      if (video.paused) { manuallyPaused.delete(video); void video.play().catch(() => {}); }
      else { manuallyPaused.add(video); video.pause(); }
    };
    video.addEventListener('click', togglePlayback);
    video.addEventListener('keydown', event => {
      if (event.code === 'Space' || event.code === 'Enter') { event.preventDefault(); togglePlayback(); }
    });
  });
  function syncPlayback() {
    slides.forEach((slide, index) => {
      const video = slide.querySelector('video');
      if (!video) return;
      if (index === current && visible && !dragging && !document.hidden && !document.body.classList.contains('modal-open') && !reduced.matches) {
        if (!video.ended && !manuallyPaused.has(video)) void video.play().catch(() => {});
      } else video.pause();
    });
  }

  function sync() {
    const last = current;
    current = slides.reduce((nearest, slide, index) =>
      Math.abs(offset(index) - viewport.scrollLeft) < Math.abs(offset(nearest) - viewport.scrollLeft) ? index : nearest, 0);
    previous.disabled = current === 0;
    next.disabled = current === slides.length - 1;
    position.textContent = `${String(current + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
    slides.forEach((slide, index) => {
      slide.setAttribute('aria-label', `${index + 1} of ${slides.length}`);
      slide.inert = index !== current;
      if (index !== current) slide.querySelector('video')?.pause();
    });
    if (last !== current) { requestedProgress = null; syncPlayback(); }
    syncTimeline();
  }
  function move(delta) {
    const index = Math.max(0, Math.min(slides.length - 1, current + delta));
    viewport.scrollTo({left: offset(index), behavior: reduced.matches ? 'instant' : 'smooth'});
  }
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  // Select, hold, then leave the section on three separate scroll gestures.
  const section = viewport.closest('.wedding-film');
  new ResizeObserver(() => {
    section.style.setProperty('--film-header', `${document.querySelector('.site-header').offsetHeight}px`);
  }).observe(document.querySelector('.site-header'));
  let wheelHeld = false, wheelTimer = 0, sectionStops = 0;
  function holdWheelGesture() {
    wheelHeld = true;
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => { wheelHeld = false; }, 260);
  }
  section.addEventListener('wheel', event => {
    if (event.ctrlKey || dragging || Math.abs(event.deltaY) <= Math.abs(event.deltaX) || Math.abs(event.deltaY) < 4) return;
    if (wheelHeld) { event.preventDefault(); holdWheelGesture(); return; }
    const direction = Math.sign(event.deltaY);
    if (direction > 0 && sectionStops < 2) {
      event.preventDefault();
      sectionStops += 1;
      holdWheelGesture();
      const headerHeight = document.querySelector('.site-header').offsetHeight;
      const bounds = section.getBoundingClientRect();
      const inset = headerHeight + Math.max(0, (innerHeight - headerHeight - bounds.height) / 2);
      window.scrollTo({top:scrollY + bounds.top - inset, behavior:reduced.matches ? 'instant' : 'smooth'});
    } else if (direction > 0) {
      event.preventDefault();
      holdWheelGesture();
      section.nextElementSibling?.scrollIntoView({block:'start', behavior:reduced.matches ? 'instant' : 'smooth'});
    } else sectionStops = 0;
  }, {passive:false});
  viewport.addEventListener('scroll', sync, {passive: true});
  viewport.addEventListener('keydown', event => {
    if (event.target !== viewport) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      move(event.key === 'ArrowRight' ? 1 : -1);
    }
  });
  new ResizeObserver(() => {
    viewport.scrollTo({left: offset(current), behavior: 'instant'});
    sync();
  }).observe(viewport);
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (!visible) sectionStops = 0;
    syncPlayback();
  }, {threshold: .2}).observe(viewport);
  document.addEventListener('visibilitychange', syncPlayback);
  reduced.addEventListener('change', syncPlayback);
  new MutationObserver(syncPlayback).observe(document.body, {attributes:true, attributeFilter:['class']});
  sync();
  syncPlayback();
})();
