/*
 * SOLTR cinematic intro controller.
 * Isolated homepage-only feature. It does not own storefront state.
 */
(function () {
  'use strict';

  var root = document.getElementById('soltrIntro');
  if (!root) return;

  var panel = root.querySelector('.soltr-intro-panel');
  var stage = root.querySelector('.soltr-intro-stage');
  var mainLogo = root.querySelector('.soltr-intro-logo--main');
  var depthLogo = root.querySelector('.soltr-intro-logo--depth');
  var light = root.querySelector('.soltr-intro-light');
  var cue = root.querySelector('.soltr-intro-cue');
  var skip = root.querySelector('.soltr-intro-skip');
  var SESSION_KEY = 'soltr_intro_seen';
  var timeline = null;
  var autoExitTimer = null;
  var touchStartY = null;
  var active = false;
  var exiting = false;
  var scrollState = null;
  var cleanupFns = [];

  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function hasFinePointer() {
    return !!(window.matchMedia && window.matchMedia('(pointer: fine) and (hover: hover)').matches);
  }

  function hasBypass() {
    try {
      return new URLSearchParams(window.location.search).get('intro') === 'off';
    } catch (error) {
      return false;
    }
  }

  function hasSeenIntro() {
    try {
      return window.sessionStorage.getItem(SESSION_KEY) === '1';
    } catch (error) {
      return false;
    }
  }

  function markIntroSeen() {
    try {
      window.sessionStorage.setItem(SESSION_KEY, '1');
    } catch (error) {
      /* Storage can be unavailable in privacy-restricted browsing contexts. */
    }
  }

  function addListener(target, eventName, handler, options) {
    target.addEventListener(eventName, handler, options);
    cleanupFns.push(function () {
      target.removeEventListener(eventName, handler, options);
    });
  }

  function removeListeners() {
    while (cleanupFns.length) {
      try {
        cleanupFns.pop()();
      } catch (error) {
        /* Cleanup must continue even if a browser listener has already gone away. */
      }
    }
  }

  function lockScroll() {
    var html = document.documentElement;
    var body = document.body;
    scrollState = {
      htmlOverflow: html.style.overflow,
      htmlOverflowX: html.style.overflowX,
      htmlOverflowY: html.style.overflowY,
      bodyOverflow: body.style.overflow,
      bodyOverflowX: body.style.overflowX,
      bodyOverflowY: body.style.overflowY,
      scrollY: window.scrollY || window.pageYOffset || 0
    };

    html.style.overflow = 'hidden';
    html.style.overflowX = 'hidden';
    html.style.overflowY = 'hidden';
    body.style.overflow = 'hidden';
    body.style.overflowX = 'hidden';
    body.style.overflowY = 'hidden';
  }

  function restoreScroll() {
    if (!scrollState) return;
    var html = document.documentElement;
    var body = document.body;
    var state = scrollState;
    scrollState = null;

    html.style.overflow = state.htmlOverflow;
    html.style.overflowX = state.htmlOverflowX;
    html.style.overflowY = state.htmlOverflowY;
    body.style.overflow = state.bodyOverflow;
    body.style.overflowX = state.bodyOverflowX;
    body.style.overflowY = state.bodyOverflowY;

    if (Math.abs((window.scrollY || window.pageYOffset || 0) - state.scrollY) > 1) {
      window.scrollTo(0, state.scrollY);
    }
  }

  function disableIntro() {
    if (autoExitTimer) window.clearTimeout(autoExitTimer);
    autoExitTimer = null;
    removeListeners();
    restoreScroll();

    if (window.gsap) {
      try {
        if (timeline) timeline.kill();
        timeline = null;
        window.gsap.killTweensOf([root, panel, stage, mainLogo, depthLogo, light, cue, skip]);
      } catch (error) {
        /* A missing or partially loaded tween target must never block the shop. */
      }
    }

    root.classList.remove('soltr-intro--active', 'soltr-intro--exiting');
    root.classList.add('soltr-intro--disabled');
    root.setAttribute('aria-hidden', 'true');
    root.hidden = true;
    active = false;
    exiting = false;
  }

  function failSafe() {
    try {
      disableIntro();
    } catch (error) {
      /* Last-resort safety if the browser rejects an individual cleanup operation. */
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
      root.hidden = true;
      root.style.display = 'none';
    }
  }

  function finishExit() {
    removeListeners();
    restoreScroll();
    root.classList.remove('soltr-intro--active', 'soltr-intro--exiting');
    root.classList.add('soltr-intro--disabled');
    root.setAttribute('aria-hidden', 'true');
    root.hidden = true;
    active = false;
    exiting = false;
    timeline = null;
  }

  function exitIntro(reason) {
    if (!active || exiting) return;
    exiting = true;
    root.classList.add('soltr-intro--exiting');
    root.style.pointerEvents = 'none';

    if (autoExitTimer) window.clearTimeout(autoExitTimer);
    autoExitTimer = null;

    /* Release native scrolling before the physical-layer movement starts. */
    restoreScroll();

    if (reducedMotion() || !window.gsap) {
      finishExit();
      return;
    }

    try {
      if (timeline) timeline.kill();
      timeline = window.gsap.timeline({
        defaults: { ease: 'power3.inOut' },
        onComplete: finishExit,
        onInterrupt: finishExit
      });

      timeline
        .to([cue, skip], { autoAlpha: 0, duration: 0.12, ease: 'power2.out' }, 0)
        .to(stage, { y: -32, z: -46, scale: 0.985, rotationX: -5, duration: 0.74, ease: 'power3.in' }, 0)
        .to(depthLogo, { x: -11, y: -23, z: -34, autoAlpha: 0.16, duration: 0.68, ease: 'power3.in' }, 0.04)
        .to(mainLogo, { y: -16, z: -12, scale: 1.015, duration: 0.64, ease: 'power3.in' }, 0.12)
        .to(panel, { yPercent: -104, z: -24, rotationX: 7, scale: 0.985, duration: 0.82, ease: 'power4.inOut' }, 0.06);
    } catch (error) {
      failSafe();
    }
  }

  function onWheel() {
    exitIntro('wheel');
  }

  function onPointerUp(event) {
    if (event.target === skip || event.target === cue) return;
    exitIntro('pointer');
  }

  function onTouchStart(event) {
    touchStartY = event.touches && event.touches[0] ? event.touches[0].clientY : null;
  }

  function onTouchEnd(event) {
    var endY = event.changedTouches && event.changedTouches[0] ? event.changedTouches[0].clientY : null;
    var moved = touchStartY !== null && endY !== null && Math.abs(endY - touchStartY) > 8;
    touchStartY = null;
    if (moved || event.target === root || root.contains(event.target)) exitIntro('touch');
  }

  function onKeyDown(event) {
    if (event.key === 'Enter' || event.key === ' ' || event.code === 'Space' || event.key === 'Escape') {
      event.preventDefault();
      exitIntro('keyboard');
    }
  }

  function onPointerMove(event) {
    if (!active || exiting || reducedMotion() || !window.gsap) return;
    if (!hasFinePointer()) return;

    var x = (event.clientX / window.innerWidth - 0.5) * 2;
    var y = (event.clientY / window.innerHeight - 0.5) * 2;
    window.gsap.to(stage, {
      rotationY: x * 2.2,
      rotationX: y * -1.8,
      duration: 0.45,
      overwrite: 'auto',
      ease: 'power2.out'
    });
  }

  function playIntro() {
    if (!window.gsap) {
      failSafe();
      return;
    }

    var isReduced = reducedMotion();
    root.classList.remove('soltr-intro--pending');
    root.classList.add('soltr-intro--active');
    root.classList.toggle('soltr-intro--reduced', isReduced);
    root.hidden = false;
    root.setAttribute('aria-hidden', 'false');
    active = true;
    markIntroSeen();
    lockScroll();

    addListener(window, 'wheel', onWheel, { passive: true });
    addListener(root, 'pointerup', onPointerUp, { passive: true });
    addListener(cue, 'click', function () { exitIntro('cue'); }, false);
    addListener(skip, 'click', function () { exitIntro('skip'); }, false);
    addListener(root, 'touchstart', onTouchStart, { passive: true });
    addListener(root, 'touchend', onTouchEnd, { passive: true });
    addListener(window, 'keydown', onKeyDown, false);

    if (isReduced) {
      cue.textContent = 'ENTER';
      cue.style.opacity = '1';
      skip.style.opacity = '1';
      return;
    }

    addListener(window, 'pointermove', onPointerMove, { passive: true });

    try {
      timeline = window.gsap.timeline();
      timeline
        .set([mainLogo, depthLogo], { autoAlpha: 0 })
        .set([cue, skip], { autoAlpha: 0, y: 8 })
        .to(depthLogo, { autoAlpha: 0.42, duration: 0.28, ease: 'power2.out' }, 0.02)
        .to(mainLogo, { autoAlpha: 1, duration: 0.5, ease: 'power2.out' }, 0.1)
        .to(mainLogo, { scale: 1, rotationX: 0, rotationY: 0, z: 0, duration: 0.9, ease: 'power3.out' }, 0.1)
        .to(depthLogo, { x: -6, y: 8, z: -10, autoAlpha: 0.24, duration: 0.96, ease: 'power3.out' }, 0.18)
        .to(light, { autoAlpha: 0.64, x: '220%', duration: 0.82, ease: 'power2.inOut' }, 0.78)
        .to(depthLogo, { x: -9, y: 11, z: -12, autoAlpha: 0.3, duration: 0.22, ease: 'power2.out' }, 1.04)
        .to(depthLogo, { x: -5, y: 7, z: -8, autoAlpha: 0.22, duration: 0.34, ease: 'power2.inOut' }, 1.26)
        .to(cue, { autoAlpha: 1, y: 0, duration: 0.3, ease: 'power2.out' }, 1.58)
        .to(cue, { y: -2, duration: 0.2, ease: 'power2.out' }, 1.94)
        .to(cue, { y: 0, duration: 0.28, ease: 'power2.inOut' }, 2.14)
        .to(skip, { autoAlpha: 1, duration: 0.3, ease: 'power2.out' }, 1.68);

      autoExitTimer = window.setTimeout(function () {
        exitIntro('automatic');
      }, 3000);
    } catch (error) {
      failSafe();
    }
  }

  function init() {
    if (hasBypass() || hasSeenIntro()) {
      disableIntro();
      return;
    }

    if (!panel || !stage || !mainLogo || !depthLogo || !light || !cue || !skip) {
      failSafe();
      return;
    }

    playIntro();
  }

  try {
    init();
  } catch (error) {
    failSafe();
  }
})();
