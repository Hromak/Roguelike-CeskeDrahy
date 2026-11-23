import type { Text } from '../core/types';

/** LED ticker announcements: absurd, affectionate ČD excuses. */
export const ANNOUNCEMENTS: Text[] = [
  {
    cs: 'Vážení cestující, vlak má zpoždění z důvodu čekání na zpožděný protivlak.',
    en: 'Dear passengers, the train is delayed because it is waiting for a delayed oncoming train.',
  },
  {
    cs: 'Z důvodu mimořádné události na trati prosíme o strpení. Událost bude vyhlášena později.',
    en: 'Due to an extraordinary event on the line please be patient. The event will be announced later.',
  },
  {
    cs: 'Upozorňujeme, že jídelní vůz je dnes bez jídla. Zbývá pouze optimismus.',
    en: 'Please note the dining car is out of food today. Only optimism remains.',
  },
  {
    cs: 'Vlak řazený v obráceném pořadí vozů. Vozy se přeřadily samy, omlouváme se.',
    en: 'Train formed in reversed car order. The cars rearranged themselves, we apologise.',
  },
  {
    cs: 'Vážení cestující, na vině je list na trati. Je to velmi nebezpečný list.',
    en: 'Dear passengers, a leaf on the track is to blame. It is a very dangerous leaf.',
  },
  {
    cs: 'Klimatizace je v provozu. Ve vozech, kde není, je v provozu naděje.',
    en: 'Air conditioning is in operation. In cars where it is not, hope is in operation.',
  },
  {
    cs: 'Přípoj na Brno vyčká našeho příjezdu. Přípoj o tom zatím neví.',
    en: 'The connection to Brno will wait for our arrival. The connection does not know yet.',
  },
  {
    cs: 'Prosíme cestující, aby neotevírali okna. Ta se neotevírají. Nikdy.',
    en: 'Passengers are asked not to open the windows. They do not open. Ever.',
  },
  {
    cs: 'Dnes vás veze lokomotiva s osobností. Prosíme, nerozčilujte ji.',
    en: 'Today you are pulled by a locomotive with a personality. Please do not upset it.',
  },
  {
    cs: 'Tvarůžky patří do batohu, ne na topení. Děkujeme za pochopení.',
    en: 'Tvarůžky belong in a backpack, not on the heater. Thank you for understanding.',
  },
  {
    cs: 'Wi-Fi ve vlaku funguje. Jen se k ní zatím nikdo nepřipojil.',
    en: 'Wi-Fi on the train works. Nobody has simply connected to it yet.',
  },
  {
    cs: 'Z technických důvodů je technický důvod dočasně nedostupný.',
    en: 'For technical reasons the technical reason is temporarily unavailable.',
  },
];

export function stationAnnouncement(name: string, delayMin: number): Text {
  return {
    cs: `Stanice ${name}. Vlak má zpoždění ${delayMin} min. Děkujeme, že cestujete s ČD.`,
    en: `Station ${name}. The train is ${delayMin} min late. Thank you for travelling with ČD.`,
  };
}
