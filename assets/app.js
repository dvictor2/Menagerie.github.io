import { animate, spring } from './vendor/core.js';
import { portrait } from './animals.js';
import { parsePets, monthEnd, monthIndex, monthsBetween } from './data.js';
import { liquidGlass } from './glass.js';

const $ = (id) => document.getElementById(id);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ORDER_KEY = 'menagerie:order';

// Springs are described by how long they appear to take and how much they
// overshoot. Cards are large, so they barely bounce.
const SETTLE = { type: spring, visualDuration: 0.38, bounce: 0.16 };
const ARRIVE = { type: spring, visualDuration: 0.32, bounce: 0.24 };
const LEAVE = { duration: 0.16, ease: [0.4, 0, 1, 1] };
const FADE = { duration: 0.18, ease: 'easeOut' };

const calm = matchMedia('(prefers-reduced-motion: reduce)');

const store = {
  get() { try { return JSON.parse(localStorage.getItem(ORDER_KEY)) ?? []; } catch { return []; } },
  set(ids) { try { localStorage.setItem(ORDER_KEY, JSON.stringify(ids)); } catch { /* private mode */ } },
  clear() { try { localStorage.removeItem(ORDER_KEY); } catch { /* private mode */ } },
};

const plural = (n, one, many = `${one}s`) => (n === 1 ? one : many);
const longDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d}\u00a0${MONTHS[m - 1]}\u00a0${y}`; }; // never wraps mid-date
const title = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const setText = (el, text) => { if (el.textContent !== text) el.textContent = text; };

const grid = $('grid');
const query = $('query');
const state = { species: 'all', month: 0 };
let pets = [];
let first = 0;
let last = 0;

/* ---------- Cards ---------- */

function buildCard(pet) {
  const li = document.createElement('li');
  li.className = 'pet';
  li.dataset.species = pet.species ?? '';
  li.dataset.coat = pet.variant % 3;
  li.hidden = true;
  li.innerHTML = `
    <article>
      <div class="art">${portrait(pet.species, pet.variant)}</div>
      <h2></h2>
      <p class="owner"></p>
      <p class="age"><number-flow></number-flow><span></span></p>
      <p class="born"></p>
      <button type="button" class="grip" hidden><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 5h.01M13 5h.01M7 10h.01M13 10h.01M7 15h.01M13 15h.01"/></svg></button>
    </article>`;
  // Values from the SQL file only ever go in as text.
  li.querySelector('h2').textContent = pet.name;
  const kind = [{ f: 'Female', m: 'Male' }[pet.sex], pet.species].filter(Boolean).join(' ');
  li.querySelector('.owner').textContent = `${title(kind)}, with ${pet.owner}`;
  li.querySelector('.grip').setAttribute('aria-label', `Move ${pet.name}`);
  return Object.assign(pet, {
    el: li,
    number: li.querySelector('number-flow'),
    unit: li.querySelector('.age span'),
    born: li.querySelector('.born'),
    pupils: li.querySelector('.art'),
    shown: false,
  });
}

function updateCard(pet, today) {
  const gone = !!pet.death && pet.death <= today;
  const months = Math.max(0, monthsBetween(pet.birth, gone ? pet.death : today));
  const inYears = months >= 12;
  const value = inYears ? Math.floor(months / 12) : months;
  if (pet.number.value !== value) pet.number.update(value);
  setText(pet.unit, plural(value, inYears ? 'year' : 'month'));
  setText(pet.born, gone ? `${longDate(pet.birth)} to ${longDate(pet.death)}` : `Born ${longDate(pet.birth)}`);
  pet.el.classList.toggle('gone', gone);
}

/* ---------- Layout animation ----------
   Motion's layout technique (measure, change, spring from the old place), done
   with its 5 KB WAAPI core so the movement itself runs off the main thread. */

function relayout(change) {
  if (calm.matches) { change(); for (const p of pets) finishLeave(p); return; }
  const movers = [...pets.filter((p) => p.shown).map((p) => p.el), query];
  const before = new Map(movers.map((el) => [el, el.getBoundingClientRect()]));
  change();
  for (const el of movers) { el.motion?.stop(); el.style.transform = 'none'; }
  const after = new Map(movers.map((el) => [el, el.getBoundingClientRect()]));
  for (const el of movers) {
    if (el.leaving) continue;
    const a = before.get(el);
    const b = after.get(el);
    const x = a.left - b.left;
    const y = a.top - b.top;
    if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) continue;
    el.motion = animate(el, { transform: [`translate(${x}px, ${y}px)`, 'translate(0px, 0px)'] }, SETTLE);
  }
}

function enter(pet, delay = 0) {
  const { el } = pet;
  const interrupted = el.leaving;
  finishLeave(pet);
  pet.shown = true;
  el.hidden = false;
  if (pet.sortable) pet.sortable.disabled = false;
  if (calm.matches) return;
  const card = el.firstElementChild;
  el.fade = animate(card, { opacity: [interrupted ? 0.4 : 0, 1] }, { ...FADE, delay });
  el.pop = animate(card, { transform: [interrupted ? 'scale(0.94)' : 'scale(0.86)', 'scale(1)'] }, { ...ARRIVE, delay });
}

// Leaving cards are lifted out of the grid first, so the rest can close up at once.
function leave(pet) {
  const { el } = pet;
  pet.shown = false;
  if (pet.sortable) pet.sortable.disabled = true;
  if (calm.matches) { el.hidden = true; return; }
  const { offsetLeft: left, offsetTop: top, offsetWidth: width, offsetHeight: height } = el;
  return () => {
    el.leaving = true;
    el.inert = true;
    el.motion?.stop();
    Object.assign(el.style, { position: 'absolute', left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px`, transform: 'none' });
    const card = el.firstElementChild;
    const fade = (el.fade = animate(card, { opacity: 0 }, LEAVE));
    el.pop = animate(card, { transform: 'scale(0.92)' }, LEAVE);
    fade.finished.then(() => { if (el.leaving && el.fade === fade) finishLeave(pet, true); });
  };
}

function finishLeave(pet, hide = !pet.shown) {
  const { el } = pet;
  if (!el.leaving) return;
  el.leaving = false;
  el.inert = false;
  el.fade?.stop();
  el.pop?.stop();
  el.removeAttribute('style');
  el.firstElementChild.removeAttribute('style');
  el.hidden = hide;
}

/* ---------- Render ---------- */

const matches = (pet) => state.species === 'all' || pet.species === state.species;

function render({ stagger = 0 } = {}) {
  const today = monthEnd(state.month);
  const visible = new Set(pets.filter((p) => matches(p) && p.birth <= today));
  const joining = pets.filter((p) => visible.has(p) && !p.shown);
  const parting = pets.filter((p) => !visible.has(p) && p.shown);

  const change = () => {
    const exits = parting.map(leave); // measure every one before moving any
    exits.forEach((run) => run?.());
    [...grid.children]
      .map((el) => joining.find((p) => p.el === el))
      .filter(Boolean)
      .forEach((p, i) => enter(p, i * stagger));
    showEmpty(visible.size === 0);
  };
  if (joining.length || parting.length || (visible.size === 0) === $('empty').hidden) relayout(change);

  for (const p of visible) updateCard(p, today);

  const living = [...visible].filter((p) => !p.el.classList.contains('gone'));
  const owners = new Set(living.map((p) => p.owner)).size;
  const gone = visible.size - living.length;
  roll('n-alive', living.length);
  roll('n-owners', owners);
  roll('n-gone', gone);
  setText($('l-alive'), plural(living.length, 'animal'));
  setText($('l-owners'), plural(owners, 'owner'));
  $('t-gone').classList.toggle('none', gone === 0);
  $('t-gone').setAttribute('aria-hidden', gone === 0);

  setText($('month'), MONTHS[state.month % 12]);
  roll('year', Math.floor(state.month / 12));
  $('date').setAttribute('aria-valuetext', `${MONTHS[state.month % 12]} ${Math.floor(state.month / 12)}`);
  setText($('sql'), toSQL(today));

  clearTimeout(render.say);
  render.say = setTimeout(() => setText($('status'), `${visible.size} ${plural(visible.size, 'pet')} shown, ${MONTHS[state.month % 12]} ${Math.floor(state.month / 12)}`), 600);
}

const roll = (id, value) => { const el = $(id); if (el.value !== value) el.update(value); };

function showEmpty(empty) {
  $('empty').hidden = !empty;
  if (!empty) return;
  const next = pets.filter(matches).reduce((a, b) => (a.birth <= b.birth ? a : b));
  const [y, m] = next.birth.split('-').map(Number);
  setText($('empty-text'), `${next.name} is the first ${state.species === 'all' ? 'arrival' : state.species}, born ${longDate(next.birth)}.`);
  setText($('empty-jump'), `Go to ${MONTHS[m - 1]} ${y}`);
  $('empty-jump').onclick = () => { setMonth(monthIndex(next.birth)); $('date').focus({ preventScroll: true }); };
}

function toSQL(today) {
  const where = [`birth <= '${today}'`];
  if (state.species !== 'all') where.push(`species = '${state.species.replace(/['\\]/g, '\\$&')}'`);
  return `SELECT name, owner, species, birth, death,
       TIMESTAMPDIFF(YEAR, birth, LEAST(COALESCE(death, '${today}'), '${today}')) AS age
FROM pet
WHERE ${where.join('\n  AND ')};`;
}

/* ---------- Dock ---------- */

let frame = 0;
const renderSoon = () => { frame ||= requestAnimationFrame((now) => { frame = 0; pace(now); render(); }); };

// Rolling digits run on the main thread, which is most of the cost of a fast
// scrub on a slow phone. Time real frames, and if they are running late, let the
// card digits switch instantly mid-scrub. Single steps still roll.
let cost = 16;
let previous = 0;
function pace(now) {
  const scrubbing = now - previous < 120;
  previous = now;
  if (scrubbing) requestAnimationFrame((next) => { cost += (Math.min(next - now, 100) - cost) * 0.15; });
  const animated = !(scrubbing && cost > 24);
  for (const p of pets) if (p.number.animated !== animated) p.number.animated = animated;
}

function placeKnob() {
  $('scrub').style.setProperty('--p', (state.month - first) / (last - first));
}

function setMonth(month) {
  state.month = month;
  $('date').value = month - first;
  placeKnob();
  renderSoon();
}

function buildScrubber() {
  const input = $('date');
  const scrub = $('scrub');
  input.max = last - first;
  for (const pet of pets) {
    const tick = document.createElement('i');
    tick.dataset.species = pet.species ?? '';
    tick.style.left = `${((monthIndex(pet.birth) - first) / (last - first)) * 100}%`;
    $('ticks').append(tick);
  }
  input.addEventListener('input', () => setMonth(first + Number(input.value)));

  // The knob follows the finger exactly while held and springs only on jumps
  // (a tap on the track, arrow keys). Past either end the rail gives a little,
  // using the rubber-band curve from React Bits' ElasticSlider.
  let box = null;
  const rubber = (d, limit) => 2 * (1 / (1 + Math.exp(-d / limit)) - 0.5) * limit;
  input.addEventListener('pointerdown', () => { box = scrub.getBoundingClientRect(); scrub.classList.add('held'); });
  input.addEventListener('pointermove', (e) => {
    if (!box) return;
    scrub.classList.add('dragging');
    if (calm.matches) return;
    const over = Math.min(0, e.clientX - box.left) || Math.max(0, e.clientX - box.right);
    scrub.style.setProperty('--pull', `${rubber(over, 14).toFixed(2)}px`);
  });
  const release = () => {
    box = null;
    scrub.classList.remove('held', 'dragging');
    scrub.style.setProperty('--pull', '0px');
  };
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) input.addEventListener(type, release);
}

function buildSpecies() {
  const box = $('species');
  const pill = box.querySelector('.pill');
  const names = [...new Set(pets.map((p) => p.species).filter(Boolean))];
  for (const name of ['all', ...names]) {
    const label = document.createElement('label');
    const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'species', value: name, checked: name === 'all' });
    const text = document.createElement('span');
    text.textContent = name === 'all' ? 'All' : `${title(name)}s`;
    label.append(input, text);
    box.append(label);
  }
  // From affectUI's segmented control: the leading edge travels faster than the
  // trailing one, so the pill stretches towards its target like a droplet.
  const place = () => {
    const label = box.querySelector('input:checked').parentElement;
    const left = label.offsetLeft;
    pill.dataset.dir = left > (place.left ?? left) ? 'right' : 'left';
    place.left = left;
    pill.style.left = `${left}px`;
    pill.style.right = `${box.clientWidth - left - label.offsetWidth}px`;
  };
  box.addEventListener('change', (e) => {
    state.species = e.target.value;
    place();
    e.target.parentElement.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    renderSoon();
  });
  new ResizeObserver(() => {
    pill.classList.add('still');
    place();
    requestAnimationFrame(() => pill.classList.remove('still'));
  }).observe(box);
  document.fonts?.ready.then(place);
}

/* ---------- Copy ---------- */

function buildCopy() {
  const button = $('copy');
  const label = $('copy-label');
  let timer;
  button.addEventListener('click', async () => {
    let done = true;
    try { await navigator.clipboard.writeText($('sql').textContent); }
    catch {
      done = false;
      getSelection().selectAllChildren($('sql'));
    }
    button.classList.toggle('done', done);
    label.textContent = done ? 'Copied' : 'Selected';
    $('status').textContent = done ? 'Query copied' : 'Could not reach the clipboard. The query is selected instead.';
    clearTimeout(timer);
    timer = setTimeout(() => { button.classList.remove('done'); label.textContent = 'Copy'; }, 1800);
  });
}

/* ---------- Eyes follow the pointer ---------- */

function buildGaze() {
  let point = null;
  let queued = false;
  const look = () => {
    queued = false;
    const live = pets.filter((p) => p.shown);
    const boxes = live.map((p) => p.pupils.getBoundingClientRect());
    live.forEach((p, i) => {
      const b = boxes[i];
      const dx = point.x - (b.left + b.width / 2);
      const dy = point.y - (b.top + b.height * 0.45);
      const reach = Math.min(1, Math.hypot(dx, dy) / 140);
      const angle = Math.atan2(dy, dx);
      p.pupils.style.setProperty('--gx', (Math.cos(angle) * reach).toFixed(2));
      p.pupils.style.setProperty('--gy', (Math.sin(angle) * reach).toFixed(2));
    });
  };
  const watch = (e) => {
    if (calm.matches) return;
    point = { x: e.clientX, y: e.clientY };
    if (!queued) { queued = true; requestAnimationFrame(look); }
  };
  addEventListener('pointermove', watch, { passive: true });
  addEventListener('pointerdown', watch, { passive: true });
}

/* ---------- Order and drag ---------- */

const fileOrder = () => [...pets].sort((a, b) => a.row - b.row);
const isCustom = () => fileOrder().some((p, i) => p !== pets[i]);

function applyOrder(ordered) {
  pets = ordered;
  pets.forEach((p, i) => { if (p.sortable) p.sortable.index = i; });
  $('reset').hidden = !isCustom();
}

function savedOrder() {
  const rank = new Map(store.get().map((id, i) => [id, i]));
  return fileOrder().sort((a, b) => (rank.get(a.id) ?? Infinity) - (rank.get(b.id) ?? Infinity) || a.row - b.row);
}

async function buildDrag() {
  const { DragDropManager, Sortable, PointerSensor, KeyboardSensor, Feedback, Accessibility } = await import('./vendor/dnd.js');
  const name = (event) => event.operation.source?.id.split('/')[0];
  const spot = (event) => {
    const shown = pets.filter((p) => p.shown).sort((a, b) => a.sortable.index - b.sortable.index);
    return `position ${shown.findIndex((p) => p.id === event.operation.source?.id) + 1} of ${shown.length}`;
  };
  // Each curve is Motion's spring exported as a CSS linear(), so dragged cards
  // settle with exactly the same feel as filtered ones.
  const curve = (visualDuration, bounce) => {
    const [, ms, easing] = /^(\d+)ms (.+)$/.exec(spring({ keyframes: [0, 1], visualDuration, bounce, restDelta: 0.002, restSpeed: 0.02 }).toString());
    return CSS.supports('transition-timing-function', easing)
      ? { duration: Number(ms), easing }
      : { duration: 300, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };
  };
  const manager = new DragDropManager({
    plugins: (defaults) => [
      ...defaults,
      Feedback.configure({ dropAnimation: curve(0.3, 0.2) }),
      Accessibility.configure({
        screenReaderInstructions: { draggable: 'Press space to pick up, arrow keys to move, space to drop, escape to cancel.' },
        announcements: {
          dragstart: (e) => `Picked up ${name(e)}, ${spot(e)}.`,
          dragover: (e) => `${name(e)}, ${spot(e)}.`,
          dragend: (e) => (e.canceled ? `Move cancelled. ${name(e)} is back in place.` : `Dropped ${name(e)}, ${spot(e)}.`),
        },
      }),
    ],
    // The whole card drags by pointer; the small grip is the keyboard's way in.
    sensors: [PointerSensor.configure({ activatorElements: (source) => [source.element] }), KeyboardSensor],
  });
  pets.forEach((pet, index) => {
    const grip = pet.el.querySelector('.grip');
    pet.sortable = new Sortable({ id: pet.id, index, element: pet.el, handle: grip, disabled: !pet.shown, transition: curve(0.3, 0.14) }, manager);
    grip.hidden = false;
  });
  manager.monitor.addEventListener('beforedragstart', () => {
    for (const p of pets) { p.el.motion?.stop(); p.el.style.transform = ''; }
  });
  manager.monitor.addEventListener('dragend', (event) => {
    if (event.canceled) return;
    applyOrder([...pets].sort((a, b) => a.sortable.index - b.sortable.index));
    if (isCustom()) store.set(pets.map((p) => p.id));
    else store.clear();
  });
  $('hint-drag').textContent = matchMedia('(hover: hover)').matches ? 'Drag a card to rearrange.' : 'Hold a card to rearrange.';
  $('hint-drag').hidden = false;
}

$('reset').addEventListener('click', () => {
  store.clear();
  relayout(() => {
    applyOrder(fileOrder());
    grid.append(...pets.map((p) => p.el));
  });
  $('status').textContent = 'Original order restored';
  $('date').focus({ preventScroll: true });
});

/* ---------- Start ---------- */

async function start() {
  const response = await fetch('menagerie.sql');
  if (!response.ok) throw new Error(`menagerie.sql returned ${response.status}.`);
  const rows = parsePets(await response.text()).filter((p) => p.name && p.birth);
  if (!rows.length) throw new Error('menagerie.sql has no pets with a name and a birth date.');

  const counts = {};
  const ids = {};
  pets = rows.map((pet, row) => {
    const variant = (counts[pet.species] = (counts[pet.species] ?? -1) + 1);
    const seen = (ids[pet.name] = (ids[pet.name] ?? 0) + 1);
    return buildCard({ ...pet, row, variant, id: seen > 1 ? `${pet.name}/${seen}` : pet.name });
  });
  const events = pets.flatMap((p) => [p.birth, p.death]).filter(Boolean).map(monthIndex);
  first = Math.floor(Math.min(...events) / 12) * 12;
  last = Math.floor(Math.max(...events) / 12) * 12 + 11;
  state.month = last;

  applyOrder(savedOrder());
  grid.append(...pets.map((p) => p.el));
  for (const id of ['tally', 'query', 'dock']) $(id).hidden = false;
  $('year').format = { useGrouping: false };
  buildSpecies();
  buildScrubber();
  buildCopy();
  buildGaze();
  setMonth(last);
  cancelAnimationFrame(frame);
  frame = 0;
  render({ stagger: 0.035 });
  liquidGlass(document.querySelector('.glass'));
  new ResizeObserver(([e]) => document.documentElement.style.setProperty('--dock', `${e.target.offsetHeight}px`)).observe($('dock'));

  const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 300));
  idle(() => buildDrag().catch((error) => console.error('Drag and drop is unavailable:', error)));
}

start().catch((error) => {
  console.error(error);
  $('hint').hidden = true;
  $('problem').hidden = false;
  $('problem').textContent = location.protocol === 'file:'
    ? 'Browsers block pages opened from disk from reading other files. Run "python3 -m http.server" in this folder and open the address it prints.'
    : `Could not load the pets. ${error.message}`;
});
