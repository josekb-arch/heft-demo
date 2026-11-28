(function(){
  // Fit SVG word masks to the real viewport so the letters never get cropped (portrait phones)
  function fit(){
    var W = window.innerWidth, H = window.innerHeight;
    var hero = document.getElementById('heroMask');
    if (hero) {
      hero.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      var fs = Math.min(W * 0.27, H * 0.55);
      hero.querySelectorAll('text').forEach(function(t){ t.setAttribute('x', W / 2); t.setAttribute('y', H / 2); t.style.fontSize = fs + 'px'; t.style.letterSpacing = (-fs * 0.03) + 'px'; });
    }
    var k = document.querySelector('.knock-mask');
    if (k) {
      var kh = k.getBoundingClientRect().height || H;
      k.setAttribute('viewBox', '0 0 ' + W + ' ' + kh);
      k.querySelectorAll('rect').forEach(function(r){ r.setAttribute('width', W); r.setAttribute('height', kh); });
      var m = k.querySelector('mask'); m.setAttribute('width', W); m.setAttribute('height', kh);
      var pr = k.querySelector('pattern'); pr.setAttribute('height', kh); pr.querySelector('rect').setAttribute('height', kh);
      var f2 = Math.min(W * 0.2, kh * 0.34);
      var ts = k.querySelectorAll('text');
      ts.forEach(function(t, i){ t.setAttribute('x', W / 2); t.setAttribute('y', kh / 2 + (i ? 0.52 : -0.52) * f2); t.style.fontSize = f2 + 'px'; t.style.letterSpacing = (-f2 * 0.03) + 'px'; });
    }
  }
  fit(); window.addEventListener('resize', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
})();
(function(){
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!window.gsap || !window.ScrollTrigger || reduce) return; // static fallback stays readable
  document.documentElement.classList.add('anim');
  gsap.registerPlugin(ScrollTrigger);

  // Smooth scroll
  var lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function(t){ lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach(function(a){
      a.addEventListener('click', function(e){
        var id = a.getAttribute('href'); var el = id === '#top' ? 0 : document.querySelector(id);
        if (el === null) return; e.preventDefault(); lenis.scrollTo(el, { duration: 1.6 });
      });
    });
  }

  /* 1. HERO MASK */
  var svg = document.getElementById('heroMask');
  var txt = document.getElementById('heroText');
  var ink = document.getElementById('heroInk');
  function setOrigin(){
    try {
      var ext = txt.getExtentOfChar(2); // "F"
      var m = svg.getScreenCTM(); var r = svg.getBoundingClientRect();
      var pt = svg.createSVGPoint(); pt.x = ext.x + ext.width * 0.17; pt.y = ext.y + ext.height * 0.5;
      var s = pt.matrixTransform(m);
      svg.style.transformOrigin = (s.x - r.left) + 'px ' + (s.y - r.top) + 'px';
    } catch(e) { svg.style.transformOrigin = '55% 50%'; }
  }
  var heroTl = gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: 0.6,
    onRefresh: function(){ var sc = gsap.getProperty(svg, 'scale'); gsap.set(svg, { scale: 1 }); setOrigin(); gsap.set(svg, { scale: sc }); } } });
  heroTl.to(ink, { opacity: 0, duration: 0.25, ease: 'none' })
        .to('.hero-hint', { opacity: 0, duration: 0.1 }, 0)
        .to(svg, { scale: 90, duration: 1, ease: 'power3.in' }, 0.2)
        .to(svg, { autoAlpha: 0, duration: 0.05 }, 1.15);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function(){ ScrollTrigger.refresh(); });

  /* 2. IMAGE SEQUENCE */
  var N = 120, imgs = [], canvas = document.getElementById('seqCanvas'), ctx = canvas.getContext('2d'), cur = -1;
  for (var i = 1; i <= N; i++) { var im = new Image(); im.decoding = 'async'; im.src = 'assets/seq/' + String(i).padStart(3, '0') + '.jpg'; imgs.push(im); }
  function size(){ var d = Math.min(window.devicePixelRatio || 1, 2); canvas.width = canvas.clientWidth * d; canvas.height = canvas.clientHeight * d; cur = -1; }
  function draw(idx){
    idx = Math.max(0, Math.min(N - 1, idx));
    var im = imgs[idx];
    while (!(im.complete && im.naturalWidth) && idx > 0) { idx--; im = imgs[idx]; }
    if (!(im.complete && im.naturalWidth) || idx === cur) return;
    cur = idx;
    var cw = canvas.width, ch = canvas.height, s = Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
    var w = im.naturalWidth * s, h = im.naturalHeight * s;
    ctx.drawImage(im, (cw - w) / 2, (ch - h) / 2, w, h);
  }
  imgs[0].onload = function(){ size(); draw(0); };
  window.addEventListener('resize', function(){ size(); draw(lastIdx); });
  var caps = gsap.utils.toArray('.seq-pin .cap');
  var win = [[0.03, 0.30], [0.33, 0.50], [0.53, 0.66], [0.68, 0.82], [0.86, 1.2]];
  var lastIdx = 0;
  ScrollTrigger.create({ trigger: '.seq', start: 'top top', end: 'bottom bottom', scrub: true,
    onUpdate: function(self){
      var p = self.progress; lastIdx = Math.round(p * (N - 1)); draw(lastIdx);
      caps.forEach(function(c, k){
        var a = win[k][0], b = win[k][1], f = 0.05, o;
        if (p < a || p > b) o = 0; else o = Math.min(1, (p - a) / f, (b - p) / f);
        c.style.opacity = o; c.style.transform = 'translateY(' + ((1 - o) * 30) + 'px)';
      });
    } });

  /* 3. SHRINK TO PORTRAIT */
  var mobile = window.innerWidth < 760;
  gsap.fromTo('.shrink-frame', { clipPath: 'inset(0% 0% 0% 0%)' },
    { clipPath: mobile ? 'inset(16% 18% 16% 18%)' : 'inset(12% 37% 12% 37%)', ease: 'power2.inOut',
      scrollTrigger: { trigger: '.shrink', start: 'top top', end: 'bottom bottom', scrub: 0.5 } });
  gsap.utils.toArray('.fill-line').forEach(function(l){
    ScrollTrigger.create({ trigger: l, start: 'top 88%', end: 'top 40%', scrub: true,
      onUpdate: function(s){ l.style.setProperty('--p', (s.progress * 100).toFixed(2) + '%'); } });
  });
  gsap.from('.kicker', { opacity: 0, y: 20, scrollTrigger: { trigger: '.statement', start: 'top 80%' } });

  /* 5. GLITCH STRIPS */
  var strips = document.querySelector('.strips');
  for (var s = 0; s < 16; s++) strips.appendChild(document.createElement('i'));
  gsap.to('.strips i', { yPercent: function(k){ return k % 2 ? 105 : -105; }, ease: 'none',
    stagger: { each: 0.04, from: 'random' },
    scrollTrigger: { trigger: '.knock', start: 'top 85%', end: 'top 5%', scrub: 0.4 } });
  gsap.fromTo('.knock-mask', { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.knock', start: 'top bottom', end: 'bottom top', scrub: true } });

  /* footer reveal */
  gsap.from('.foot-logo .fl', { yPercent: 40, opacity: 0, stagger: 0.1, scrollTrigger: { trigger: '.foot', start: 'top 75%' } });
})();
