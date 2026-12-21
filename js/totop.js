(function () {
  var rocket = document.getElementById('rocket');
  if (rocket) {
    var onScroll = function () {
      if (window.scrollY > window.innerHeight * 0.5) {
        rocket.classList.add('show');
      } else {
        rocket.classList.remove('show');
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    rocket.addEventListener('click', function (e) {
      e.preventDefault();
      rocket.classList.add('launch');
      var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      window.setTimeout(function () {
        rocket.classList.remove('show', 'launch');
      }, reduced ? 0 : 700);
    });
  }

  var homelogo = document.getElementById('homelogo');
  if (homelogo) {
    homelogo.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: window.innerHeight, behavior: 'smooth' });
    });
  }

  var menuSwitch = document.getElementById('menu-switch');
  var tocSidebar = document.getElementById('toc-sidebar');
  var article = document.querySelector('#main > article');
  if (menuSwitch && tocSidebar && article) {
    var articleW = window.getComputedStyle(article).width;
    menuSwitch.addEventListener('click', function () {
      if (tocSidebar.classList.contains('toc-hide')) {
        window.setTimeout(function () { tocSidebar.classList.remove('toc-hide'); }, 200);
        article.style.width = articleW;
      } else {
        tocSidebar.classList.add('toc-hide');
        window.setTimeout(function () { article.style.width = '100%'; }, 200);
      }
    });
  }
})();
