'use strict';

// Drop in the public store URLs when listings exist. Official Apple or Google
// badge artwork is not used here; simple text buttons avoid their usage rules.
const STORE_LINKS = {
  appStore: '', // e.g. 'https://apps.apple.com/app/idXXXXXXXX'
  googlePlay: '' // e.g. 'https://play.google.com/store/apps/details?id=com.tanapp.mobile'
};

const CAROUSEL_INTERVAL = 5500;

function setupPromptRotation() {
  const promptText = document.querySelector('#prompt-text');
  const nextPrompt = document.querySelector('#next-prompt');
  const morePrompts = document.querySelector('#more-prompts');
  if (!promptText || !nextPrompt || !morePrompts) return;

  const prompts = [
    promptText.textContent.trim(),
    ...Array.from(morePrompts.content.querySelectorAll('li'), item => item.textContent.trim())
  ].filter(Boolean);
  if (prompts.length < 2) return;

  let promptIndex = 0;
  nextPrompt.addEventListener('click', () => {
    promptIndex = (promptIndex + 1) % prompts.length;
    promptText.textContent = prompts[promptIndex];
  });
  nextPrompt.hidden = false;
}

function setupStoreLinks() {
  document.querySelectorAll('[data-store]').forEach(link => {
    const url = STORE_LINKS[link.dataset.store];
    const name = link.textContent.trim();
    if (url) {
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.removeAttribute('aria-disabled');
      link.setAttribute('aria-label', name);
    } else {
      link.removeAttribute('href');
      link.setAttribute('aria-disabled', 'true');
      link.setAttribute('aria-label', `${name}, coming soon`);
    }
  });
}

function setupPhoneCarousel() {
  const carousel = document.querySelector('.phone-carousel');
  if (!carousel) return;

  const track = carousel.querySelector('.carousel-track');
  const dotsRoot = carousel.querySelector('.carousel-dots');
  const slides = Array.from(carousel.querySelectorAll('.carousel-slide'));
  if (!track || !dotsRoot || slides.length < 2) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const dots = slides.map((slide, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'carousel-dot';
    button.setAttribute('aria-label', `Show example ${index + 1} of ${slides.length}`);
    button.addEventListener('click', () => goTo(index, true));
    dotsRoot.append(button);
    return button;
  });
  dotsRoot.hidden = false;

  let index = 0;
  let timer = 0;

  function prefersReducedMotion() {
    return reduceMotion.matches;
  }

  function slideWidth() {
    return track.clientWidth;
  }

  function update() {
    slides.forEach((slide, itemIndex) => {
      const current = itemIndex === index;
      slide.setAttribute('aria-hidden', current ? 'false' : 'true');
      if (current) slide.removeAttribute('inert');
      else slide.setAttribute('inert', '');
    });
    dots.forEach((dot, itemIndex) => {
      if (itemIndex === index) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  }

  function goTo(next, userAction) {
    index = (next + slides.length) % slides.length;
    track.scrollTo({
      left: slideWidth() * index,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth'
    });
    update();
    if (userAction) restartTimer();
  }

  function play() {
    if (prefersReducedMotion() || timer || document.hidden) return;
    timer = window.setInterval(() => goTo(index + 1), CAROUSEL_INTERVAL);
  }

  function pause() {
    window.clearInterval(timer);
    timer = 0;
  }

  function restartTimer() {
    pause();
    play();
  }

  track.addEventListener('scroll', () => {
    const width = slideWidth();
    if (!width) return;
    const next = Math.round(track.scrollLeft / width);
    if (next !== index && next >= 0 && next < slides.length) {
      index = next;
      update();
    }
  }, { passive: true });

  track.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goTo(index + 1, true);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goTo(index - 1, true);
    } else if (event.key === 'Home') {
      event.preventDefault();
      goTo(0, true);
    } else if (event.key === 'End') {
      event.preventDefault();
      goTo(slides.length - 1, true);
    }
  });

  carousel.addEventListener('mouseenter', pause);
  carousel.addEventListener('mouseleave', play);
  carousel.addEventListener('focusin', pause);
  carousel.addEventListener('focusout', event => {
    if (!carousel.contains(event.relatedTarget)) play();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else play();
  });
  reduceMotion.addEventListener('change', () => {
    if (prefersReducedMotion()) pause();
    else play();
  });
  window.addEventListener('resize', () => {
    track.scrollTo({ left: slideWidth() * index, behavior: 'auto' });
  });

  update();
  play();
}

setupPromptRotation();
setupStoreLinks();
setupPhoneCarousel();
