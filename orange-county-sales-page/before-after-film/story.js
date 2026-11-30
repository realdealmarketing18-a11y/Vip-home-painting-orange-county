/* =====================================================================
   THE STORY FILE — the only file to edit when the client changes.
   The film (film.js) reads everything below. The sales page and every
   post are recorded from the same film, so one edit here updates all.

   SWAP:CLIENT — this is an ILLUSTRATIVE homeowner (a demonstration, not
   a real client). Every client line below is marked SWAP:CLIENT. When a
   real homeowner gives written permission + photos, replace those lines,
   drop their aligned photos into img/, and set illustrative: false.

   Visualizer order never changes: Color scheme → Lighting →
   Texture & Material → Finishing touches → Their home.
   ===================================================================== */
window.VIP_FILM_STORY = {
  illustrative: true,                                   // SWAP:CLIENT → false once real
  place: 'Newport Beach',                               // SWAP:CLIENT
  phone: '(949) 418-6461',                              // = config.phone
  site: 'viphomepainting.com',

  hook: {                                               // F8 story formula
    line: 'She taped 11 paint chips to her stucco.',    // SWAP:CLIENT
    accent: 'None of them looked right.'                // SWAP:CLIENT
  },
  turn: { line: 'So she saw her own house', accent: 'in every option first.' },

  // Photos — all aligned to one frame so the house never moves.
  img: {
    before:   'img/before.jpg',
    trial:    'img/obsidian.jpg',     // the scheme she tried on and ruled out
    scheme:   'img/scheme.jpg',
    lighting: 'img/step-lighting.jpg',
    texture:  'img/step-texture.jpg',
    finish:   'img/step-finish.jpg'
  },

  steps: [
    {
      key: 'scheme', n: 1, name: 'Color scheme',
      ask: 'Which color, on this house?', askSub: 'She tried three on the real thing.',
      options: [
        { name: 'Obsidian Monolith', cans: ['#434341', '#2F2F30', '#5B5E62'],
          out: 'Too dark against the clay roof', tryOn: true },               // SWAP:CLIENT
        { name: 'Ibiza Luxury Villa', cans: ['#D1C7B8', '#E8E3DA', '#C8B59B'],
          out: 'Too close to the beige she had' },                             // SWAP:CLIENT
        { name: 'Pacific Sage Estate', cans: ['#95978A', '#E6DFD3', '#A98D4B'], chosen: true,
          meta: 'Evergreen Fog SW 9130 · Shoji White SW 7042' }
      ],
      why: 'A calm green that still reads warm at dusk.',                      // SWAP:CLIENT
      target: [0.50, 0.42]
    },
    {
      key: 'lighting', n: 2, name: 'Lighting',
      options: [
        { name: 'LED Slot Sconce', thumb: '../viz-photos/thumb-light-led-slot-sconce.jpg' },
        { name: 'Iron Scroll Lantern', thumb: '../viz-photos/thumb-light-iron-scroll-lantern.jpg', chosen: true },
        { name: 'Bronze Coach Pendant', thumb: '../viz-photos/thumb-light-bronze-coach-pendant.jpg' }
      ],
      why: 'Amber glass that welcomes you up the drive.',                      // SWAP:CLIENT
      target: [0.206, 0.45]
    },
    {
      key: 'texture', n: 3, name: 'Texture & Material',
      options: [
        { name: 'Cedar Shake', thumb: '../viz-photos/thumb-siding-cedar-shake.jpg', chosen: true },
        { name: 'Board & Batten', thumb: '../viz-photos/thumb-siding-board-batten.jpg' },
        { name: 'Stacked Stone', thumb: '../viz-photos/thumb-siding-stacked-stone-veneer.jpg' }
      ],
      why: 'Warm wood on the tower and the gables.',                           // SWAP:CLIENT
      target: [0.406, 0.34]
    },
    {
      key: 'finish', n: 4, name: 'Finishing touches',
      options: [
        { name: 'Smoked Glass Garage', thumb: '../viz-photos/thumb-premium-smoked-glass-garage.jpg' },
        { name: 'Walnut Wood Garage', thumb: '../viz-photos/thumb-premium-walnut-wood-garage.jpg', chosen: true },
        { name: 'Limestone Pillars', thumb: '../viz-photos/thumb-premium-limestone-pillars.jpg' }
      ],
      why: 'The garage stops being the biggest blank wall.',                   // SWAP:CLIENT
      target: [0.31, 0.56]
    }
  ],

  home: { eyebrow: 'Their home', line: 'Same house.', accent: 'Chosen before a brush touched it.' },

  cta: {
    line: 'See your home in every color',
    accent: 'before we paint.',
    sub: 'Book your complimentary 30-minute visualization'
  }
};
