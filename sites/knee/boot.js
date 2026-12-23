// Turns on the moving version only when scripts run and motion is welcome. If the page script never starts, the plain page comes back.
(function (d) {
  d.classList.add('js');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && innerHeight >= 480) d.classList.add('go');
  setTimeout(function () { if (!window.kneeReady) d.classList.remove('js', 'go'); }, 9000);
})(document.documentElement);
