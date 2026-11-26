export type ThemeId = 'meadow' | 'seaside' | 'blossom' | 'harvest' | 'nightfall';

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
];

export const themeById = (id: ThemeId) => THEMES.find((t) => t.id === id) ?? THEMES[0];

export function applyTheme(id: ThemeId) {
  const t = themeById(id);
  const root = document.documentElement;
  Object.entries(t.vars).forEach(([k, v]) => root.style.setProperty(k, v));
  root.dataset.theme = t.id;
  root.style.colorScheme = t.dark ? 'dark' : 'light';
}
