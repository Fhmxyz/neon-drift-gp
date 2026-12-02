// The five circuits of Neon Drift GP. Each track is a closed loop of
// control points (world units), smoothed by Catmull-Rom in trackmath.js.
// Shapes are original: no real-world circuit is copied.
import { sampleLoop } from './trackmath.js';

function makeTrack(def) {
  const loop = sampleLoop(def.control, 24);
  return { ...def, loop, lengthMetres: Math.round(loop.length / 10) };
}

// World layout notes (x right, y down, origin top-left of the map):
// every circuit fits inside roughly 3000 x 1900 so the minimap reads.
export const TRACKS = [
  makeTrack({
    id: 'coral-coast',
    name: 'Coral Coast',
    tagline: 'Hairpins above the reef',
    weather: 'sun',
    grip: 1.0,
    width: 116,
    ground: '#3f7d5a',
    groundAlt: '#356b4d',
    asphalt: '#3a3f4a',
    edge: '#f2f2e8',
    accent: '#ff7a59',
    control: [
      [420, 300], [900, 220], [1500, 260], [2100, 300], [2560, 420],
      [2700, 700], [2500, 900], [2620, 1150], [2400, 1420], [1900, 1560],
      [1500, 1400], [1150, 1560], [700, 1500], [420, 1300], [560, 1050],
      [380, 800], [300, 560],
    ],
  }),
  makeTrack({
    id: 'neon-grid',
    name: 'Neon Grid',
    tagline: 'Ninety degrees, zero mercy',
    weather: 'night',
    grip: 0.97,
    width: 108,
    ground: '#141428',
    groundAlt: '#101022',
    asphalt: '#232338',
    edge: '#35f0ff',
    accent: '#ff2e88',
    control: [
      [500, 400], [1200, 400], [1900, 400], [2450, 400], [2450, 900],
      [2450, 1400], [1900, 1400], [1900, 950], [1300, 950], [1300, 1400],
      [700, 1400], [700, 900], [500, 900],
    ],
  }),
  makeTrack({
    id: 'summit-pass',
    name: 'Summit Pass',
    tagline: 'Switchbacks in the rain',
    weather: 'rain',
    grip: 0.86,
    width: 104,
    ground: '#4a5a52',
    groundAlt: '#42524a',
    asphalt: '#33373d',
    edge: '#ffd23e',
    accent: '#7ee0ff',
    control: [
      [400, 1450], [700, 1150], [450, 900], [800, 650], [550, 420],
      [1000, 300], [1500, 420], [1900, 300], [2350, 420], [2600, 700],
      [2300, 950], [2600, 1200], [2200, 1450], [1600, 1600], [1000, 1600],
      [650, 1550],
    ],
  }),
  makeTrack({
    id: 'dune-sweep',
    name: 'Dune Sweep',
    tagline: 'Long fast sweepers, dusk light',
    weather: 'dusk',
    grip: 1.02,
    width: 128,
    ground: '#c98f4e',
    groundAlt: '#bd8346',
    asphalt: '#4a4038',
    edge: '#fff3d6',
    accent: '#ff9d2e',
    control: [
      [500, 950], [900, 500], [1500, 350], [2150, 500], [2550, 850],
      [2350, 1300], [1700, 1550], [1000, 1500], [600, 1300],
    ],
  }),
  makeTrack({
    id: 'jungle-s',
    name: 'Jungle S',
    tagline: 'S-curves under the canopy',
    weather: 'rain',
    grip: 0.9,
    width: 112,
    ground: '#2c5c33',
    groundAlt: '#26522d',
    asphalt: '#2e2a26',
    edge: '#b8ff6e',
    accent: '#ff5d8f',
    control: [
      [450, 500], [900, 350], [1400, 550], [1850, 350], [2400, 500],
      [2550, 900], [2100, 1100], [2400, 1450], [1800, 1600], [1300, 1350],
      [900, 1600], [500, 1350], [700, 950],
    ],
  }),
];

export function trackById(id) {
  return TRACKS.find((t) => t.id === id) || TRACKS[0];
}
