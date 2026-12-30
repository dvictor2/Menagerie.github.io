// Liquid glass, after rdev/liquid-glass-react: an SVG displacement map applied
// through backdrop-filter, so whatever scrolls underneath bends at the rim.
// That library is React-only and redraws on every pointer move. This version
// draws the lens once per size, then leaves the work to the compositor.
//
// Only Chromium can run an SVG filter in backdrop-filter. Everywhere else, and
// on modest hardware, the plain CSS blur in styles.css stays in place.

const RIM = 26;     // width of the bent edge, px
const BEND = 92;    // displacement scale, px (moves a pixel by at most half of this)

const canRefract = () =>
  !!navigator.userAgentData?.brands?.some((b) => b.brand === 'Chromium') &&
  (navigator.deviceMemory ?? 8) > 4 &&
  (navigator.hardwareConcurrency ?? 8) > 4 &&
  !matchMedia('(prefers-reduced-transparency: reduce)').matches;

function lens(w, h, radius) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(w, h);
  const r = Math.min(radius, w / 2, h / 2);
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i += 4) {
      // Distance to the rounded-rect edge, and the direction pointing out of it.
      const px = x + 0.5 - w / 2;
      const py = y + 0.5 - h / 2;
      const qx = Math.abs(px) - (w / 2 - r);
      const qy = Math.abs(py) - (h / 2 - r);
      let nx = 0;
      let ny = 0;
      let edge;
      if (qx > 0 && qy > 0) {
        const len = Math.hypot(qx, qy) || 1;
        edge = r - len;
        nx = qx / len;
        ny = qy / len;
      } else if (qx > qy) { edge = r - qx; nx = 1; }
      else { edge = r - qy; ny = 1; }
      // Circular bevel: flat in the middle, steepest right at the rim.
      const t = Math.min(1, Math.max(0, 1 - edge / RIM));
      const bend = 1 - Math.sqrt(1 - t * t);
      image.data[i] = 128 - Math.sign(px) * nx * bend * 127;
      image.data[i + 1] = 128 - Math.sign(py) * ny * bend * 127;
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

export function liquidGlass(pane) {
  if (!canRefract()) return;
  const host = document.createElement('div');
  host.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
    <filter id="lens" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x="0" y="0" color-interpolation-filters="sRGB">
      <feImage x="0" y="0" preserveAspectRatio="none" result="map"/>
      <feDisplacementMap in="SourceGraphic" in2="map" scale="${BEND}" xChannelSelector="R" yChannelSelector="G"/>
    </filter></svg>`;
  document.body.append(host);
  const filter = host.querySelector('filter');
  const map = host.querySelector('feImage');

  let last = '';
  const draw = () => {
    const w = Math.round(pane.offsetWidth);
    const h = Math.round(pane.offsetHeight);
    if (!w || !h || last === `${w}x${h}`) return;
    last = `${w}x${h}`;
    for (const el of [filter, map]) {
      el.setAttribute('width', w);
      el.setAttribute('height', h);
    }
    map.setAttribute('href', lens(w, h, parseFloat(getComputedStyle(pane).borderTopLeftRadius)));
    pane.classList.add('refracts');
  };
  let timer;
  new ResizeObserver(() => { clearTimeout(timer); timer = setTimeout(draw, last ? 120 : 0); }).observe(pane);
}
