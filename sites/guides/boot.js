// Shows the bundle at the top when scripts run and motion is welcome. It is a still picture until home.js has loaded.
(function (d) {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && innerHeight >= 480) d.classList.add('go');
})(document.documentElement);
