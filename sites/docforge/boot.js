// Turns on the moving version only when scripts run and motion is welcome.
(function (d) {
  d.classList.add('js');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) d.classList.add('go');
  setTimeout(function () { if (!window.docforge) d.classList.remove('js', 'go'); }, 6000);
})(document.documentElement);
