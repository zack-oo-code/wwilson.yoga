const root = document.documentElement;
const motionOn = root.classList.contains('motion');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
window.wwReveal = true;

const year = document.querySelector('#year');
if (year) year.textContent = new Date().getFullYear();

/* ---------- Menu ---------- */
const menuButton = document.querySelector('.menu-button');
const menu = document.querySelector('#menu');

function setMenu(open) {
  if (!menuButton || !menu) return;
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.querySelector('.sr-only').textContent = open ? 'Close menu' : 'Open menu';
  menu.classList.toggle('open', open);
  document.body.classList.toggle('menu-open', open);
}

menuButton?.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
menu?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu?.classList.contains('open')) {
    setMenu(false);
    menuButton.focus();
  }
});

/* ---------- Scroll reveals ----------
   Keep these selectors in step with the "Scroll reveals" rules in styles.css. */
const REVEAL = {
  up: '.sec-label, .hero-foot > .caption, .hero-actions, .start-head > .caption, .flip, .lede, .pace-format, .pace-q, .class-card, .pace-cta, .prose p, .prose .text-link, .steps li, .join .wrap > .caption, .join .btn, .contact-list a, .faq-list details',
  image: '.photo',
  words: '.hero h1, .band h2, .quote-text',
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
  const mark = (selector, className) => document.querySelectorAll(selector).forEach((el) => {
    if (className) el.classList.add(className);
    targets.add(el);
  });
  document.querySelectorAll(REVEAL.words).forEach((el) => { splitWords(el); targets.add(el); });
  mark(REVEAL.up, 'rv-up');
  mark(REVEAL.image, 'rv-image');

  const STEP = 90;        // gap between items that arrive together
  const MAX_STEPS = 9;
  let firstBatch = true;
  const byPageOrder = (a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);

  const reveal = (elements, startDelay) => {
    let delay = startDelay;
    elements.sort(byPageOrder).forEach((el, i) => {
      el.style.setProperty('--delay', `${delay}ms`);
      el.classList.add('is-visible');
      if (i < MAX_STEPS) delay += el.closest('.hero') ? 150 : STEP;
    });
  };

  const observer = new IntersectionObserver((entries) => {
    const arriving = entries.filter((entry) => entry.isIntersecting).map((entry) => entry.target);
    arriving.forEach((el) => observer.unobserve(el));
    if (!arriving.length) return;
    reveal(arriving, firstBatch ? 250 : 0);   // let the first screen settle before it moves
    firstBatch = false;
  }, { threshold: 0, rootMargin: '0px 0px -8% 0px' });

  // Anything already scrolled past (e.g. after a reload halfway down) just appears.
  targets.forEach((el) => {
    if (el.getBoundingClientRect().bottom < 0) el.classList.add('is-visible');
    else observer.observe(el);
  });
}

/* ---------- FAQ answers glide open and closed ---------- */
document.querySelectorAll('.faq-list details').forEach((item) => {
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
      { duration: opening ? 620 : 460, easing: 'cubic-bezier(.16,1,.3,1)' },
    );
    if (opening && answer) {
      answer.animate(
        [{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0' }],
        { duration: 650, delay: 80, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' },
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

/* ---------- Start here: cards that turn over ---------- */
document.querySelectorAll('.flip').forEach((card) => {
  card.addEventListener('click', () => {
    const flipped = card.classList.toggle('is-flipped');
    card.setAttribute('aria-pressed', String(flipped));
  });
});

/* ---------- Ways to practice: price switch + class cards ---------- */
const PRICES = {
  private: { label: 'Private 1:1', price: '$40 per class' },
  group: { label: 'Small group of three', price: '$25 per person' },
};
const paceState = { format: 'private', cls: null };
const classCards = document.querySelector('.class-cards');
const paceBook = document.querySelector('.pace-book');
const paceSummary = document.querySelector('.pace-summary');

/* Prices count between $40 and $25 instead of jumping */
function countPrice(el, target) {
  const [, toNum, suffix] = target.match(/\$(\d+)(.*)/);
  const from = parseInt(el.textContent.replace(/[^0-9]/g, ''), 10) || Number(toNum);
  const to = Number(toNum);
  if (reducedMotion.matches || from === to) { el.textContent = target; return; }
  const start = performance.now();
  const duration = 650;
  const step = (now) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = `$${Math.round(from + (to - from) * eased)}${suffix}`;
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function updatePace() {
  const format = PRICES[paceState.format];
  document.querySelector('.segmented')?.setAttribute('data-active', paceState.format);
  document.querySelectorAll('.class-price').forEach((el) => {
    if (el.textContent === format.price) return;
    countPrice(el, format.price);
  });
  const card = paceState.cls && document.querySelector(`.class-card[data-class="${paceState.cls}"]`);
  classCards.classList.toggle('has-pick', Boolean(card));
  if (card) {
    const name = card.querySelector('.class-name').textContent;
    paceBook.textContent = `Book ${name} ↗`;
    paceSummary.textContent = `${name} · ${format.label} · 60 min · ${format.price} (AUD)`;
  } else {
    paceBook.textContent = 'Book a class ↗';
    paceSummary.textContent = 'Every class is designed with beginners in mind.';
  }
}

document.querySelectorAll('.seg').forEach((seg) => {
  seg.addEventListener('click', () => {
    paceState.format = seg.dataset.format;
    document.querySelectorAll('.seg').forEach((s) => s.setAttribute('aria-pressed', String(s === seg)));
    updatePace();
  });
});

document.querySelectorAll('.class-card').forEach((card) => {
  card.addEventListener('click', () => {
    paceState.cls = paceState.cls === card.dataset.class ? null : card.dataset.class;   // tap again to clear
    document.querySelectorAll('.class-card').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.class === paceState.cls)));
    updatePace();
  });
});

/* ---------- Top bar turns white over the olive bands ---------- */
const bar = document.querySelector('.bar');
const darkBands = [...document.querySelectorAll('.band-olive')];
function updateBarTone() {
  if (!bar) return;
  const y = bar.offsetHeight / 2;
  const dark = darkBands.some((band) => {
    const r = band.getBoundingClientRect();
    return r.top <= y && r.bottom >= y;
  });
  bar.classList.toggle('on-dark', dark);
}
window.addEventListener('scroll', updateBarTone, { passive: true });
window.addEventListener('resize', updateBarTone);
updateBarTone();

/* ---------- Buttons lean gently toward the pointer (mouse only) ---------- */
if (motionOn && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  document.querySelectorAll('.btn, .bar-book').forEach((button) => {
    button.addEventListener('pointermove', (event) => {
      const r = button.getBoundingClientRect();
      const x = (event.clientX - r.left - r.width / 2) * 0.18;
      const y = (event.clientY - r.top - r.height / 2) * 0.28;
      button.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    });
    button.addEventListener('pointerleave', () => { button.style.translate = ''; });
  });
}

/* ---------- Photos drift slower than the page (phone and desktop) ---------- */
const driftPhotos = [...document.querySelectorAll('.hero-photo .photo, .about-photo .photo, .ritual-photo .photo')];
let driftQueued = false;
function updateDrift() {
  driftQueued = false;
  if (!motionOn || reducedMotion.matches) return;
  const vh = window.innerHeight;
  driftPhotos.forEach((img) => {
    if (!img.classList.contains('is-visible')) return;     // wait until the photo has appeared
    const r = img.parentElement.getBoundingClientRect();
    if (r.bottom < -120 || r.top > vh + 120) return;
    const progress = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);   // about -1 to 1 across the screen
    const room = r.height * 0.05;                                                   // stays inside the 1.12 scale
    img.style.translate = `0 ${(-progress * room).toFixed(1)}px`;
  });
}
window.addEventListener('scroll', () => {
  if (driftQueued) return;
  driftQueued = true;
  requestAnimationFrame(updateDrift);
}, { passive: true });
window.addEventListener('resize', updateDrift);
driftPhotos.forEach((img) => img.addEventListener('animationstart', updateDrift));
updateDrift();

/* ---------- Start here cards peek once when they come into view ---------- */
const flipGroup = document.querySelector('.flips');
if (flipGroup && motionOn && 'IntersectionObserver' in window) {
  const peekObserver = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    peekObserver.disconnect();
    flipGroup.querySelectorAll('.flip').forEach((card, i) => {
      card.style.setProperty('--peek-delay', `${900 + i * 220}ms`);
      card.classList.add('peek');
      const done = (event) => {
        if (event.animationName !== 'peek') return;   // ignore the card's own scroll-in animation
        card.classList.remove('peek');
        card.removeEventListener('animationend', done);
      };
      card.addEventListener('animationend', done);
    });
  }, { threshold: 0.6 });
  peekObserver.observe(flipGroup);
}
