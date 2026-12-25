export interface ColorQuote {
  id: string;
  quote: string;
  author: string;
  role: string;
  category: 'Fashion' | 'Art & Culture';
  swatchHex: string;
  swatchName: string;
}

export const COLOR_QUOTES: ColorQuote[] = [
  {
    id: 'chanel',
    quote: 'The best colour in the whole world is the one that looks good on you.',
    author: 'Coco Chanel',
    role: 'Couturier',
    category: 'Fashion',
    swatchHex: '#6B2737',
    swatchName: 'Burgundy',
  },
  {
    id: 'ysl-mauve',
    quote: 'Mauve is just pink trying to be purple.',
    author: 'Yves Saint Laurent',
    role: 'Fashion Designer',
    category: 'Fashion',
    swatchHex: '#C2878C',
    swatchName: 'Dusty Rose',
  },
  {
    id: 'monet',
    quote: 'Color is my daylong obsession, joy, and torment.',
    author: 'Claude Monet',
    role: 'Impressionist Painter',
    category: 'Art & Culture',
    swatchHex: '#355070',
    swatchName: 'Cobalt Slate',
  },
  {
    id: 'dior',
    quote: 'Black and white might be sufficient. But why deprive yourself of colour?',
    author: 'Christian Dior',
    role: 'Couturier',
    category: 'Fashion',
    swatchHex: '#C9963B',
    swatchName: 'Yellow Ochre',
  },
  {
    id: 'klee',
    quote: 'Color is the place where our brain and the universe meet.',
    author: 'Paul Klee',
    role: 'Painter & Bauhaus Theorist',
    category: 'Art & Culture',
    swatchHex: '#1B2A4A',
    swatchName: 'Deep Navy',
  },
  {
    id: 'apfel',
    quote: "I'm a color person, I've never been known to play it safe.",
    author: 'Iris Apfel',
    role: 'Style Icon & Textile Curator',
    category: 'Fashion',
    swatchHex: '#AE5224',
    swatchName: 'Burnt Sienna',
  },
  {
    id: 'kandinsky',
    quote: 'Color is a power which directly influences the soul.',
    author: 'Wassily Kandinsky',
    role: 'Abstract Painter',
    category: 'Art & Culture',
    swatchHex: '#4A5D3F',
    swatchName: 'Olive Green',
  },
  {
    id: 'wilde',
    quote:
      'Mere color, unspoiled by meaning, and unallied with definite form, can speak to the soul in a thousand different ways.',
    author: 'Oscar Wilde',
    role: 'Poet & Playwright',
    category: 'Art & Culture',
    swatchHex: '#521822',
    swatchName: 'Maroon',
  },
];
