export type ThemeId = 'meadow' | 'seaside' | 'blossom' | 'harvest' | 'nightfall' | 'deep-lagoon' | 'campfire' | 'starfall';

export interface Theme {
  id: ThemeId;
  name: string;
  blurb: string;
  dark: boolean;
  vars: Record<string, string>;
}

const base = (v: {
  bg: string; dot: string; card: string; shadow: string; ink: string; muted: string;
  primary: string; primaryDeep: string; onPrimary: string; sky: string; sun: string; coral: string;
  soft: string; line: string; warnBg: string; warnInk: string; okBg: string; okInk: string;
}) => ({
  '--bg': v.bg, '--bg-dot': v.dot, '--card': v.card, '--shadow': v.shadow, '--ink': v.ink,
  '--muted': v.muted, '--primary': v.primary, '--primary-deep': v.primaryDeep,
  '--on-primary': v.onPrimary, '--sky': v.sky, '--sun': v.sun, '--coral': v.coral,
  '--soft': v.soft, '--line': v.line, '--warn-bg': v.warnBg, '--warn-ink': v.warnInk,
  '--ok-bg': v.okBg, '--ok-ink': v.okInk,
});

export const THEMES: Theme[] = [
  {
    id: 'meadow', name: 'Meadow', blurb: 'Cream paper, leafy green.', dark: false,
    vars: base({ bg: '#FBF6E9', dot: '#EFE6CF', card: '#FFFDF7', shadow: '#E4DCC6', ink: '#3D3A33', muted: '#6B655A',
      primary: '#5BA35A', primaryDeep: '#3F7F3F', onPrimary: '#FFFDF7', sky: '#4FB3BF', sun: '#F6C945', coral: '#EE7D6B',
      soft: '#F3ECDA', line: '#E4DCC6', warnBg: '#FCE3DE', warnInk: '#7A2F21', okBg: '#DFF0DF', okInk: '#2E5E2E' }),
  },
  {
    id: 'seaside', name: 'Seaside', blurb: 'Sand and lagoon.', dark: false,
    vars: base({ bg: '#EAF4F1', dot: '#D6E9E4', card: '#FFFFFF', shadow: '#C7DFD9', ink: '#1F3E43', muted: '#4F6B68',
      primary: '#2C8C99', primaryDeep: '#1F6670', onPrimary: '#FFFFFF', sky: '#5FB7D4', sun: '#F2C46D', coral: '#F08C6E',
      soft: '#DDEDE9', line: '#C7DFD9', warnBg: '#FDE4DA', warnInk: '#7D3420', okBg: '#D7EFEA', okInk: '#1F5A52' }),
  },
  {
    id: 'blossom', name: 'Blossom', blurb: 'Spring pinks and garden green.', dark: false,
    vars: base({ bg: '#F8E9EC', dot: '#F0D6DC', card: '#FFFAFB', shadow: '#EBCBD2', ink: '#4A2638', muted: '#7A5566',
      primary: '#C2577E', primaryDeep: '#993F61', onPrimary: '#FFFAFB', sky: '#7FB2C9', sun: '#F2C46D', coral: '#E8866F',
      soft: '#F3DFE4', line: '#EBCBD2', warnBg: '#FCE0DA', warnInk: '#7A2F21', okBg: '#E1EEDB', okInk: '#355A2C' }),
  },
  {
    id: 'harvest', name: 'Harvest', blurb: 'Pumpkin and maple.', dark: false,
    vars: base({ bg: '#F6EBDD', dot: '#EADBC6', card: '#FFFBF5', shadow: '#E6D2B8', ink: '#43291A', muted: '#6E5440',
      primary: '#C8642B', primaryDeep: '#9A4A1D', onPrimary: '#FFFBF5', sky: '#5E9AA8', sun: '#E3A73B', coral: '#C9563F',
      soft: '#F0E2CF', line: '#E6D2B8', warnBg: '#F8DCD2', warnInk: '#7A2F21', okBg: '#E5EBCF', okInk: '#4A5A1E' }),
  },
  {
    id: 'nightfall', name: 'Nightfall', blurb: 'Dark mode, firework gold.', dark: true,
    vars: base({ bg: '#1E2440', dot: '#262D4E', card: '#2B3350', shadow: '#141A30', ink: '#FBF6E9', muted: '#C3C8DE',
      primary: '#F6C945', primaryDeep: '#C99E22', onPrimary: '#2B3350', sky: '#8E9BE8', sun: '#F6C945', coral: '#E889B5',
      soft: '#343D60', line: '#3B4570', warnBg: '#4A2E45', warnInk: '#FFD0D8', okBg: '#2D4A45', okInk: '#C8F0DA' }),
  },
  {
    id: 'deep-lagoon', name: 'Deep Lagoon', blurb: 'Midnight water, glowing teal.', dark: true,
    vars: base({ bg: '#0F2A2E', dot: '#16363B', card: '#173D42', shadow: '#081B1E', ink: '#E8F6F3', muted: '#A9CCC7',
      primary: '#45C4B0', primaryDeep: '#2A8F80', onPrimary: '#0F2A2E', sky: '#6FC3E0', sun: '#F2C46D', coral: '#F08C6E',
      soft: '#1F4A50', line: '#2A5A60', warnBg: '#4A2E2A', warnInk: '#FFD3C7', okBg: '#1F4A40', okInk: '#BDF0DE' }),
  },
  {
    id: 'campfire', name: 'Campfire', blurb: 'Cozy embers and cocoa.', dark: true,
    vars: base({ bg: '#231A15', dot: '#2E221B', card: '#33261E', shadow: '#150F0B', ink: '#F7EBDD', muted: '#CDB8A3',
      primary: '#F08A3C', primaryDeep: '#B8601F', onPrimary: '#231A15', sky: '#7FB2C9', sun: '#F2C46D', coral: '#E8735F',
      soft: '#433226', line: '#54402F', warnBg: '#4D2721', warnInk: '#FFD0C4', okBg: '#36402A', okInk: '#DCEBB8' }),
  },
  {
    id: 'starfall', name: 'Starfall', blurb: 'Deep purple sky, pink sparkle.', dark: true,
    vars: base({ bg: '#1D1530', dot: '#261C3D', card: '#2A2045', shadow: '#110C1E', ink: '#F4EEFF', muted: '#C4B8E2',
      primary: '#C49BFF', primaryDeep: '#8E63D6', onPrimary: '#1D1530', sky: '#7FD3F0', sun: '#FFD36E', coral: '#FF8FB8',
      soft: '#382B5A', line: '#46386B', warnBg: '#4A2440', warnInk: '#FFD0E6', okBg: '#25404A', okInk: '#C3EFF5' }),
  },
];

export const themeById = (id: ThemeId) => THEMES.find((t) => t.id === id) ?? THEMES[0];

export function applyTheme(id: ThemeId) {
  const t = themeById(id);
  const root = document.documentElement;
  Object.entries(t.vars).forEach(([k, v]) => root.style.setProperty(k, v));
  root.dataset.theme = t.id;
  root.style.colorScheme = t.dark ? 'dark' : 'light';
}
