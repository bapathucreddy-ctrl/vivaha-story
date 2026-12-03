// Google Analytics (GA4). Paste your Measurement ID (starts with "G-") below.
// Until it is set, nothing is loaded and no data is sent.
(function () {
  var GA_MEASUREMENT_ID = 'G-E17NFR5QF1';
  if (!/^G-[A-Z0-9]+$/.test(GA_MEASUREMENT_ID)) return;
  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_MEASUREMENT_ID;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', GA_MEASUREMENT_ID);
})();
