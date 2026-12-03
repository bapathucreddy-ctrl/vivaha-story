// Reuse the slideshow's pause state for the theme's CSS motion.
const cinemaPause = document.querySelector('#slide-pause');
function syncCinemaMotion() {
  document.body.classList.toggle('cinema-paused', reducedMotion.matches || cinemaPause?.getAttribute('aria-pressed') === 'true');
}
if (cinemaPause) new MutationObserver(syncCinemaMotion).observe(cinemaPause, { attributes: true, attributeFilter: ['aria-pressed'] });
reducedMotion.addEventListener('change', syncCinemaMotion);
syncCinemaMotion();

// Event-driven parallax stops outside the hero, on pause, and for reduced motion.
const cinemaHero = document.querySelector('.hero');
let cinemaFrame = 0;
window.addEventListener('scroll', () => {
  if (cinemaFrame || document.body.classList.contains('cinema-paused')) return;
  cinemaFrame = requestAnimationFrame(() => {
    const bounds = cinemaHero.getBoundingClientRect();
    if (bounds.bottom > 0) cinemaHero.style.setProperty('--hero-drift', `${Math.min(28, Math.max(0, -bounds.top) * .06)}px`);
    cinemaFrame = 0;
  });
}, { passive: true });

// A separate control keeps the hanging prints independent of older slideshows.
const memoryMotion = document.querySelector('#memory-motion');
if (memoryMotion) {
  memoryMotion.addEventListener('click', () => {
    const paused = memoryMotion.getAttribute('aria-pressed') !== 'true';
    memoryMotion.setAttribute('aria-pressed', String(paused));
    document.querySelector('.memory-wall').classList.toggle('memories-paused', paused);
    memoryMotion.innerHTML = paused ? 'Resume gentle motion <span aria-hidden="true">▷</span>' : 'Pause gentle motion <span aria-hidden="true">Ⅱ</span>';
  });
}

// The hanging threads breathe slowly; each print rides the thread at its peg.
const memoryWall = document.querySelector('.memory-wall');
if (memoryWall) {
  const lines = [...memoryWall.querySelectorAll('.memory-line')].map((line, index) => ({
    line,
    path: line.querySelector('.memory-string path'),
    svg: line.querySelector('.memory-string'),
    prints: [...line.querySelectorAll('.memory-print')],
    phase: index * 1.7,
    sag: index ? 78 : 90
  }));
  let onScreen = true;
  const isPaused = () => memoryWall.classList.contains('memories-paused') || document.body.classList.contains('cinema-paused') || reducedMotion.matches;
  const curveY = (t, control) => 10 * (1 - t) ** 2 + 2 * control * t * (1 - t) + 10 * t * t;

  function drawThreads(now) {
    const time = now / 1000;
    for (const item of lines) {
      // A slow swell (≈11s) with a softer cross-breeze (≈7s) so it never looks mechanical.
      const control = item.sag + Math.sin(time * 0.57 + item.phase) * 9 + Math.sin(time * 0.9 + item.phase * 2) * 3;
      const drift = Math.sin(time * 0.43 + item.phase) * 22;
      item.path.setAttribute('d', `M-10 10 Q${300 + drift} ${control} 610 10`);
      const box = item.svg.getBoundingClientRect();
      if (!box.width) continue;
      const scaleY = box.height / 70;
      for (const print of item.prints) {
        const rect = print.getBoundingClientRect();
        const t = Math.min(1, Math.max(0, ((rect.left + rect.width / 2 - box.left) / box.width * 600 + 10) / 620));
        const dy = (curveY(t, control) - curveY(t, item.sag)) * scaleY;
        const slope = (2 * (control - 10) * (1 - 2 * t)) * scaleY / (box.width);
        print.style.translate = `${drift * box.width / 600 * 0.25 * (1 - Math.abs(1 - 2 * t))}px ${dy.toFixed(2)}px`;
        print.style.rotate = `${(Math.atan(slope) * 57.3 * 0.35).toFixed(2)}deg`;
      }
    }
  }

  function loop(now) {
    if (onScreen && !document.hidden && !isPaused()) drawThreads(now);
    requestAnimationFrame(loop);
  }
  if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; }).observe(memoryWall);
  requestAnimationFrame(loop);

  // Each print opens its full wedding album.
  const openAlbum = print => {
    if (print?.dataset.album && typeof openGallery === 'function') openGallery(print.dataset.album, print);
  };
  memoryWall.addEventListener('click', event => openAlbum(event.target.closest('.memory-print[data-album]')));
  memoryWall.addEventListener('keydown', event => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('.memory-print[data-album]')) {
      event.preventDefault();
      openAlbum(event.target);
    }
  });
}
