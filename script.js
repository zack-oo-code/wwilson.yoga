const menuButton = document.querySelector('.menu-toggle');
const menu = document.querySelector('.site-nav');
const header = document.querySelector('.site-header');
let menuCloseTimer;

function setMenuState(isOpen) {
  window.clearTimeout(menuCloseTimer);
  menu?.classList.toggle('open', isOpen);
  header?.classList.toggle('menu-open', isOpen);
  menuButton?.setAttribute('aria-expanded', String(isOpen));
  const menuLabel = menuButton?.querySelector('.sr-only');
  if (menuLabel) menuLabel.textContent = isOpen ? 'Close menu' : 'Open menu';

  if (isOpen) {
    document.body.classList.add('menu-open');
    return;
  }

  // Keep the page locked until the closing transition has finished.
  menuCloseTimer = window.setTimeout(() => {
    document.body.classList.remove('menu-open');
  }, 280);
}

menuButton?.addEventListener('click', () => {
  setMenuState(!menu?.classList.contains('open'));
});

function scrollToTop(event) {
  event.preventDefault();

  // `document.scrollingElement` is more reliable than window scrolling on
  // mobile Safari. Keeping the #top destination also provides a no-script
  // fallback for the footer link.
  const scrollRoot = document.scrollingElement || document.documentElement;
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  scrollRoot.scrollTo({ top: 0, left: 0, behavior });
  window.scrollTo({ top: 0, left: 0, behavior });
  history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
}

document.querySelectorAll('a[href="#top"]').forEach((link) => {
  link.addEventListener('click', scrollToTop);
});

menu?.querySelectorAll('a').forEach((link) => link.addEventListener('click', (event) => {
  const destination = link.getAttribute('href');

  // On mobile, the full-screen menu temporarily locks page scrolling while it
  // dissolves away. Handle in-page links after that transition so the target
  // section is never left behind the fixed navigation bar.
  if (destination?.startsWith('#')) {
    event.preventDefault();
    const target = document.querySelector(destination);
    setMenuState(false);

    window.setTimeout(() => {
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      history.replaceState(null, '', destination);
    }, 300);
    return;
  }

  setMenuState(false);
}));

document.querySelector('#year').textContent = new Date().getFullYear();

const root = document.documentElement;
const motionOn = root.classList.contains('motion');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
window.wwReveal = true;

/* ---------- Scroll reveals ----------
   The selectors match the hidden states in styles.css. */
const REVEAL = {
  up: '.section-label, .hero-intro, .hero .text-link, .intro-heading .about-link, .intro-note p, '
    + '.offering, .price, .ritual-content > div > p, .ritual-list li, .join-copy, .join .button, '
    + '.follow-copy, .instagram-link, .contact-detail, .faq details',
  image: '.hero-image, .about-photo, .join-photo',
  rule: '.offerings, .price, .ritual-list, .faq-list, .offering, .ritual-list li, .faq details',
  words: '.hero h1, .intro h2, .practice h2, .ritual h2, .join h2, .instagram h2, .faq h2',
};

// Wrap each word of a heading so it can rise from behind its own mask.
// Screen readers still get the whole heading through aria-label.
function splitWords(heading) {
  heading.setAttribute('aria-label', heading.textContent.replace(/\s+/g, ' ').trim());
  let index = 0;
  const walk = (node) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        const fragment = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            fragment.append(document.createTextNode(part));
            return;
          }
          const mask = document.createElement('span');
          const word = document.createElement('span');
          mask.className = 'w';
          mask.setAttribute('aria-hidden', 'true');
          word.className = 'wi';
          word.textContent = part;
          word.style.setProperty('--i', index++);
          mask.append(word);
          fragment.append(mask);
        });
        child.replaceWith(fragment);
      } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== 'BR') {
        walk(child);
      }
    });
  };
  walk(heading);
  heading.classList.add('split');
}

if (motionOn) {
  const targets = new Set();
  document.querySelectorAll(REVEAL.words).forEach((el) => { splitWords(el); targets.add(el); });
  document.querySelectorAll(REVEAL.up).forEach((el) => { el.classList.add('rv-up'); targets.add(el); });
  document.querySelectorAll(REVEAL.image).forEach((el) => { el.classList.add('rv-image'); targets.add(el); });
  document.querySelectorAll(REVEAL.rule).forEach((el) => { el.classList.add('rv-rule'); targets.add(el); });

  const STEP = 110;      // gap between items that arrive together
  const MAX_STEPS = 7;
  let firstBatch = true;

  const byPageOrder = (a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);

  const reveal = (elements, startDelay = 0) => {
    let delay = startDelay;
    elements.sort(byPageOrder).forEach((el, i) => {
      el.style.setProperty('--delay', `${delay}ms`);
      el.classList.add('is-visible');
      // The opening screen unfolds more slowly than the rest of the page.
      if (i < MAX_STEPS) delay += el.closest('.hero') ? 240 : STEP;
    });
  };

  const observer = new IntersectionObserver((entries) => {
    const arriving = entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target);
    arriving.forEach((el) => observer.unobserve(el));
    if (!arriving.length) return;
    // Give the very first screen a moment to settle before it starts moving.
    reveal(arriving, firstBatch ? 180 : 0);
    firstBatch = false;
  }, { threshold: 0, rootMargin: '0px 0px -10% 0px' });

  // Anything already scrolled past (e.g. after a reload halfway down) just appears.
  const alreadyPassed = [];
  targets.forEach((el) => {
    if (el.getBoundingClientRect().bottom < 0) alreadyPassed.push(el);
    else observer.observe(el);
  });
  alreadyPassed.forEach((el) => el.classList.add('is-visible'));
}

/* ---------- Hero photo drifts a little slower than the page (desktop) ---------- */
const heroImage = document.querySelector('.hero-image');
const wideScreen = window.matchMedia('(min-width: 761px)');
let parallaxQueued = false;

function updateParallax() {
  parallaxQueued = false;
  if (!heroImage) return;
  if (!motionOn || reducedMotion.matches || !wideScreen.matches) {
    heroImage.style.translate = '';
    return;
  }
  const offset = Math.min(window.scrollY, window.innerHeight) * 0.14;
  heroImage.style.translate = `0 ${offset.toFixed(1)}px`;
}

window.addEventListener('scroll', () => {
  if (parallaxQueued) return;
  parallaxQueued = true;
  requestAnimationFrame(updateParallax);
}, { passive: true });
wideScreen.addEventListener?.('change', updateParallax);
updateParallax();

/* ---------- FAQ answers glide open and closed ---------- */
document.querySelectorAll('.faq details').forEach((item) => {
  const summary = item.querySelector('summary');
  const answer = item.querySelector('p');
  let animation = null;

  summary.addEventListener('click', (event) => {
    if (reducedMotion.matches || !item.animate) return;
    event.preventDefault();

    const from = item.getBoundingClientRect().height;
    const opening = !item.open || item.dataset.state === 'closing';
    animation?.cancel();
    item.style.overflow = 'hidden';

    if (opening) {
      item.dataset.state = 'opening';
      item.open = true;
    } else {
      item.dataset.state = 'closing';
    }

    const border = item.offsetHeight - item.clientHeight;
    const to = opening ? item.offsetHeight : summary.offsetHeight + border;

    animation = item.animate(
      { height: [`${from}px`, `${to}px`] },
      { duration: opening ? 650 : 480, easing: 'cubic-bezier(.16,1,.3,1)' },
    );
    if (opening && answer) {
      answer.animate(
        [{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }],
        { duration: 700, delay: 90, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' },
      );
    }
    animation.onfinish = () => {
      if (!opening) item.open = false;
      delete item.dataset.state;
      item.style.overflow = '';
      animation = null;
    };
  });
});
