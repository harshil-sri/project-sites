// Hides the finished chat only while the script that replays it is loading.
document.documentElement.classList.add('js');
setTimeout(function () { if (!window.backdown) document.documentElement.classList.remove('js'); }, 5000);
