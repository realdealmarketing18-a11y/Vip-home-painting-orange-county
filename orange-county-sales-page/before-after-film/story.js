/* =====================================================================
   THE STORY FILE — the only file to edit when the client changes.
   The film (film.js) reads everything below. The sales page and every
   post are recorded from the same film, so one edit here updates all.

   CLIENT: the Gallagher family — real clients, cleared by Fabian on
   2026-09-23 to be named and portrayed in ads (registry: gallagher-family).
   Their imagery is RENDERED, not photographed: label it as a rendering,
   never as a photo of the day. Choices below are their confirmed ones
   (Fabian, 2026-11-30). No invented quotes, days or dollars.

   Visualizer order never changes: Color scheme → Lighting →
   Texture & Material → Finishing touches → Their home.
   ===================================================================== */
window.VIP_FILM_STORY = {
  client: {
    name: 'The Gallagher Family',
    place: 'Pelican Hill, Newport Beach',
    photo: '../assets/avatar-gallagher.jpg'
  },
  tag: "Rendered visualization of the Gallaghers' project",
  fine: 'The Gallagher family, Pelican Hill, Newport Beach. Images are renderings of their project, not photographs.',
  phone: '(949) 418-6461',                              // = config.phone
  site: 'viphomepainting.com',

  hook: { line: 'The Gallaghers saw their house in all 11 colors.', accent: "Here's the one they chose." },
  // Scene 2: every scheme they saw, rendered on their house (ends on theirs)
  allSchemes: [
    ['Riviera Tuxedo', 'riviera'], ['Euro-Industrial Estate', 'euro'], ['Obsidian Monolith', 'obsidian'],
    ['Pacific Sage Estate', 'pacificsage'], ['Ibiza Luxury Villa', 'ibiza'], ['Newport Admiral', 'admiral'],
    ['Marine Layer', 'marinelayer'], ['Pebble Beach Manor', 'pebblebeach'], ['Santa Barbara Luxe', 'spanish'],
    ['Beverly Hills Resort', 'resort'], ['Coastal Organic Compound', 'organic']
  ],
  gridLabel: { line: '11 schemes.', accent: 'One house.' },

  // Scene 3: the problem with choosing from a sample (no claims, no numbers)
  problem: [
    { eyebrow: 'The usual way', line: 'Choose from a small sample.', accent: 'On the house, it reads differently.' },
    { eyebrow: 'The usual way', line: 'Then paint it again.', accent: 'The second job costs what the first did.' }
  ],

  // Scene 9: the crew. FOOTAGE NEEDED: 4 clips, ~2s each, from a real job.
  // Until then the film shows labeled placeholders.
  crew: { eyebrow: 'Then we painted it', cuts: ['Masking', 'Spraying', 'Installing', 'Finishing'], clips: [] },

  turn: { eyebrow: 'Custom Visualization Service', line: 'Then every detail,', accent: 'on their own house.' },

  // Photos — all registered to one frame so the house never moves.
  // PLACEHOLDER until the 4K step renders exist (RENDER-PROMPTS.md):
  // every step shows their finished render.
  img: {
    before:   'img/before-gallagher.jpg',
    scheme:   'img/organic-placeholder.jpg',   // 4K: scheme only
    lighting: 'img/organic-placeholder.jpg',   // 4K: + bronze geometric lanterns
    texture:  'img/organic-placeholder.jpg',   // 4K: + wood-slat entry
    finish:   'img/organic-placeholder.jpg'    // 4K: + cedar garage, limestone pillars
  },

  steps: [
    {
      key: 'scheme', n: 1, name: 'Color scheme',
      ask: 'Which color, on this house?', askSub: 'They saw every scheme on the real thing.',
      options: [
        { name: 'Riviera Tuxedo', cans: ['#EDEAE4', '#2A2A2C', '#3B3B3E'], out: 'Not the one' },
        { name: 'Newport Admiral', cans: ['#C9C6C0', '#F0EFE9', '#2F2F30'], out: 'Not the one' },
        { name: 'Coastal Organic Compound', cans: ['#EDE8DC', '#54504A', '#9C7B53'], chosen: true,
          meta: 'Alabaster SW 7008 · Urbane Bronze SW 7048' }
      ],
      why: null,
      target: [0.50, 0.42]
    },
    {
      key: 'lighting', n: 2, name: 'Lighting',
      options: [
        { name: 'LED Slot Sconce', thumb: '../viz-photos/thumb-light-led-slot-sconce.jpg' },
        { name: 'Iron Scroll Lantern', thumb: '../viz-photos/thumb-light-iron-scroll-lantern.jpg' },
        { name: 'Bronze Geometric Lantern', thumb: '../viz-photos/thumb-light-bronze-coach-pendant.jpg', chosen: true }
      ],
      why: 'Warm light that frames the front door.',
      target: [0.44, 0.40]
    },
    {
      key: 'texture', n: 3, name: 'Texture & Material',
      options: [
        { name: 'Wood-Slat Entry', thumb: 'img/thumb-wood-slat.jpg', chosen: true },
        { name: 'Stacked Stone', thumb: '../viz-photos/thumb-siding-stacked-stone-veneer.jpg' },
        { name: 'Board & Batten', thumb: '../viz-photos/thumb-siding-board-batten.jpg' }
      ],
      why: 'Warm wood that turns the entry into a portal.',
      target: [0.50, 0.30]
    },
    {
      key: 'finish', n: 4, name: 'Finishing touches',
      options: [
        { name: 'Smoked Glass Garage', thumb: '../viz-photos/thumb-premium-smoked-glass-garage.jpg' },
        { name: 'Cedar Garage + Limestone Pillars', thumb: 'img/thumb-cedar-garage.jpg', chosen: true },
        { name: 'Walnut Steel Garage', thumb: '../viz-photos/thumb-premium-walnut-wood-garage.jpg' }
      ],
      why: 'The wood carries from the door to the garage.',
      target: [0.22, 0.55]
    }
  ],

  home: { eyebrow: 'Their home', line: 'Same house.', accent: 'Chosen before a brush touched it.' },

  cta: {
    line: 'See your home in every color',
    accent: 'before we paint.',
    sub: 'Book your complimentary 30-minute visualization'
  }
};
