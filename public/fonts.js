// The free Google Fonts that Font Finder can suggest, with the weights each one has.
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

export const FONT_BY_NAME = new Map(FONTS.map((f) => [f.name, f]));
export const ALWAYS_FOR_SANS = ['Inter', 'Roboto', 'Open Sans', 'Poppins', 'Montserrat'];
export const nearestWeight = (font, w) =>
  font.weights.reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a));
export const googleLink = (name) => 'https://fonts.google.com/specimen/' + name.replaceAll(' ', '+');
