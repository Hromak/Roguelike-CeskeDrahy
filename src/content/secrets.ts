import type { DialogueNode } from '../core/dialogue';
import type { SecretEvent } from '../core/secretEvents';
import { emp, node, off, sar } from './dsl';

/** Secret events: hidden toilet/compartment encounters and random rolls. Mature ones are tagged. */
export const SECRETS: SecretEvent[] = [
  { id: 'toilet_tryst', kind: 'toilet', mature: true, node: 'sec_toilet_tryst' },
  { id: 'toilet_smoker', kind: 'toilet', mature: false, node: 'sec_toilet_smoker' },
  { id: 'toilet_rehearsal', kind: 'toilet', mature: false, node: 'sec_toilet_rehearsal' },
  { id: 'toilet_stowaway', kind: 'toilet', mature: false, node: 'sec_toilet_stowaway' },
  { id: 'comp_smuggle', kind: 'compartment', mature: false, node: 'sec_comp_smuggle' },
  { id: 'comp_wait', kind: 'compartment', mature: false, node: 'sec_comp_wait' },
  { id: 'comp_couple', kind: 'compartment', mature: true, node: 'sec_comp_couple' },
  { id: 'comp_poker', kind: 'compartment', mature: true, node: 'sec_comp_poker' },
  { id: 'rand_suitcase', kind: 'random', mature: false, node: 'sec_rand_suitcase' },
  { id: 'rand_ghost', kind: 'random', mature: false, node: 'sec_rand_ghost' },
  { id: 'rand_radio', kind: 'random', mature: false, node: 'sec_rand_radio' },
];

export const SECRET_NODES: DialogueNode[] = [
  node(
    'sec_toilet_tryst',
    'Záchod',
    [
      'Za dveřmi šustění. „Jenom… ehm… kontrolujeme těsnění!“ Dvojice nejspíš kontroluje i něco jiného.',
      'Rustling behind the door. “We are just… um… checking the seals!” The pair is probably checking something else too.',
    ],
    [
      off('Odemknu klíčem. Předpis je předpis.', 'I unlock it with the key. Rules are rules.', {
        chaos: -4,
        sanity: -6,
      }),
      sar(
        'Těsnění je důležité. Pokračujte, ať je pořádně utěsněné.',
        'Seals matter. Carry on, make sure it is properly sealed.',
        { chaos: -2, sanity: 3 },
      ),
      emp(
        'Ozvěte se, až budete hotovi. Počkám v uličce. Zády.',
        'Call when you are done. I will wait in the aisle. Facing away.',
        { chaos: -5, sanity: 1 },
      ),
    ],
    true,
  ),
  node(
    'sec_toilet_smoker',
    'Záchod',
    [
      'Z WC se line kouř. „To není cigareta, to je… elektronická.“ (Je to cigareta.)',
      'Smoke seeps from the toilet. “That is not a cigarette, it is… electronic.” (It is a cigarette.)',
    ],
    [
      off(
        'Požární hlásiče jsou citlivé. Uhaste to.',
        'The fire detectors are sensitive. Put it out.',
        { chaos: -5 },
      ),
      sar('Kuřte aspoň ve směru jízdy.', 'At least smoke in the direction of travel.', {
        chaos: -3,
        sanity: 3,
      }),
      emp(
        'Zhasněte, prosím. Dám vám místo u okna ve vestibulu.',
        'Put it out, please. I will give you a window spot in the vestibule.',
        { chaos: -6, sanity: -1 },
      ),
    ],
  ),
  node(
    'sec_toilet_rehearsal',
    'Záchod',
    [
      'Muž před zrcadlem nacvičuje: „Provdáš se za mě? Provdáš… se… za mě?“',
      'A man at the mirror rehearses: “Will you marry me? Will… you… marry… me?”',
    ],
    [
      off(
        'Za tři minuty mám kontrolu. Ať je to krátké.',
        'I have an inspection in three minutes. Keep it short.',
        {
          chaos: -2,
          sanity: -1,
        },
      ),
      sar(
        'Zkuste to bez slova „zpoždění“. Funguje to líp.',
        'Try it without the word “delay”. It works better.',
        { chaos: -2, sanity: 4 },
      ),
      emp(
        'Skvělé! Přidejte větu o Praze, to ji dostane.',
        'Great! Add a line about Prague, that will get her.',
        { chaos: -4, sanity: 5 },
      ),
    ],
  ),
  node(
    'sec_toilet_stowaway',
    'Záchod',
    [
      'Zpoza dveří: „Nejsem tady. Jsem váš sen.“ Černý pasažér.',
      'From behind the door: “I am not here. I am your dream.” A stowaway.',
    ],
    [
      off('Jízdenku, nebo doplatek.', 'Ticket or surcharge.', { chaos: -6, sanity: -2 }),
      sar('Sny se platí přirážkou.', 'Dreams carry a surcharge.', { chaos: -4, sanity: 3 }),
      emp(
        'Vylezte. Domluvíme se. Kam jedete?',
        'Come out. We will work it out. Where are you going?',
        {
          chaos: -7,
          sanity: -1,
        },
      ),
    ],
  ),
  node(
    'sec_comp_smuggle',
    'Kupé',
    [
      'Tři pánové kolem krabic. Pach tvarůžků a slivovice. „My jen… cestujeme s ovocem.“',
      'Three men around boxes. The reek of tvarůžky and slivovice. “We are just… travelling with fruit.”',
    ],
    [
      off('Zabavuji vše. Sepíšu protokol.', 'Confiscating everything. I will write a report.', {
        chaos: -4,
        brawl: true,
      }),
      sar('Deset procent mýtného a nic jsem neviděl.', 'Ten percent toll and I saw nothing.', {
        chaos: 2,
        sanity: 5,
      }),
      emp(
        'Nechám vás být. Jedna láhev pro vlak a ať je ticho.',
        'I will let you be. One bottle for the train and keep quiet.',
        { chaos: -6, sanity: 2 },
      ),
    ],
  ),
  node(
    'sec_comp_wait',
    'Kupé',
    [
      'Uvnitř sedí výpravčí: „Čekáme na přípoj, který čeká na nás. Dispečink to potvrdil.“',
      'A dispatcher sits inside: “We are waiting for a connection that is waiting for us. Dispatch confirmed it.”',
    ],
    [
      off(
        'Přípoj podle jízdního řádu vyčká do tří minut.',
        'By the timetable the connection waits up to three minutes.',
        { chaos: -5, sanity: -3 },
      ),
      sar(
        'Dva vlaky se vzájemně čekají. To je romantika.',
        'Two trains waiting for each other. Romance.',
        { chaos: -2, sanity: 4 },
      ),
      emp(
        'Zavolám, ať se domluví. Aspoň jeden musí pohnout.',
        'I will call so they sort it out. At least one has to move.',
        { chaos: -8, sanity: -2 },
      ),
    ],
  ),
  node(
    'sec_comp_couple',
    'Kupé',
    [
      'Dvojice „zkouší, jak se sklápí sedačky“. „Je to ergonomický test!“',
      'A couple is “testing how the seats recline”. “It is an ergonomic test!”',
    ],
    [
      off(
        'Upravte polohu i oblečení. Jsme ve veřejném vozidle.',
        'Adjust your position and clothing. This is a public vehicle.',
        { chaos: -5, sanity: -4 },
      ),
      sar(
        'Sedačky vydrží do Prahy. Doufám i vy.',
        'The seats will last until Prague. I hope you will too.',
        { chaos: -2, sanity: 4 },
      ),
      emp(
        'Zavřu vám dveře. Mám nervy z oceli, ale i ocel má mez.',
        'I will close the door. My nerves are steel, but steel has limits.',
        { chaos: -4, sanity: 1 },
      ),
    ],
    true,
  ),
  node(
    'sec_comp_poker',
    'Kupé',
    [
      'Čtyři dospělí hrají strip poker. „Právě jsem prohrál kravatu!“ – „A já ponožku, ale ať to nikdo neví!“',
      'Four adults play strip poker. “I just lost my tie!” – “And I lost a sock, but nobody must know!”',
    ],
    [
      off('Hazard ve vlaku je zakázán.', 'Gambling on the train is prohibited.', {
        chaos: -5,
        sanity: -3,
      }),
      sar('Rozdejte i mně. Sázím jízdenky.', 'Deal me in. I bet tickets.', { chaos: 2, sanity: 5 }),
      emp(
        'Hrajte dál, ale aspoň si nechte ponožky do Kolína.',
        'Play on, but keep your socks until Kolín.',
        { chaos: -4, sanity: 2 },
      ),
    ],
    true,
  ),
  node(
    'sec_rand_suitcase',
    'Zavazadlo',
    [
      'Na nosiči tiká kufr. Nikdo se k němu nehlásí.',
      'A suitcase ticks on the luggage rack. Nobody claims it.',
    ],
    [
      off('Evakuuji vagon!', 'Evacuating the car!', { chaos: 6, sanity: -4 }),
      sar(
        'Jestli to exploduje, ať je to aspoň po Pardubicích.',
        'If it explodes, at least let it be after Pardubice.',
        { chaos: -2, sanity: 2 },
      ),
      emp(
        'Opatrně to otevřu. (Je to budík a ponožky.)',
        'I will open it carefully. (It is an alarm clock and socks.)',
        { chaos: -6, sanity: -2 },
      ),
    ],
  ),
  node(
    'sec_rand_ghost',
    'Starý výpravčí',
    [
      'Mezi sedadly stojí postava v retro uniformě: „Za mých časů vlaky jezdily přesně.“ A zmizí.',
      'A figure in a vintage uniform stands between the seats: “In my day trains ran on time.” He vanishes.',
    ],
    [
      off('Nerušte provoz. Jízdenku, prosím.', 'Do not disturb operations. Ticket, please.', {
        chaos: -3,
        sanity: -3,
      }),
      sar('Za vašich časů? Lže.', 'In your day? Liar.', { chaos: -2, sanity: 5 }),
      emp(
        'Posaďte se, dědo. Nikdo vás už nevyhodí.',
        'Sit down, old man. Nobody will throw you out now.',
        {
          chaos: -5,
          sanity: 2,
        },
      ),
    ],
  ),
  node(
    'sec_rand_radio',
    'Vysílačka',
    [
      'Z vysílačky: „Vlak 1 čeká na přípoj, který čeká na vlak 1. Pokračujte v čekání.“',
      'From the radio: “Train 1 waits for a connection waiting for Train 1. Continue waiting.”',
    ],
    [
      off('Rozumím. Pokračuji v čekání.', 'Understood. Continuing to wait.', {
        chaos: -3,
        sanity: -3,
      }),
      sar('To je zen. Čekání jako cesta.', 'That is zen. Waiting as a journey.', {
        chaos: -2,
        sanity: 4,
      }),
      emp(
        'Nahlásím: „Dva vlaky se čekají, ať jede ten hezčí.“',
        'I will report: “Two trains wait for each other, let the prettier one go.”',
        { chaos: -6, sanity: 1 },
      ),
    ],
  ),
];
