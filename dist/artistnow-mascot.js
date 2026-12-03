// A small rotating cast that links to ArtistNow without covering the gallery controls.
(() => {
  const characters = [
    ['Clicko', 'Photographer'], ['Snip', 'Hair stylist'], ['Reely', 'Content creator'],
    ['Blush', 'Makeup artist'], ['Cutz', 'Editor'],
  ];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const link = document.createElement('a');
  link.className = 'artistnow-mascot';
  link.href = 'https://artistnow.in';
  link.innerHTML = '<span class="artistnow-mascot-sprite" aria-hidden="true"></span><span class="artistnow-mascot-label" aria-hidden="true">ArtistNow ↗</span>';
  document.body.append(link);
  let index = 0, appearances = 0, cycle = 0, swap = 0, settle = 0;
  function showCharacter() {
    link.style.setProperty('--artist-frame', `${index * 25}%`);
    link.dataset.character = characters[index][0];
    link.setAttribute('aria-label', `${characters[index][0]}, ${characters[index][1]} — visit ArtistNow`);
  }
  function stop() {
    clearTimeout(cycle); clearTimeout(swap); clearTimeout(settle);
    link.classList.remove('is-jumping', 'is-peeking');
  }
  function start() {
    stop();
    if (reduced.matches || document.hidden) return;
    cycle = setTimeout(() => {
      const peeking = ++appearances % 3 === 0;
      link.classList.add(peeking ? 'is-peeking' : 'is-jumping');
      swap = setTimeout(() => { index = (index + 1) % characters.length; showCharacter(); }, peeking ? 480 : 280);
      settle = setTimeout(start, peeking ? 2640 : 680);
    }, 3300);
  }
  showCharacter(); start();
  reduced.addEventListener('change', start);
  document.addEventListener('visibilitychange', start);
})();
