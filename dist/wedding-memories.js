// A fixed U-shaped rope carries clipped prints along its curve as the page scrolls.
(() => {
  const section = document.querySelector('.wedding-memories');
  if (!section) return;
  const stage = section.querySelector('.memory-stage');
  const track = section.querySelector('.polaroid-track');
  const cards = [...section.querySelectorAll('.rope-polaroid')];
  if(!cards.length){section.hidden=true;return;}
  const rope = section.querySelector('.polaroid-rope');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width:700px)');
  const hint = section.querySelector('.memories-hint');
  const header = document.querySelector('.site-header');
  let distance = 0, headerHeight = 0, travel = 0, frame = 0, sag = 0;
  let positions = [], manualScroll = reduced.matches || mobile.matches;

  function draw() {
    frame = 0;
    const progress = Math.max(0, Math.min(1, (headerHeight - section.getBoundingClientRect().top) / travel));
    const offset = manualScroll ? stage.scrollLeft : distance * progress;
    // Only the prints move; the rope stays anchored to the viewport's edges.
    rope.style.transform = manualScroll ? `translateX(${stage.scrollLeft}px)` : 'none';
    cards.forEach((card, index) => {
      const left = positions[index] - offset;
      const t = Math.max(0, Math.min(1, (left + card.offsetWidth / 2) / stage.clientWidth));
      card.style.left = `${manualScroll ? positions[index] : left}px`;
      card.style.top = `${20 + 4 * sag * t * (1 - t) + 12}px`;
    });
  }
  function requestDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function layout() {
    const wasManual = manualScroll;
    manualScroll = reduced.matches || mobile.matches;
    headerHeight = header.getBoundingClientRect().height;
    section.style.setProperty('--memory-header', `${headerHeight}px`);
    const width = cards[0].offsetWidth;
    const gap = mobile.matches ? 30 : 120;
    const edge = mobile.matches ? 24 : 70;
    const length = edge * 2 + cards.length * width + (cards.length - 1) * gap;
    sag = mobile.matches ? 72 : Math.min(220, stage.clientWidth * .2);
    track.style.width = `${length}px`;
    rope.style.width = `${stage.clientWidth}px`;
    rope.setAttribute('viewBox', `0 0 ${stage.clientWidth} ${sag + 30}`);
    rope.style.height = `${sag + 30}px`;
    for (const path of rope.querySelectorAll('path')) path.setAttribute('d', `M0 20 Q${stage.clientWidth / 2} ${20 + sag * 2} ${stage.clientWidth} 20`);
    positions = cards.map((card, index) => edge + index * (width + gap));
    stage.style.height = `${Math.ceil(20 + sag + 12 + cards[0].offsetHeight + 35)}px`;
    distance = Math.max(0, length - stage.clientWidth);
    travel = Math.max(distance, innerHeight * .75);
    section.classList.toggle('memories-reduced', reduced.matches);
    section.classList.toggle('memories-horizontal', manualScroll);
    section.style.height = manualScroll ? 'auto' : `${innerHeight - headerHeight + travel}px`;
    stage.tabIndex = manualScroll ? 0 : -1;
    hint.innerHTML = manualScroll
      ? 'Swipe left or right <span aria-hidden="true">↔</span> Tap a photograph to open its story.'
      : 'Scroll through the memories <span aria-hidden="true">↘</span> Select a photograph to open its story.';
    if (!manualScroll && wasManual) stage.scrollLeft = 0;
    draw();
  }
  track.addEventListener('focusin', event => {
    const card = event.target.closest('.rope-polaroid');
    if (!card || !card.matches(':focus-visible') || manualScroll || !distance) return;
    const bounds = card.getBoundingClientRect();
    if (bounds.left >= 0 && bounds.right <= stage.clientWidth) return;
    const target = Math.max(0, Math.min(distance, positions[cards.indexOf(card)] + card.offsetWidth / 2 - stage.clientWidth / 2));
    const top = scrollY + section.getBoundingClientRect().top - headerHeight + target / distance * travel;
    window.scrollTo({top, behavior: 'instant'});
    requestDraw();
  });
  window.addEventListener('scroll', requestDraw, {passive: true});
  stage.addEventListener('scroll', requestDraw, {passive: true});
  window.addEventListener('resize', layout);
  reduced.addEventListener('change', layout);
  document.fonts.ready.then(layout);
  layout();
})();
