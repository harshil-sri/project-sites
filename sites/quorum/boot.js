// Turns on the moving version only when scripts run. "go" also needs motion to be welcome and a screen tall enough for the pinned scene.
(function (d) {
  d.classList.add('js');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && innerHeight >= (innerWidth < 700 ? 600 : 620)) d.classList.add('go');
  setTimeout(function () { if (!window.quorum) d.classList.remove('js', 'go'); }, 8000);
})(document.documentElement);
