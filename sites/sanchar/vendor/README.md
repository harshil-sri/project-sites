# Vendored files

- GSAP 3.15.1 and ScrollTrigger, copyright GreenSock, used under its standard no-charge licence: https://gsap.com/standard-license
- Lenis 1.3.32, MIT licence, see `lenis-LICENSE`
- three.js r188, MIT licence, see `three-LICENSE`. `three.road.min.js` holds only the parts this page uses, bundled from `build/three-entry.js` with:
  `esbuild three-entry.js --bundle --minify --format=iife --global-name=THREE --target=es2020`
