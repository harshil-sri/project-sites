// Puts the highlighted guide on top once its time has come. Runs before home.js, which reads the order from the page.
(function () {
  var now = document.getElementById('now'), slug = now && now.dataset.slug;
  if (!now || !(Date.now() >= Date.parse(now.dataset.from))) return;
  now.hidden = false;
  var link = document.querySelector('.shelf .card[href="/' + slug + '"]'), first = link && link.closest('.hang');
  if (!first) return;
  first.parentNode.insertBefore(first, first.parentNode.firstChild);
  var still = document.querySelector('.still'), sheet = still && still.querySelector('.c-' + slug);
  if (!sheet || sheet === still.lastElementChild) return;
  var cover = link.querySelector('.cover'), img = cover.querySelector('img');
  img.loading = 'eager';
  still.lastElementChild.textContent = ''; // the sheet that was on top
  sheet.appendChild(cover.cloneNode(true)); still.appendChild(sheet);
})();
