// 50 style guides: a dark base, three accents and a font pairing. Light-mode and text colours are derived.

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

/** Moves a colour toward `target` in small steps until it passes. */
function adjust(color, target, passes) {
  for (let step = 0; step <= 20; step += 1) {
    const next = mix(color, target, step / 20);
    if (passes(next)) return next;
  }
  return target;
}

// group | name | dark base | accent | accent 2 | accent 3 | heading font | body font
const ROWS = `
Luxury|Champagne Noir|#0b0a08|#d4b483|#8fa89b|#c98b73|Playfair Display|Inter
Luxury|Emerald Reserve|#06100c|#7fd1a4|#d4b483|#d9907a|Cormorant Garamond|Lato
Luxury|Royal Plum|#100a14|#d0a4e8|#e8c27a|#86b8d6|Playfair Display|Source Sans 3
Luxury|Sapphire Club|#080c16|#8fb4ff|#e3c184|#d98fa8|Libre Baskerville|Inter
Luxury|Oxblood Library|#120809|#e8a090|#c9b072|#8fb3a0|Cormorant Garamond|Karla
Luxury|Platinum|#0c0d0f|#d9dde4|#9fb4c7|#c7a99f|Bodoni Moda|Manrope
Luxury|Bronze Age|#100c08|#e0a46a|#a8b583|#c97f6b|Cinzel|Lato
Editorial|Broadsheet|#0d0d0c|#f0e6d2|#c4a484|#d9806c|Playfair Display|Source Serif 4
Editorial|Red Column|#0e0b0b|#ff7a6b|#e8d3b0|#8aa9c2|DM Serif Display|DM Sans
Editorial|Ink and Paper|#0a0c10|#e8ecf4|#8fb0e8|#e0b070|Libre Baskerville|Source Sans 3
Editorial|Gazette Olive|#0d0f09|#cfd685|#e0a878|#8fc0b4|Fraunces|Work Sans
Editorial|Vogue Mono|#0a0a0a|#ffffff|#bdbdbd|#8c8c8c|Bodoni Moda|Jost
Editorial|Terracotta Journal|#120d0a|#e89a72|#c7c08a|#8fb5b0|Fraunces|Karla
Editorial|Quiet Serif|#101010|#cdbfae|#a9b7a6|#bfa0a0|DM Serif Display|Inter
Tech|Electric Indigo|#090a14|#9d9bff|#5eead4|#f9a8d4|Space Grotesk|Inter
Tech|Terminal Green|#050a07|#4ade80|#a3e635|#38bdf8|JetBrains Mono|IBM Plex Sans
Tech|Cyber Cyan|#041014|#22d3ee|#a78bfa|#f472b6|Sora|Inter
Tech|Neon Magenta|#12040f|#ff6ad5|#8affef|#ffd166|Syne|Manrope
Tech|Volt|#0a0b05|#d9ff43|#7dd3fc|#fda4af|Space Grotesk|DM Sans
Tech|Deep Ocean|#051019|#54b9ff|#5eead4|#fbbf24|Outfit|IBM Plex Sans
Tech|Graphite Orange|#0e0f11|#ff8a3d|#7cc4ff|#c4b5fd|Archivo|Inter
Bold|Brutalist Yellow|#0a0a0a|#ffd60a|#ff5d8f|#4cc9f0|Archivo Black|Work Sans
Bold|Signal Red|#0f0707|#ff5a4d|#ffd166|#e8e8e8|Bebas Neue|Barlow
Bold|Poster Pink|#14060c|#ff7eb6|#ffe066|#74c0fc|Anton|Rubik
Bold|Cobalt Punch|#060a1f|#7c9cff|#ffcf5c|#ff8fab|Unbounded|Manrope
Bold|Tangerine Dream|#140b03|#ffa62b|#ff6b6b|#4ecdc4|Syne|Outfit
Bold|Acid Lime|#080c04|#b8f229|#f229b8|#29d3f2|Anton|Space Grotesk
Bold|Studio Violet|#0d0818|#b794ff|#ff9ecb|#7ee8c7|Unbounded|DM Sans
Nature|Forest Floor|#0a100b|#a3c585|#d9a566|#8ab6b0|Fraunces|Nunito
Nature|Desert Sand|#13100b|#e3c08d|#d98c5f|#9cb59a|Josefin Sans|Lato
Nature|Arctic|#0a1015|#a5d8ff|#c3fae8|#eebefa|Jost|Inter
Nature|Moss and Stone|#0e100d|#b5bd89|#a7a29a|#c99277|Cormorant Garamond|Work Sans
Nature|Coral Reef|#071012|#ff9478|#4fd1c5|#f6d365|Quicksand|Nunito
Nature|Lavender Field|#0f0d16|#c3b1ff|#a8d5a2|#f2b5d4|Marcellus|Karla
Nature|Autumn|#130b07|#f0904c|#c9a227|#b5655a|Libre Baskerville|Nunito
Soft|Blush|#140e10|#f4b6c2|#c9c3e6|#b8d8c8|Quicksand|Nunito
Soft|Sage Calm|#0e110f|#b7d3bd|#d8c7a8|#c5b4d6|Marcellus|Lato
Soft|Powder Blue|#0d1117|#bcd4f6|#f2cfc4|#cfe6c9|Outfit|Inter
Soft|Peach Sorbet|#140f0c|#ffc4a3|#f7a8b8|#b5ead7|Josefin Sans|Rubik
Soft|Mint Cream|#0a1210|#a7f3d0|#fde68a|#bae6fd|Manrope|Inter
Soft|Lilac Haze|#110e15|#dcc6f5|#f5c6dc|#c6e2f5|Jost|DM Sans
Soft|Warm Linen|#12100e|#e6d5c0|#bfae9c|#c9a08c|Fraunces|Source Sans 3
Retro|Sunset 84|#150a17|#ff9e64|#ff6ac1|#6ae4ff|Righteous|Rubik
Retro|Arcade|#0b0718|#ffe14d|#ff4d9d|#4dffd2|Press Start 2P|Space Grotesk
Retro|Diner|#0c1213|#ff7b72|#7fd8d0|#f6e7b0|Righteous|Work Sans
Retro|Vinyl Mustard|#120f06|#e5b83b|#d96941|#7aa095|Abril Fatface|Karla
Retro|Art Deco|#08110f|#d8bc72|#74b3a6|#c9826b|Cinzel|Josefin Sans
Classic|Gallery White Gold|#080808|#c9a96e|#6e9e8f|#d4826a|Poppins|Inter
Classic|Navy and Brass|#0a0f1a|#cfae70|#8aa2c8|#c58a78|Merriweather|Source Sans 3
Classic|Swiss Mono|#0b0b0b|#ff5c45|#e6e6e6|#9a9a9a|Archivo|Inter
`;

export const STYLE_GUIDES = ROWS.trim().split('\n').map(row => {
  const [group, name, bg, accent, accent2, accent3, displayFont, bodyFont] = row.split('|');
  const text = mix('#ffffff', accent, 0.08);
  const lightBg = mix('#ffffff', accent, 0.06);
  // Light-mode buttons keep near-black labels, so the accent must contrast with both sides.
  const accentLight = adjust(accent, '#000000', c => contrast(c, lightBg) >= 3.8);
  return {
    id: name.toLowerCase().replace(/\W+/g, '-'),
    group,
    name,
    theme: { bg, text, lightBg, lightText: mix('#0a0a0a', bg, 0.3), accent, accentLight, accent2, accent3, displayFont, bodyFont },
  };
});

export const GUIDE_FONTS = [...new Set(STYLE_GUIDES.flatMap(g => [g.theme.displayFont, g.theme.bodyFont]))];

/** The v1 endpoint skips weights a family does not have instead of failing the request. */
export const fontsUrl = (families, weights = '300,400,500,600,700,800,900') =>
  `https://fonts.googleapis.com/css?family=${families.map(f => `${f.replace(/ /g, '+')}:${weights}`).join('|')}&display=swap`;
