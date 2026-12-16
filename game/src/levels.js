// Double Take Harbor · 双生港湾 — palettes and level definitions.
//
// Each level repaints the same harbor at a different hour and hides a set of
// differences (variant ids understood by scene.js). Par time is the gentle target
// the timer turns coral past; hints are per level.

export const LEVELS = [
  {
    id: 'morning',
    nameCn: '晨光码头',
    nameEn: 'Morning Dock',
    parSeconds: 90,
    hints: 3,
    differences: ['sun', 'stripes', 'sailstripe', 'crate', 'fish'],
    palette: {
      skyTop: '#7ec8f7', skyBottom: '#e3f6ff', sun: '#ffd93b', cloud: '#ffffff',
      gull: '#37505e', hills: '#8fc1a0',
      houseA: '#fff3d6', houseB: '#ffe3ec', roofA: '#ff6b6b', roofB: '#14b8a6',
      glass: '#a8d8ea', door: '#8a5a3b', windowsLit: false,
      lighthouseBand: '#e63946', rock: '#8d99ae', crane: '#f4a261',
      dock: '#c49a6c', waterTop: '#3aa7c9', waterBottom: '#1d7fa8',
      moon: false, stars: false, beam: false,
    },
  },
  {
    id: 'market',
    nameCn: '午后集市',
    nameEn: 'Afternoon Market',
    parSeconds: 120,
    hints: 3,
    differences: ['awning', 'sign', 'bunting', 'hookcrate', 'window', 'flag', 'cloud'],
    palette: {
      skyTop: '#4fb3ff', skyBottom: '#d8f3ff', sun: '#ffcf3f', cloud: '#ffffff',
      gull: '#2c4a5e', hills: '#6fb98a',
      houseA: '#ffefc2', houseB: '#ffd6e0', roofA: '#e63946', roofB: '#0f766e',
      glass: '#8fd0ee', door: '#7a4a2b', windowsLit: false,
      lighthouseBand: '#e63946', rock: '#7d8aa0', crane: '#fb8500',
      dock: '#b8895a', waterTop: '#2196c9', waterBottom: '#146c94',
      moon: false, stars: false, beam: false,
    },
  },
  {
    id: 'dusk',
    nameCn: '黄昏灯塔',
    nameEn: 'Dusk Lighthouse',
    parSeconds: 150,
    hints: 3,
    differences: ['beam', 'moon', 'shooting', 'lamp', 'docklamp', 'sailstar', 'barrel', 'awning2', 'sign'],
    palette: {
      skyTop: '#2b3a67', skyBottom: '#f2a65a', sun: '#ffd93b', cloud: '#5a6b9c',
      gull: '#dbe7ff', hills: '#33415c',
      houseA: '#cdb8a6', houseB: '#b8a6c9', roofA: '#9d4edd', roofB: '#37505e',
      glass: '#ffd166', door: '#5b3a2b', windowsLit: true,
      lighthouseBand: '#c1121f', rock: '#4a5568', crane: '#9c6644',
      dock: '#8a6a4a', waterTop: '#274b73', waterBottom: '#16283f',
      moon: true, stars: true, beam: true,
    },
  },
];
