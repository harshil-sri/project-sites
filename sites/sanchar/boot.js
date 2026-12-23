// Turns on the moving version only when scripts run. "go" also needs motion to be welcome and a screen tall enough for it.
(function (d) {
  d.classList.add('js');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && innerHeight >= 500) d.classList.add('go');
  setTimeout(function () { if (!window.sanchar) d.classList.remove('js', 'go'); }, 8000);
})(document.documentElement);
