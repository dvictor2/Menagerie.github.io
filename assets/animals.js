// One drawing per species. Coat colours come from CSS variables, and `variant`
// (the pet's position within its species) varies the markings, so new rows in
// menagerie.sql get a portrait without any extra work.

const eye = (x, y, r = 8) => `
  <g class="eye">
    <g class="open"><circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><g class="pupil"><circle cx="${x}" cy="${y}" r="${r * 0.62}" fill="#16110d"/><circle cx="${x + r * 0.2}" cy="${y - r * 0.22}" r="${r * 0.2}" fill="#fff"/></g></g>
    <path class="shut" d="M${x - r} ${y}q${r} ${r * 0.9} ${r * 2} 0"/>
  </g>`;

const cat = (v) => `
  <path fill="var(--coat)" d="M36 200c0-44 26-66 66-66s66 22 66 66z"/>
  ${v % 2
    ? '<path fill="var(--coat)" d="M42 92 40 34c0-6 6-8 10-4l34 30zM162 92l2-58c0-6-6-8-10-4l-34 30z"/><ellipse cx="102" cy="100" rx="64" ry="54" fill="var(--coat)"/>'
    : '<path fill="var(--coat)" d="M44 90 34 42c-1-6 5-9 10-5l40 27zM160 90l10-48c1-6-5-9-10-5l-40 27z"/><path fill="var(--coat)" d="M102 44c40 0 62 20 65 48l13 6-11 9 9 11-14 3 3 13-15-2c-10 14-28 21-50 21s-40-7-50-21l-15 2 3-13-14-3 9-11-11-9 13-6c3-28 25-48 65-48z"/>'}
  <path fill="var(--mark)" d="m51 72-4-25 21 17zM153 72l4-25-21 17z"/>
  ${v % 2
    ? '<path fill="none" stroke="var(--mark)" stroke-width="7" stroke-linecap="round" d="M102 50v18M84 53l4 13M120 53l-4 13M41 98l16 3M163 98l-16 3M44 116l14-1M160 116l-14-1"/>'
    : '<path fill="var(--pale)" d="M102 44c13 0 24 2 33 6-6 14-17 24-33 24S75 64 69 50c9-4 20-6 33-6z" opacity=".55"/>'}
  <ellipse cx="102" cy="124" rx="28" ry="20" fill="var(--pale)"/>
  ${eye(76, 98, 11)}${eye(128, 98, 11)}
  <path fill="#d9566b" d="M94 113h16c2 0 3 2 2 4l-7 7a4 4 0 0 1-6 0l-7-7c-1-2 0-4 2-4z"/>
  <path fill="none" stroke="#3a2010" stroke-width="3" stroke-linecap="round" d="M102 125c0 8-13 9-15 3M102 125c0 8 13 9 15 3"/>`;

const dog = (v) => `
  <path fill="var(--coat)" d="M34 200c2-42 28-62 68-62s66 20 68 62z"/>
  <path fill="var(--pale)" d="M74 200c2-24 12-36 28-36s26 12 28 36z"/>
  ${v % 3 === 1 ? '<path fill="var(--mark)" d="M54 74 48 26c-1-7 6-9 11-4l33 28zM150 74l6-48c1-7-6-9-11-4l-33 28z"/>' : ''}
  <path fill="var(--coat)" d="M102 34c36 0 56 24 56 60 0 40-24 66-56 66s-56-26-56-66c0-36 20-60 56-60z"/>
  ${v % 3 === 2 ? '<path fill="var(--mark)" d="M106 34c32 1 52 25 52 60 0 12-3 22-7 31-24-2-42-20-42-46 0-18-3-32-3-45z"/>' : ''}
  ${v % 3 !== 1 ? '<path fill="var(--mark)" d="M66 42C46 36 24 52 22 84c-2 26 4 44 16 44 16 0 14-26 18-48 2-14 6-26 10-38zM138 42c20-6 42 10 44 42 2 26-4 44-16 44-16 0-14-26-18-48-2-14-6-26-10-38z"/>' : ''}
  <ellipse cx="102" cy="126" rx="36" ry="28" fill="var(--pale)"/>
  ${eye(79, 88, 10)}${eye(125, 88, 10)}
  <path fill="#1d1613" d="M88 104h28c5 0 7 5 4 9l-12 12a9 9 0 0 1-12 0l-12-12c-3-4-1-9 4-9z"/>
  ${v % 3 === 1
    ? '<path fill="none" stroke="#1d1613" stroke-width="3.5" stroke-linecap="round" d="M102 127v7M80 135c12 6 32 6 44 0"/><path fill="#fff" stroke="#1d1613" stroke-width="2" stroke-linejoin="round" d="m84 137 5 12 6-10z"/>'
    : '<path class="tongue" fill="#e8637a" d="M91 138h22v11a11 11 0 0 1-22 0z"/><path fill="none" stroke="#1d1613" stroke-width="3.5" stroke-linecap="round" d="M102 127v9M80 133c5 7 17 7 22 2 5 5 17 5 22-2"/>'}`;

const bird = (v) => `
  <path fill="none" stroke="var(--mark)" stroke-width="9" stroke-linecap="round" d="M4 186h202"/>
  <path fill="var(--mark)" d="m150 142 52 34c5 4 2 11-4 10l-68-10z"/>
  ${v % 2
    ? '<path fill="var(--mark)" d="M76 40C72 22 80 12 92 8c-2 10 0 14 4 20 2-8 8-14 18-14-6 10-4 18-2 28z"/>'
    : '<path fill="none" stroke="var(--mark)" stroke-width="7" stroke-linecap="round" d="M88 38c-2-12-8-18-16-20M94 36c0-10 4-17 12-21"/>'}
  <path fill="var(--coat)" d="M92 32c34 0 48 22 52 48 4 24 18 40 18 62 0 26-24 42-56 42-40 0-66-26-66-72 0-48 18-80 52-80z"/>
  <path fill="var(--pale)" d="M48 118c4-22 20-32 38-28 20 4 28 24 24 46-3 20-14 36-28 46-22-8-36-30-34-64z"/>
  <path fill="var(--mark)" d="M112 108c22-4 46 8 54 40 3 12-4 18-14 16-28-4-46-26-40-56z"/>
  <path fill="#ffb224" d="M52 74 18 86c-4 2-4 6 0 8l36 8z"/><path fill="#e08a00" d="m21 90 32-1 1 13-36-8c-3-1-3-3 3-4z"/>
  ${eye(80, 72, 11)}
  <path fill="none" stroke="#e08a00" stroke-width="7" stroke-linecap="round" d="M88 180v10M108 182v8"/>`;

const snake = () => `
  <ellipse cx="108" cy="176" rx="88" ry="24" fill="var(--mark)"/>
  <ellipse cx="108" cy="168" rx="88" ry="24" fill="var(--coat)"/>
  <ellipse cx="112" cy="146" rx="66" ry="20" fill="var(--mark)"/>
  <ellipse cx="112" cy="139" rx="66" ry="20" fill="var(--coat)"/>
  <path fill="none" stroke="var(--mark)" stroke-width="7" stroke-linecap="round" d="M44 172c8 6 18 9 28 11M96 186c14 1 28 0 40-2M160 179c9-2 17-5 22-9M66 147c8 5 16 7 24 8M116 154c12 0 24-2 34-5"/>
  <path fill="none" stroke="var(--coat)" stroke-width="34" stroke-linecap="round" d="M132 134c10-22 0-34-16-42-14-7-22-14-22-28"/>
  <path fill="none" stroke="var(--pale)" stroke-width="9" stroke-linecap="round" d="M120 128c5-14 0-22-12-28"/>
  <path class="tongue" fill="none" stroke="#e0435c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" d="M52 66H30m0 0-9-7m9 7-9 7"/>
  <path fill="var(--coat)" d="M92 26c26 0 38 14 38 31 0 19-16 29-42 29-24 0-42-8-42-22 0-20 22-38 46-38z"/>
  ${eye(78, 50, 10)}
  <path fill="none" stroke="var(--mark)" stroke-width="4" stroke-linecap="round" d="M52 70c10 4 24 5 34 2"/>`;

const hamster = () => `
  <circle cx="54" cy="62" r="21" fill="var(--coat)"/><circle cx="54" cy="63" r="11" fill="var(--mark)"/>
  <circle cx="154" cy="62" r="21" fill="var(--coat)"/><circle cx="154" cy="63" r="11" fill="var(--mark)"/>
  <path fill="var(--coat)" d="M104 44c44 0 82 38 82 92 0 40-30 64-82 64s-82-24-82-64c0-54 38-92 82-92z"/>
  <path fill="var(--pale)" d="M104 96c14 0 20 8 36 8 22 0 32 14 32 34 0 38-26 62-68 62s-68-24-68-62c0-20 10-34 32-34 16 0 22-8 36-8z"/>
  ${eye(74, 92, 11)}${eye(134, 92, 11)}
  <circle cx="56" cy="122" r="11" fill="#ff9d8a" opacity=".7"/><circle cx="152" cy="122" r="11" fill="#ff9d8a" opacity=".7"/>
  <path fill="#d9566b" d="M97 106h14c3 0 4 3 2 5l-6 6a4 4 0 0 1-6 0l-6-6c-2-2-1-5 2-5z"/>
  <path fill="none" stroke="#5b2b22" stroke-width="3" stroke-linecap="round" d="M104 118c0 8-12 9-14 3M104 118c0 8 12 9 14 3"/>
  <path fill="#fff" stroke="#5b2b22" stroke-width="2" d="M99 125h10v8a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2z"/>
  <path fill="var(--coat)" d="M68 154c10-6 24 0 25 11 0 9-11 12-19 8-8-3-13-14-6-19zM140 154c-10-6-24 0-25 11 0 9 11 12 19 8 8-3 13-14 6-19z"/>`;

const paw = () => `
  <g fill="var(--mark)"><ellipse cx="106" cy="142" rx="46" ry="38"/><circle cx="46" cy="98" r="19"/><circle cx="84" cy="64" r="21"/><circle cx="130" cy="64" r="21"/><circle cx="168" cy="98" r="19"/></g>`;

const drawings = { cat, dog, bird, snake, hamster };

export const portrait = (species, variant) =>
  `<svg viewBox="0 0 208 200" aria-hidden="true" focusable="false">${(drawings[species] ?? paw)(variant)}</svg>`;
