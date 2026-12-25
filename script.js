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

/* ---------- Opening: the logo is painted in, then the page appears ---------- */
const introDone = new Promise((resolve) => {
  if (!root.classList.contains('intro-on')) { resolve(); return; }
  let finished = false;
  const finish = (skipped) => {
    if (finished) return;
    finished = true;
    if (skipped) root.classList.add('intro-skip');
    root.classList.remove('intro-wait');
    resolve();
    setTimeout(() => root.classList.remove('intro-on', 'intro-skip'), skipped ? 400 : 700);
  };
  setTimeout(() => finish(false), 1450);
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((type) => {
    window.addEventListener(type, () => finish(true), { once: true, passive: true });
  });
});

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
    if (firstBatch) {
      // let the first screen settle (or the opening finish) before it moves
      firstBatch = false;
      const opening = root.classList.contains('intro-on');
      introDone.then(() => reveal(arriving, opening ? 120 : 250));
      return;
    }
    reveal(arriving, 0);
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
/* ---------- Booking buttons ("Let's meet", "Book a class") ----------
   Hover: olive ink spreads from where the pointer came in, the letters roll up in a wave
   and the arrow flies out and back in. Tap: a soft ripple from the finger.
   "Book a class" also rolls to the new class name and catches the light when a class is picked. */
const ARROW = '\u2197\uFE0E';
const make = (tag, cls) => { const n = document.createElement(tag); n.className = cls; n.setAttribute('aria-hidden', 'true'); return n; };
function fillLabel(label, text, entering) {
  label.textContent = '';
  label.dataset.text = text;
  [...text].forEach((ch, i) => {
    const s = document.createElement('span');
    s.className = entering ? 'ch is-in' : 'ch';
    s.style.setProperty('--i', i);
    s.textContent = ch === ' ' ? '\u00A0' : ch;
    label.append(s);
  });
}
function placeInk(btn, event) {
  const r = btn.getBoundingClientRect();
  btn.style.setProperty('--x', `${(event.clientX - r.left).toFixed(0)}px`);
  btn.style.setProperty('--y', `${(event.clientY - r.top).toFixed(0)}px`);
  btn.style.setProperty('--d', `${(Math.hypot(r.width, r.height) * 2.1).toFixed(0)}px`);
}
function enhanceButton(btn) {
  const text = btn.textContent.replace(/[\u2197\uFE0E\uFE0F]/g, '').trim();
  const ink = make('span', 'btn-ink');
  const label = make('span', 'btn-label');
  const arrow = make('span', 'btn-arrow');
  arrow.innerHTML = `<span>${ARROW}</span><span>${ARROW}</span>`;
  fillLabel(label, text);
  btn.textContent = '';
  btn.setAttribute('aria-label', text);
  btn.append(ink, label, arrow);
  btn.classList.add('btn-fx');
  btn.addEventListener('pointerenter', (e) => placeInk(btn, e));
  btn.addEventListener('pointerleave', (e) => placeInk(btn, e));
  btn.addEventListener('pointerdown', (e) => {
    placeInk(btn, e);
    if (reducedMotion.matches) return;
    const ripple = make('span', 'btn-ripple');
    btn.append(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
  });
}
function shineButton(btn) {
  if (reducedMotion.matches) return;
  btn.classList.remove('is-shining');
  void btn.offsetWidth;                      // restart the shine
  btn.classList.add('is-shining');
  btn.addEventListener('animationend', (e) => { if (e.animationName === 'btn-shine') btn.classList.remove('is-shining'); });
}
function setButtonLabel(btn, text, shine) {
  const label = btn.querySelector('.btn-label');
  if (!label) { btn.textContent = `${text} ${ARROW}`; return; }
  btn.setAttribute('aria-label', text);
  label._next = text;
  if (label.dataset.text === text && !label._out) { if (shine) shineButton(btn); return; }
  if (!motionOn || reducedMotion.matches || !btn.animate) { fillLabel(label, text); if (shine) shineButton(btn); return; }
  const from = btn.getBoundingClientRect().width;
  if (label._out) label._out.cancel();
  label._out = label.animate(
    [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-70%)', opacity: 0 }],
    { duration: 170, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' },
  );
  label._out.onfinish = () => {
    const out = label._out;
    label._out = null;
    fillLabel(label, label._next, true);
    out.cancel();
    const to = btn.getBoundingClientRect().width;
    if (Math.abs(to - from) > 1) btn.animate([{ width: `${from}px` }, { width: `${to}px` }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' });
    if (shine) shineButton(btn);
  };
}
document.querySelectorAll('a.btn').forEach(enhanceButton);

const paceBook = document.querySelector('.pace-book');
const paceSummary = document.querySelector('.pace-summary');

/* Prices glide out and the new price rises in (one smooth swap instead of ticking digits) */
function countPrice(el, target) {
  el._target = target;
  const running = el.getAnimations ? el.getAnimations() : [];
  if (el.textContent === target && !running.length) return;
  if (reducedMotion.matches || !el.animate) { el.textContent = target; return; }
  running.forEach((a) => a.cancel());
  const out = el.animate(
    [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(-0.45em)' }],
    { duration: 160, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' },
  );
  out.onfinish = () => {
    el.textContent = el._target;
    out.cancel();
    el.animate(
      [{ opacity: 0, transform: 'translateY(0.45em)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 460, easing: 'cubic-bezier(.16,1,.3,1)' },
    );
  };
}

function updatePace() {
  const format = PRICES[paceState.format];
  document.querySelector('.segmented')?.setAttribute('data-active', paceState.format);
  document.querySelectorAll('.class-price').forEach((el) => {
    countPrice(el, format.price);
  });
  const card = paceState.cls && document.querySelector(`.class-card[data-class="${paceState.cls}"]`);
  classCards.classList.toggle('has-pick', Boolean(card));
  if (card) {
    const name = card.querySelector('.class-name').textContent;
    setButtonLabel(paceBook, `Book ${name}`, true);
    paceSummary.textContent = `${name} · ${format.label} · 60 min · ${format.price} (AUD)`;
  } else {
    setButtonLabel(paceBook, 'Book a class');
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
      button.style.setProperty('--mx', `${(x * 0.45).toFixed(1)}px`);   // label floats a little further
      button.style.setProperty('--my', `${(y * 0.45).toFixed(1)}px`);
    });
    button.addEventListener('pointerleave', () => {
      button.style.translate = '';
      button.style.setProperty('--mx', '0px');
      button.style.setProperty('--my', '0px');
    });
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

/* ---------- One breathing rhythm for everything that moves on its own ----------
   4 s in, 6 s out. Every breath is tied to the same clock (startTime 0),
   so the hero photo and the booking button always breathe together. */
const BREATH = 10000;
function breathe(el, from, to) {
  if (!motionOn || reducedMotion.matches || !el || !el.animate) return;
  const anim = el.animate([
    Object.assign({ offset: 0, easing: 'cubic-bezier(.45,0,.55,1)' }, from),
    Object.assign({ offset: 0.4, easing: 'cubic-bezier(.45,0,.55,1)' }, to),
    Object.assign({ offset: 1 }, from),
  ], { duration: BREATH, iterations: Infinity });
  try { anim.startTime = 0; } catch (e) { /* older browsers: still breathes, just not in step */ }
}
// The hero photo starts breathing once it has appeared: moving it while it is still hidden
// would stop the browser from noticing it on screen, and it would never be revealed.
const heroPhoto = document.querySelector('.hero-photo .photo');
const startHeroBreath = () => breathe(heroPhoto, { transform: 'scale(1)' }, { transform: 'scale(1.05)' });
if (heroPhoto && motionOn) {
  if (heroPhoto.classList.contains('is-visible')) startHeroBreath();
  else {
    const watch = new MutationObserver(() => {
      if (!heroPhoto.classList.contains('is-visible')) return;
      watch.disconnect();
      startHeroBreath();
    });
    watch.observe(heroPhoto, { attributes: true, attributeFilter: ['class'] });
  }
}
breathe(document.querySelector('.join .btn'),
  { boxShadow: '0 0 0 0 rgba(141,30,22,0), 0 0 0 0 rgba(141,30,22,0)' },
  { boxShadow: '0 0 0 10px rgba(141,30,22,.1), 0 14px 34px -10px rgba(141,30,22,.5)' });
