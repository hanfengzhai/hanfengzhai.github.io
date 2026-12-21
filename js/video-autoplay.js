(function () {
  var videos = document.querySelectorAll('video[data-autoplay-video]');
  if (!videos.length) return;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    videos.forEach(function (v) { v.pause(); v.removeAttribute('autoplay'); });
    return;
  }
  if (!('IntersectionObserver' in window)) {
    videos.forEach(function (v) {
      if (v.dataset.src && !v.getAttribute('src')) {
        v.src = v.dataset.src;
      }
      var p = v.play();
      if (p && p.catch) p.catch(function () {});
    });
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      var v = entry.target;
      if (entry.isIntersecting) {
        if (v.dataset.src && !v.getAttribute('src')) {
          v.src = v.dataset.src;
          v.load();
        }
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      } else if (!v.paused) {
        v.pause();
      }
    });
  }, { rootMargin: '160px' });
  videos.forEach(function (v) { io.observe(v); });
})();
