(function () {
  'use strict';

  function initMinimalCarousels() {
    var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    var supportsSiblingCount = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('order: sibling-count()');
    var supportsScrollEnd = 'onscrollend' in window;
    var carousels = document.querySelectorAll('.min-carousel');

    for (var c = 0; c < carousels.length; c++) {
      setupCarousel(carousels[c], prefersReducedMotion, supportsSiblingCount, supportsScrollEnd);
    }

    setupLightbox();
  }

  function setupCarousel(carousel, prefersReducedMotion, supportsSiblingCount, supportsScrollEnd) {
    var track = carousel.querySelector('.min-carousel-track');
    if (!track) return;
    var slides = Array.prototype.slice.call(track.children);
    var prevBtn = carousel.querySelector('[data-direction="previous"]');
    var nextBtn = carousel.querySelector('[data-direction="next"]');
    var markersNav = carousel.querySelector('.min-carousel-markers');
    var statusEl = carousel.querySelector('.min-carousel-status');
    if (slides.length < 2 || !markersNav) return;

    if (!supportsSiblingCount) {
      track.style.setProperty('--children-count', String(slides.length));
    }

    var markers = slides.map(function (slide, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-label', slide.getAttribute('data-marker-name') || ('Go to slide ' + (idx + 1)));
      if (idx === 0) btn.setAttribute('aria-current', 'true');
      markersNav.appendChild(btn);
      return btn;
    });

    var activeMarkerIndex = 0;
    var settledIndex = 0;
    var pendingTarget = null;
    var pendingRequestPos = null;
    var queuedDirection = null;
    var inMarkerTrip = false;
    var isCompensating = false;
    var rafId = 0;
    var debounceTimer = 0;

    function setActiveMarker(idx) {
      if (idx === activeMarkerIndex) return;
      if (markers[activeMarkerIndex]) markers[activeMarkerIndex].removeAttribute('aria-current');
      if (markers[idx]) markers[idx].setAttribute('aria-current', 'true');
      activeMarkerIndex = idx;
    }

    function getVisualOrderSlides() {
      return slides.slice().sort(function (a, b) {
        return a.offsetLeft - b.offsetLeft;
      });
    }

    function findNearestSlide() {
      var center = track.scrollLeft + track.clientWidth / 2;
      var best = slides[0];
      var bestDist = Infinity;
      for (var i = 0; i < slides.length; i++) {
        var s = slides[i];
        var sCenter = s.offsetLeft + s.offsetWidth / 2;
        var dist = Math.abs(sCenter - center);
        if (dist < bestDist) {
          bestDist = dist;
          best = s;
        }
      }
      return best;
    }

    function alignToSlideInstant(anchorSlide, newCurrentValue, lockOverflow) {
      isCompensating = true;
      track.classList.remove('is-smooth');
      track.style.scrollSnapType = 'none';
      if (lockOverflow) track.style.overflowX = 'hidden';

      if (newCurrentValue === null) {
        track.style.setProperty('--current', 'initial');
      } else {
        track.style.setProperty('--current', String(newCurrentValue));
      }

      track.scrollLeft = anchorSlide.offsetLeft;
      track.style.scrollSnapType = '';

      if (lockOverflow) {
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            track.style.overflowX = '';
            isCompensating = false;
            if (!prefersReducedMotion.matches) track.classList.add('is-smooth');
          });
        });
      } else {
        requestAnimationFrame(function () {
          isCompensating = false;
          if (!prefersReducedMotion.matches) track.classList.add('is-smooth');
        });
      }
    }

    function scrollToSlide(targetSlide) {
      var targetCenter = targetSlide.offsetLeft + targetSlide.offsetWidth / 2;
      var trackCenter = track.scrollLeft + track.clientWidth / 2;
      var offset = targetCenter - trackCenter;
      pendingTarget = targetSlide;
      pendingRequestPos = track.scrollLeft;
      setActiveMarker(slides.indexOf(targetSlide));
      if (!prefersReducedMotion.matches) {
        track.classList.add('is-smooth');
      } else {
        track.classList.remove('is-smooth');
      }
      track.scrollBy({ left: offset, behavior: prefersReducedMotion.matches ? 'instant' : 'smooth' });
    }

    function stepDirection(dir) {
      if (inMarkerTrip) {
        queuedDirection = dir;
        return;
      }
      var visual = getVisualOrderSlides();
      var baseSlide = pendingTarget || findNearestSlide();
      var vIdx = visual.indexOf(baseSlide);
      var nextVisual = visual[vIdx + dir];
      if (!nextVisual) return;
      scrollToSlide(nextVisual);
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        stepDirection(-1);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        stepDirection(1);
      });
    }

    markers.forEach(function (btn, idx) {
      btn.addEventListener('click', function () {
        var target = slides[idx];
        var current = pendingTarget || slides[settledIndex];
        if (target === current) return;
        if (slides.length >= 3) {
          inMarkerTrip = true;
          alignToSlideInstant(current, null, false);
        }
        scrollToSlide(target);
      });
    });

    track.addEventListener('scroll', function () {
      if (pendingTarget || isCompensating) return;
      if (rafId) return;
      rafId = requestAnimationFrame(function () {
        rafId = 0;
        var nearest = findNearestSlide();
        setActiveMarker(slides.indexOf(nearest));
      });
    }, { passive: true });

    function onScrollSettled(announceChange) {
      if (isCompensating) return;
      if (pendingRequestPos !== null && Math.abs(track.scrollLeft - pendingRequestPos) < 2 && pendingTarget && pendingTarget !== findNearestSlide()) {
        return;
      }
      var settledSlide = findNearestSlide();
      var domIdx = slides.indexOf(settledSlide);
      pendingTarget = null;
      pendingRequestPos = null;
      inMarkerTrip = false;

      setActiveMarker(domIdx);

      if (slides.length >= 3) {
        var hasQueued = queuedDirection !== null;
        alignToSlideInstant(settledSlide, domIdx, !hasQueued);
      }

      if (announceChange && domIdx !== settledIndex && statusEl) {
        statusEl.textContent = 'Slide ' + (domIdx + 1) + ' of ' + slides.length;
      }
      settledIndex = domIdx;

      if (queuedDirection !== null) {
        var dir = queuedDirection;
        queuedDirection = null;
        stepDirection(dir);
      }
    }

    if (supportsScrollEnd) {
      track.addEventListener('scrollend', function () {
        onScrollSettled(true);
      });
    } else {
      track.addEventListener('scroll', function () {
        if (isCompensating) return;
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(function () {
          onScrollSettled(true);
        }, 140);
      }, { passive: true });
    }

    /* Initial silent parking on Slide 0 + ResizeObserver to stay locked on settledIndex across layout changes */
    if (slides.length >= 3) {
      alignToSlideInstant(slides[0], 0, false);
    } else if (!prefersReducedMotion.matches) {
      track.classList.add('is-smooth');
    }

    if (typeof ResizeObserver !== 'undefined') {
      var ro = new ResizeObserver(function () {
        if (!pendingTarget && slides[settledIndex]) {
          alignToSlideInstant(slides[settledIndex], slides.length >= 3 ? settledIndex : null, false);
        }
      });
      ro.observe(track);
    }
  }

  function setupLightbox() {
    var lightbox = document.getElementById('ho-lightbox');
    var lbImg = document.getElementById('ho-lightbox-img');
    var lbTitle = document.getElementById('ho-lightbox-title');
    if (!lightbox || !lbImg || !lbTitle) return;

    var zoomables = document.querySelectorAll('.js-zoomable');
    for (var i = 0; i < zoomables.length; i++) {
      zoomables[i].addEventListener('click', function (e) {
        if (typeof lightbox.showModal !== 'function') return;
        var img = e.currentTarget;
        var fig = img.closest('figure');
        var capSpan = fig ? fig.querySelector('figcaption span') : null;
        var cap = capSpan ? capSpan.textContent : (img.getAttribute('alt') || 'Photo');
        lbImg.setAttribute('src', img.getAttribute('src') || '');
        lbImg.setAttribute('alt', img.getAttribute('alt') || '');
        lbTitle.textContent = cap;
        lightbox.showModal();
      });
    }

    lightbox.addEventListener('close', function () {
      lightbox.returnValue = '';
    });

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      lightbox.addEventListener('click', function (event) {
        if (event.target !== lightbox) return;
        var rect = lightbox.getBoundingClientRect();
        var inside = (
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width
        );
        if (!inside) lightbox.close();
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMinimalCarousels);
  } else {
    initMinimalCarousels();
  }
})();
