(function(d,s){d.classList.add('js');try{if(!sessionStorage.getItem('room')&&!location.hash&&!matchMedia('(prefers-reduced-motion: reduce)').matches)d.classList.add('opening')}catch(e){}
/* if the scripts never start, the plain page takes over */ setTimeout(function(){if(!window.__room)d.classList.remove('js','opening')},9000)})(document.documentElement)
