// Designed looks. Each sets both palettes, fonts, corners, spacing and heading treatment.

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const toHex = parts => `#${parts.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
export const mix = (a, b, amount) => toHex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * amount));

export function contrast(a, b) {
  const luminance = hex => rgb(hex)
    .map(v => v / 255)
    .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The label colour for a filled accent button. */
export const onColor = background => (contrast('#080808', background) >= contrast('#ffffff', background) ? '#080808' : '#ffffff');

function guide(name, about, mode, dark, light, [displayFont, bodyFont], extras) {
  const [bg, text, accent] = dark;
  const [lightBg, lightText, accentLight] = light;
  return {
    id: name.toLowerCase().replace(/\W+/g, '-'),
    name,
    about,
    theme: {
      mode, bg, text, accent, lightBg, lightText, accentLight, accent2: mix(accent, text, 0.45), accent3: mix(accent, '#d4826a', 0.5),
      displayFont, bodyFont, corners: 'rounded', spacing: 'regular', headingCase: 'normal', headingWeight: '900', headingTracking: 'normal', headingSize: 'normal', ...extras,
    },
  };
}

export const STYLE_GUIDES = [
  guide('Gallery Gold', 'Your original: black and warm gold', 'dark',
    ['#080808', '#f2ede8', '#c9a96e'], ['#f8f5f0', '#080808', '#8a6a31'], ['Poppins', 'Inter']),
  guide('Editorial Paper', 'Magazine cream, red ink, square edges', 'light',
    ['#17130e', '#f6f1e7', '#e8795a'], ['#f6f1e7', '#17130e', '#9c2f17'], ['Fraunces', 'Source Serif 4'],
    { corners: 'square', spacing: 'airy', headingWeight: '600' }),
  guide('Swiss White', 'Pure white, signal red, tight grid', 'light',
    ['#0b0b0b', '#ffffff', '#ff5a4f'], ['#ffffff', '#0b0b0b', '#c8140c'], ['Archivo', 'Inter'],
    { corners: 'square', spacing: 'compact', headingTracking: 'tight' }),
  guide('Midnight Indigo', 'Deep blue with a soft violet glow', 'dark',
    ['#0b0e2a', '#eef0ff', '#9d9bff'], ['#eef0ff', '#14163a', '#4a46c9'], ['Space Grotesk', 'Inter'],
    { corners: 'soft', headingWeight: '700', headingTracking: 'tight' }),
  guide('Brutalist Yellow', 'Black, loud yellow, capitals', 'dark',
    ['#0a0a0a', '#ffffff', '#ffd60a'], ['#ffe55c', '#0a0a0a', '#0a0a0a'], ['Archivo Black', 'Work Sans'],
    { corners: 'square', spacing: 'compact', headingCase: 'upper', headingWeight: '400' }),
  guide('Terracotta Studio', 'Warm clay and sand, relaxed', 'light',
    ['#24160f', '#f7ece3', '#e9936a'], ['#f3e5d8', '#2b1a12', '#9a4120'], ['DM Serif Display', 'DM Sans'],
    { corners: 'soft', spacing: 'airy', headingWeight: '400' }),
  guide('Neon Night', 'Purple black with hot pink', 'dark',
    ['#14042a', '#fdf4ff', '#ff4fd8'], ['#fdf0fb', '#2a0a3a', '#a80f86'], ['Syne', 'Manrope'],
    { headingCase: 'upper', headingWeight: '800' }),
  guide('Forest Calm', 'Deep green and fresh lime', 'dark',
    ['#0f2a1f', '#eef5ec', '#c6e27a'], ['#eef5e6', '#10261c', '#4d6a0e'], ['Fraunces', 'Nunito'],
    { corners: 'soft', spacing: 'airy', headingWeight: '500' }),
  guide('Cobalt Poster', 'Electric blue wall with yellow type', 'dark',
    ['#1130c4', '#ffffff', '#ffd23f'], ['#f4f6ff', '#0b1a6e', '#1130c4'], ['Anton', 'Rubik'],
    { corners: 'square', headingCase: 'upper', headingWeight: '400', headingTracking: 'wide' }),
  guide('Soft Blush', 'Pale pink with deep berry', 'light',
    ['#2a1219', '#fdeef1', '#ff8fae'], ['#fbe9ee', '#3a1721', '#a82350'], ['Playfair Display', 'Lato'],
    { corners: 'soft', spacing: 'airy', headingWeight: '600' }),
  guide('Terminal', 'Developer green on near black, monospace', 'dark',
    ['#05100a', '#d7ffe3', '#3ddc84'], ['#effaf2', '#06210f', '#0b6b37'], ['JetBrains Mono', 'IBM Plex Sans'],
    { corners: 'square', spacing: 'compact', headingWeight: '700', headingTracking: 'tight' }),
  guide('Noir Serif', 'Quiet luxury: thin serif and champagne', 'dark',
    ['#0c0a09', '#f5ecdd', '#e0c08a'], ['#f4efe6', '#1b1611', '#80602a'], ['Cormorant Garamond', 'Karla'],
    { corners: 'square', spacing: 'airy', headingWeight: '400', headingTracking: 'wide' }),
  guide('Mega Condensed', 'Ultra bold: giant condensed type, acid lime', 'dark',
    ['#050505', '#ffffff', '#d7ff2f'], ['#f2f2ee', '#050505', '#4c6300'], ['Anton', 'Inter'],
    { corners: 'square', spacing: 'compact', headingCase: 'upper', headingWeight: '400', headingSize: 'huge' }),
  guide('Billboard Red', 'Ultra bold: poster red with towering capitals', 'dark',
    ['#a80f0f', '#ffffff', '#ffe03d'], ['#fff5ee', '#6d0606', '#a80f0f'], ['Bebas Neue', 'Barlow'],
    { corners: 'square', headingCase: 'upper', headingWeight: '400', headingSize: 'huge', headingTracking: 'wide' }),
  guide('Heavyweight', 'Ultra bold: huge black type, hot orange', 'dark',
    ['#0b0b0b', '#fff8f0', '#ff6a00'], ['#fff1e2', '#140b03', '#a83f00'], ['Archivo Black', 'Archivo'],
    { corners: 'square', headingCase: 'upper', headingWeight: '400', headingSize: 'big', headingTracking: 'tight' }),
  guide('Blockbuster', 'Ultra bold: wide heavy letters, electric violet', 'dark',
    ['#0c0618', '#ffffff', '#b98cff'], ['#f4eeff', '#170a30', '#5b21c9'], ['Unbounded', 'Manrope'],
    { headingWeight: '800', headingSize: 'big', headingTracking: 'tight' }),
  guide('Stadium', 'Ultra bold: athletic capitals on navy', 'dark',
    ['#07122b', '#ffffff', '#3ee6ff'], ['#eef6ff', '#07122b', '#00627a'], ['Oswald', 'Barlow'],
    { corners: 'square', headingCase: 'upper', headingWeight: '700', headingSize: 'huge' }),
  guide('Giant Mono Black', 'Ultra bold: stark black on white, oversized', 'light',
    ['#000000', '#ffffff', '#ffffff'], ['#ffffff', '#000000', '#000000'], ['Anton', 'Work Sans'],
    { corners: 'square', spacing: 'airy', headingCase: 'upper', headingWeight: '400', headingSize: 'huge' }),
];

export const GUIDE_FONTS = [...new Set(STYLE_GUIDES.flatMap(g => [g.theme.displayFont, g.theme.bodyFont]))];

/** The v1 endpoint skips weights a family does not have instead of failing the request. */
export const fontsUrl = (families, weights = '300,400,500,600,700,800,900') =>
  `https://fonts.googleapis.com/css?family=${families.map(f => `${f.replace(/ /g, '+')}:${weights}`).join('|')}&display=swap`;
