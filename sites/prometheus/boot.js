// "js" once scripts run. "move" when motion is welcome. "go" also needs a window tall enough for the pinned scene.
(function (d) {
  d.classList.add('js');
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) d.classList.add('move');
  if (d.classList.contains('move') && innerHeight >= 560) d.classList.add('go');
  setTimeout(function () { if (!window.prometheus) d.classList.remove('js', 'move', 'go'); }, 8000);
})(document.documentElement);
