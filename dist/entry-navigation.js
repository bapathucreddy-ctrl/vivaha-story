// A browser refresh always restarts the experience at the opening gallery.
(() => {
  const navigation = performance.getEntriesByType('navigation')[0];
  if (navigation?.type !== 'reload') return;
  history.scrollRestoration = 'manual';
  const preview=new URLSearchParams(location.search).get('preview');
  const opening=preview?'/?preview='+encodeURIComponent(preview):'/';
  if (location.pathname !== '/' || (location.search && !preview) || location.hash) {
    location.replace(opening);
  } else {
    window.scrollTo({top:0, left:0, behavior:'instant'});
  }
})();
