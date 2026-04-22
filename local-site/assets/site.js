const header = document.querySelector('.site-header');
const menuToggle = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.nav-links');
const heroSlider = document.querySelector('[data-hero-slider]');
const heroSlides = heroSlider ? Array.from(heroSlider.querySelectorAll('[data-hero-slide]')) : [];
const heroDots = Array.from(document.querySelectorAll('[data-hero-dot]'));
const entryLogo = document.querySelector('.entry-logo');

let activeHeroIndex = 0;
let heroProgressFrame = null;

function syncHeader() {
  if (!header) return;
  header.classList.toggle('scrolled', window.scrollY > 12);
}

function setMobileMenuState(isOpen) {
  if (!menuToggle || !navLinks) return;

  navLinks.classList.toggle('open', isOpen);
  document.body.classList.toggle('is-nav-open', isOpen);
  header?.classList.toggle('is-menu-open', isOpen);
  menuToggle.setAttribute('aria-expanded', String(isOpen));
}

function disableEntryLogoNavigation() {
  if (!entryLogo) return;

  const blockedEvents = [
    'click',
    'auxclick',
    'mousedown',
    'mouseup',
    'pointerdown',
    'pointerup',
    'touchstart',
    'dragstart'
  ];

  entryLogo.querySelectorAll('a').forEach((anchor) => {
    anchor.removeAttribute('href');
  });

  blockedEvents.forEach((eventName) => {
    entryLogo.addEventListener(eventName, (event) => {
      event.preventDefault();
      event.stopPropagation();
    }, { capture: true });
  });
}

function stopHeroProgressLoop() {
  if (heroProgressFrame === null) return;
  window.cancelAnimationFrame(heroProgressFrame);
  heroProgressFrame = null;
}

function setHeroDotProgress(index, progress) {
  heroDots.forEach((dot, dotIndex) => {
    dot.style.setProperty('--progress', dotIndex === index ? String(progress) : '0');
  });
}

function updateHeroProgress() {
  const activeSlide = heroSlides[activeHeroIndex];

  if (!activeSlide) {
    heroProgressFrame = null;
    return;
  }

  const duration = Number.isFinite(activeSlide.duration) && activeSlide.duration > 0
    ? activeSlide.duration
    : 0;
  const progress = duration ? Math.min(activeSlide.currentTime / duration, 1) : 0;

  setHeroDotProgress(activeHeroIndex, progress);

  if (activeSlide.paused || activeSlide.ended) {
    heroProgressFrame = null;
    return;
  }

  heroProgressFrame = window.requestAnimationFrame(updateHeroProgress);
}

function startHeroProgressLoop() {
  stopHeroProgressLoop();
  heroProgressFrame = window.requestAnimationFrame(updateHeroProgress);
}

function syncHeroSlide(index, options = {}) {
  if (!heroSlides.length) return;

  const { restart = true } = options;
  const nextIndex = (index + heroSlides.length) % heroSlides.length;

  heroSlides.forEach((slide, slideIndex) => {
    const isActive = slideIndex === nextIndex;
    slide.classList.toggle('is-active', isActive);
    slide.muted = true;

    if (isActive) {
      if (restart) {
        try {
          slide.currentTime = 0;
        } catch (error) {
          // Some browsers block seeking before enough data is loaded.
        }
      }

      slide.play().catch(() => {});
      return;
    }

    slide.pause();

    try {
      slide.currentTime = 0;
    } catch (error) {
      // Some browsers block seeking before enough data is loaded.
    }
  });

  heroDots.forEach((dot, dotIndex) => {
    const isActive = dotIndex === nextIndex;
    dot.classList.toggle('active', isActive);
    dot.setAttribute('aria-pressed', String(isActive));
  });

  activeHeroIndex = nextIndex;
  setHeroDotProgress(activeHeroIndex, 0);
  startHeroProgressLoop();

  return nextIndex;
}

if (menuToggle && navLinks) {
  menuToggle.setAttribute('aria-expanded', 'false');

  menuToggle.addEventListener('click', () => {
    setMobileMenuState(!navLinks.classList.contains('open'));
  });

  navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      setMobileMenuState(false);
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      setMobileMenuState(false);
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 980) {
      setMobileMenuState(false);
    }
  });

  document.addEventListener('click', (event) => {
    if (!navLinks.classList.contains('open')) return;
    if (header?.contains(event.target)) return;
    setMobileMenuState(false);
  });
}

document.querySelectorAll('.top-link').forEach((button) => {
  button.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
});

function initProjectGalleries() {
  const galleries = Array.from(document.querySelectorAll('[data-project-gallery]'));

  galleries.forEach((gallery) => {
    const track = gallery.querySelector('[data-gallery-track]');
    const slides = Array.from(gallery.querySelectorAll('[data-gallery-slide]'));
    const prevButton = gallery.querySelector('[data-gallery-prev]');
    const nextButton = gallery.querySelector('[data-gallery-next]');
    const dots = Array.from(gallery.querySelectorAll('[data-gallery-dot]'));

    if (!track || !slides.length) return;

    const getActiveIndex = () => {
      let closestIndex = 0;
      let smallestDistance = Number.POSITIVE_INFINITY;

      slides.forEach((slide, slideIndex) => {
        const distance = Math.abs(track.scrollLeft - slide.offsetLeft);

        if (distance < smallestDistance) {
          smallestDistance = distance;
          closestIndex = slideIndex;
        }
      });

      return closestIndex;
    };

    const scrollToIndex = (index) => {
      const boundedIndex = Math.max(0, Math.min(index, slides.length - 1));
      track.scrollTo({
        left: slides[boundedIndex].offsetLeft,
        behavior: 'smooth'
      });
    };

    const updateState = () => {
      const activeIndex = getActiveIndex();
      const isAtStart = activeIndex <= 0;
      const isAtEnd = activeIndex >= slides.length - 1;

      if (prevButton) prevButton.disabled = isAtStart || slides.length <= 1;
      if (nextButton) nextButton.disabled = isAtEnd || slides.length <= 1;

      dots.forEach((dot, dotIndex) => {
        dot.classList.toggle('is-active', dotIndex === activeIndex);
        dot.setAttribute('aria-current', dotIndex === activeIndex ? 'true' : 'false');
      });

      if (slides.length <= 1) {
        if (prevButton) prevButton.hidden = true;
        if (nextButton) nextButton.hidden = true;
      }
    };

    if (prevButton) {
      prevButton.addEventListener('click', () => {
        scrollToIndex(getActiveIndex() - 1);
      });
    }

    if (nextButton) {
      nextButton.addEventListener('click', () => {
        scrollToIndex(getActiveIndex() + 1);
      });
    }

    dots.forEach((dot, dotIndex) => {
      dot.addEventListener('click', () => {
        scrollToIndex(dotIndex);
      });
    });

    track.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        scrollToIndex(getActiveIndex() - 1);
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        scrollToIndex(getActiveIndex() + 1);
      }
    });

    track.addEventListener('scroll', updateState, { passive: true });
    window.addEventListener('resize', updateState);
    updateState();
  });
}

function initWorksFilters() {
  const filterShells = Array.from(document.querySelectorAll('[data-works-filter-shell]'));

  filterShells.forEach((shell) => {
    const tabs = Array.from(shell.querySelectorAll('[data-works-filter]'));
    const cards = Array.from(shell.querySelectorAll('[data-project-card]'));

    if (!tabs.length || !cards.length) return;

    const applyFilter = (value) => {
      const normalizedValue = String(value || 'all');

      tabs.forEach((tab) => {
        const isActive = String(tab.dataset.worksFilter || 'all') === normalizedValue;
        tab.classList.toggle('is-active', isActive);
        tab.setAttribute('aria-pressed', String(isActive));
      });

      cards.forEach((card) => {
        const cardType = String(card.dataset.projectType || '');
        const shouldShow = normalizedValue === 'all' || cardType === normalizedValue;
        card.hidden = !shouldShow;
      });
    };

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        applyFilter(tab.dataset.worksFilter || 'all');
      });
    });

    applyFilter('all');
  });
}

if (heroSlides.length) {
  heroSlides.forEach((slide, slideIndex) => {
    slide.preload = 'auto';
    slide.removeAttribute('loop');

    slide.addEventListener('loadedmetadata', () => {
      if (slideIndex === activeHeroIndex) {
        updateHeroProgress();
      }
    });

    slide.addEventListener('play', () => {
      if (slideIndex === activeHeroIndex) {
        startHeroProgressLoop();
      }
    });

    slide.addEventListener('pause', () => {
      if (slideIndex === activeHeroIndex) {
        updateHeroProgress();
      }
    });

    slide.addEventListener('ended', () => {
      if (slideIndex !== activeHeroIndex) return;
      activeHeroIndex = syncHeroSlide(activeHeroIndex + 1) ?? activeHeroIndex;
    });
  });

  activeHeroIndex = syncHeroSlide(0, { restart: false }) ?? 0;

  heroDots.forEach((dot) => {
    dot.addEventListener('click', () => {
      activeHeroIndex = syncHeroSlide(Number(dot.dataset.heroDot || 0)) ?? activeHeroIndex;
    });
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopHeroProgressLoop();
      heroSlides[activeHeroIndex]?.pause();
      return;
    }

    heroSlides[activeHeroIndex]?.play().catch(() => {});
    startHeroProgressLoop();
  });
}

window.addEventListener('scroll', syncHeader);
syncHeader();
disableEntryLogoNavigation();
initProjectGalleries();
initWorksFilters();
