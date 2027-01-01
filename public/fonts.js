// The free fonts (Google Fonts and Fontshare) that Font Finder can suggest, with the weights each one has.
const W = (s) => s.split(' ').map(Number);
const ALL = W('100 200 300 400 500 600 700 800 900');
const group = (style, list) => list.map(([name, weights]) => ({ name, style, weights }));

export const FONTS = [
  ...group('sans', [
    ['Inter', ALL], ['Roboto', ALL], ['Open Sans', W('300 400 500 600 700 800')], ['Poppins', ALL],
    ['Montserrat', ALL], ['Lato', W('100 300 400 700 900')], ['Nunito', W('200 300 400 500 600 700 800 900')],
    ['Nunito Sans', W('200 300 400 500 600 700 800 900')], ['Raleway', ALL], ['Work Sans', ALL],
    ['DM Sans', ALL], ['Manrope', W('200 300 400 500 600 700 800')], ['Source Sans 3', W('200 300 400 500 600 700 800 900')],
    ['Noto Sans', ALL], ['PT Sans', W('400 700')], ['Ubuntu', W('300 400 500 700')], ['Rubik', W('300 400 500 600 700 800 900')],
    ['Karla', W('200 300 400 500 600 700 800')], ['Mulish', W('200 300 400 500 600 700 800 900')], ['Figtree', W('300 400 500 600 700 800 900')],
    ['Plus Jakarta Sans', W('200 300 400 500 600 700 800')], ['Outfit', ALL], ['Urbanist', ALL], ['Lexend', ALL],
    ['Quicksand', W('300 400 500 600 700')], ['Barlow', ALL], ['Josefin Sans', W('100 200 300 400 500 600 700')],
    ['Kanit', ALL], ['Fira Sans', ALL], ['IBM Plex Sans', W('100 200 300 400 500 600 700')], ['Space Grotesk', W('300 400 500 600 700')],
    ['Sora', W('100 200 300 400 500 600 700 800')], ['Archivo', ALL], ['Public Sans', ALL], ['Heebo', ALL],
    ['Libre Franklin', ALL], ['Jost', ALL], ['Cabin', W('400 500 600 700')], ['Hind', W('300 400 500 600 700')],
    ['Arimo', W('400 500 600 700')], ['Geist', ALL], ['Onest', ALL], ['Albert Sans', ALL], ['Red Hat Display', W('300 400 500 600 700 800 900')],
    ['Tenor Sans', W('400')], ['Belleza', W('400')], ['Syne', W('400 500 600 700 800')], ['Schibsted Grotesk', W('400 500 600 700 800 900')],
  ]),
  ...group('serif', [
    ['Playfair Display', W('400 500 600 700 800 900')], ['Merriweather', W('300 400 700 900')], ['Lora', W('400 500 600 700')],
    ['PT Serif', W('400 700')], ['Noto Serif', ALL], ['Source Serif 4', W('200 300 400 500 600 700 800 900')],
    ['Libre Baskerville', W('400 700')], ['EB Garamond', W('400 500 600 700 800')], ['Cormorant Garamond', W('300 400 500 600 700')],
    ['Crimson Text', W('400 600 700')], ['Bitter', ALL], ['Arvo', W('400 700')], ['Roboto Slab', ALL], ['Zilla Slab', W('300 400 500 600 700')],
    ['DM Serif Display', W('400')], ['Fraunces', ALL], ['Bodoni Moda', W('400 500 600 700 800 900')], ['Spectral', W('200 300 400 500 600 700 800')],
    ['Domine', W('400 500 600 700')], ['Cinzel', W('400 500 600 700 800 900')], ['Prata', W('400')], ['Tinos', W('400 700')],
    ['Instrument Serif', W('400')], ['IBM Plex Serif', W('100 200 300 400 500 600 700')],
    ['Cormorant', W('300 400 500 600 700')], ['Cormorant Infant', W('300 400 500 600 700')], ['Cormorant SC', W('300 400 500 600 700')],
    ['Marcellus', W('400')], ['Marcellus SC', W('400')], ['Cardo', W('400 700')], ['Old Standard TT', W('400 700')], ['Gelasio', W('400 500 600 700')],
    ['Newsreader', W('200 300 400 500 600 700 800')], ['Young Serif', W('400')], ['Libre Caslon Text', W('400 700')], ['Libre Caslon Display', W('400')],
    ['Lustria', W('400')], ['Italiana', W('400')], ['Unna', W('400 700')], ['Forum', W('400')], ['Rosarivo', W('400')], ['Sorts Mill Goudy', W('400')],
    ['Vollkorn', W('400 500 600 700 800 900')], ['Alegreya', W('400 500 600 700 800 900')], ['Castoro', W('400')], ['Noto Serif Display', ALL],
    ['Josefin Slab', W('100 200 300 400 500 600 700')],
  ]),
  ...group('script', [
    ['Dancing Script', W('400 500 600 700')], ['Pacifico', W('400')], ['Great Vibes', W('400')], ['Lobster', W('400')],
    ['Satisfy', W('400')], ['Caveat', W('400 500 600 700')], ['Sacramento', W('400')], ['Allura', W('400')], ['Parisienne', W('400')],
    ['Kaushan Script', W('400')], ['Courgette', W('400')], ['Indie Flower', W('400')], ['Shadows Into Light', W('400')],
    ['Permanent Marker', W('400')], ['Kalam', W('300 400 700')], ['Patrick Hand', W('400')], ['Yellowtail', W('400')], ['Cookie', W('400')], ['Alex Brush', W('400')], ['Tangerine', W('400 700')],
  ]),
  ...group('display', [
    ['Bebas Neue', W('400')], ['Oswald', W('200 300 400 500 600 700')], ['Anton', W('400')], ['Abril Fatface', W('400')],
    ['Righteous', W('400')], ['Fredoka', W('300 400 500 600 700')], ['Comfortaa', W('300 400 500 600 700')], ['Alfa Slab One', W('400')],
    ['Bangers', W('400')], ['Lilita One', W('400')], ['Passion One', W('400 700 900')], ['Archivo Black', W('400')],
    ['League Spartan', ALL], ['Teko', W('300 400 500 600 700')], ['Russo One', W('400')], ['Orbitron', W('400 500 600 700 800 900')],
    ['Press Start 2P', W('400')], ['Poiret One', W('400')], ['Monoton', W('400')], ['Luckiest Guy', W('400')], ['Titan One', W('400')],
  ]),
  ...group('monospace', [
    ['Roboto Mono', W('100 200 300 400 500 600 700')], ['Source Code Pro', W('200 300 400 500 600 700 800 900')],
    ['JetBrains Mono', W('100 200 300 400 500 600 700 800')], ['Space Mono', W('400 700')], ['Courier Prime', W('400 700')],
    ['Fira Code', W('300 400 500 600 700')], ['IBM Plex Mono', W('100 200 300 400 500 600 700')],
  ]),
];

// Fonts that exist only on Fontshare (ITF Free Font License). They are loaded from Fontshare's own servers.
const FONTSHARE = [
  ['Aktura', 'aktura', 'display', W('400')],
  ['Alpino', 'alpino', 'sans', W('100 300 400 500 700 900')],
  ['Amulya', 'amulya', 'sans', W('300 400 500 700')],
  ['Array', 'array', 'display', W('400 600 700')],
  ['Author', 'author', 'sans', W('200 300 400 500 600 700')],
  ['Bespoke Sans', 'bespoke-sans', 'sans', W('300 400 500 700 800')],
  ['Bespoke Serif', 'bespoke-serif', 'serif', W('300 400 500 700 800')],
  ['Bespoke Slab', 'bespoke-slab', 'serif', W('300 400 500 700 800')],
  ['Bespoke Stencil', 'bespoke-stencil', 'sans', W('300 400 500 700 800')],
  ['Bevellier', 'bevellier', 'display', W('100 200 300 400 500 600 700 900')],
  ['Bonny', 'bonny', 'serif', W('100 300 400 500 700')],
  ['Boska', 'boska', 'serif', W('200 300 400 500 700 900')],
  ['Boxing', 'boxing', 'display', W('400')],
  ['Britney', 'britney', 'script', W('300 400 700')],
  ['Cabinet Grotesk', 'cabinet-grotesk', 'sans', W('100 200 300 400 500 700 800 900')],
  ['Chillax', 'chillax', 'sans', W('200 300 400 500 600 700')],
  ['Chubbo', 'chubbo', 'display', W('200 300 400 500 700')],
  ['Clash Display', 'clash-display', 'sans', W('200 300 400 500 600 700')],
  ['Clash Grotesk', 'clash-grotesk', 'sans', W('200 300 400 500 600 700')],
  ['Comico', 'comico', 'script', W('400')],
  ['Erode', 'erode', 'serif', W('300 400 500 600 700')],
  ['Excon', 'excon', 'sans', W('100 300 400 500 700 900')],
  ['Expose', 'expose', 'sans', W('400 500 700 900')],
  ['Gambarino', 'gambarino', 'serif', W('400')],
  ['Gambetta', 'gambetta', 'serif', W('300 400 500 600 700')],
  ['General Sans', 'general-sans', 'sans', W('200 300 400 500 600 700')],
  ['Hoover', 'hoover', 'serif', W('100 300 400 500 700')],
  ['Kihim', 'kihim', 'display', W('400')],
  ['Kohinoor Zerone', 'kohinoor-zerone', 'display', W('100 200')],
  ['Kola', 'kola', 'display', W('400')],
  ['Melodrama', 'melodrama', 'sans', W('300 400 500 600 700')],
  ['Neco', 'neco', 'serif', W('400 500 700 900')],
  ['New Title', 'new-title', 'sans', W('200 300 400 500 700')],
  ['Nippo', 'nippo', 'display', W('200 300 400 500 700')],
  ['Pally', 'pally', 'sans', W('400 500 700')],
  ['Panchang', 'panchang', 'sans', W('200 300 400 500 600 700 800')],
  ['Paquito', 'paquito', 'serif', W('400 500 700')],
  ['Pilcrow Rounded', 'pilcrow-rounded', 'sans', W('400 500 600 700 900')],
  ['Plein', 'plein', 'sans', W('300 400 500 700 900')],
  ['Pramukh Rounded', 'pramukh-rounded', 'sans', W('200 300 400 600 700 800 900')],
  ['Quilon', 'quilon', 'sans', W('400 500 600 700')],
  ['RX100', 'rx-100', 'sans', W('400')],
  ['Ranade', 'ranade', 'sans', W('100 300 400 500 700')],
  ['Recia', 'recia', 'serif', W('300 400 500 600 700')],
  ['Rosaline', 'rosaline', 'script', W('400')],
  ['Rowan', 'rowan', 'serif', W('300 400 500 600 700')],
  ['Satoshi', 'satoshi', 'sans', W('300 400 500 700 900')],
  ['Segment', 'segment', 'display', W('400')],
  ['Sentient', 'sentient', 'serif', W('200 300 400 500 700')],
  ['Sharpie', 'sharpie', 'display', W('300 400 700 800 900')],
  ['Stardom', 'stardom', 'display', W('400')],
  ['Striper', 'striper', 'display', W('400')],
  ['Styro', 'styro', 'display', W('200 300 400 500 600 700 800 900')],
  ['Supreme', 'supreme', 'sans', W('100 200 300 400 500 700 800')],
  ['Switzer', 'switzer', 'sans', W('100 200 300 400 500 600 700 800 900')],
  ['Synonym', 'synonym', 'sans', W('200 300 400 500 600 700')],
  ['Tabular', 'tabular', 'sans', W('300 400 500 600 700')],
  ['Tanker', 'tanker', 'sans', W('400')],
  ['Technor', 'technor', 'sans', W('200 300 400 500 600 700 900')],
  ['Telma', 'telma', 'script', W('300 400 500 700 900')],
  ['Trench Slab', 'trench-slab', 'serif', W('300 400 500 600 700')],
  ['Zina', 'zina', 'display', W('400')],
  ['Zodiak', 'zodiak', 'serif', W('100 300 400 700 800 900')],
].map(([name, slug, style, weights]) => ({ name, style, weights, slug }));
FONTS.push(...FONTSHARE);

export const FONT_BY_NAME = new Map(FONTS.map((f) => [f.name, f]));
export const ALWAYS_FOR_SANS = ['Inter', 'Roboto', 'Open Sans', 'Poppins', 'Montserrat'];
export const nearestWeight = (font, w) =>
  font.weights.reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a));
// Fontshare fonts have a "slug". All others are Google Fonts.
export const source = (font) => (font.slug ? 'Fontshare' : 'Google Fonts');
export const downloadLink = (font) => (font.slug
  ? `https://www.fontshare.com/fonts/${font.slug}`
  : `https://fonts.google.com/specimen/${font.name.replaceAll(' ', '+')}`);
export const cssLink = (font, weight) => (font.slug
  ? `https://api.fontshare.com/v2/css?f[]=${font.slug}@${weight}&display=swap`
  : `https://fonts.googleapis.com/css2?family=${font.name.replaceAll(' ', '+')}:wght@${weight}&display=swap`);
