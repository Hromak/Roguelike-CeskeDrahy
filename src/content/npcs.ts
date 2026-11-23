import type { DialogueNode } from '../core/dialogue';
import type { NpcDef } from '../core/romance';
import type { Effects, NpcId } from '../core/types';
import { emp, node, off, sar } from './dsl';

/** The three dateable adults. Preferences multiply positive affection per response style. */
export const NPCS: NpcDef[] = [
  {
    id: 'attendant',
    name: 'Markéta',
    role: { cs: 'Vedoucí jídelního vozu JLV', en: 'JLV dining car attendant' },
    problem: {
      cs: 'Rozbitá lednice, došlé rohlíky a šéf, co jí zadrží smlouvu.',
      en: 'A broken fridge, no bread rolls left and a boss withholding her contract.',
    },
    carType: 'dining',
    texture: 'npc_attendant',
    preferences: { official: 0.6, sarcastic: 1.0, empathetic: 1.6 },
    chatNodes: ['att_chat_1', 'att_chat_2', 'att_chat_3'],
    quest: [
      { unlockSegment: 0, node: 'att_q1', hint: { cs: 'Rozbitá lednice', en: 'Broken fridge' } },
      { unlockSegment: 1, node: 'att_q2', hint: { cs: 'Došly rohlíky', en: 'Out of rolls' } },
      {
        unlockSegment: 3,
        node: 'att_q3',
        hint: { cs: 'Šéf a smlouva', en: 'The boss and the contract' },
      },
    ],
  },
  {
    id: 'commuter',
    name: 'Honza',
    role: { cs: 'Uvízlý dojíždějící', en: 'Stranded commuter' },
    problem: {
      cs: 'Pohovor v Praze ve 14:00, mrtvý telefon a vlak, který nikdy nechodí včas.',
      en: 'An interview in Prague at 2 pm, a dead phone and a train that is never on time.',
    },
    carType: 'open',
    texture: 'npc_commuter',
    preferences: { official: 0.5, sarcastic: 1.7, empathetic: 0.9 },
    chatNodes: ['com_chat_1', 'com_chat_2', 'com_chat_3'],
    quest: [
      { unlockSegment: 0, node: 'com_q1', hint: { cs: 'Mrtvý telefon', en: 'Dead phone' } },
      { unlockSegment: 1, node: 'com_q2', hint: { cs: 'Ztracená jízdenka', en: 'Lost ticket' } },
      {
        unlockSegment: 3,
        node: 'com_q3',
        hint: { cs: 'Pohovor ve 14:00', en: 'The 2 pm interview' },
      },
    ],
  },
  {
    id: 'dispatcher',
    name: 'Lenka',
    role: { cs: 'Výpravčí mimo službu', en: 'Off-duty railway dispatcher' },
    problem: {
      cs: 'Tuší, že dnešní zpoždění způsobila ona. A neví, jak se přiznat.',
      en: 'She suspects she caused today’s delay. And does not know how to confess.',
    },
    carType: 'compartment',
    texture: 'npc_dispatcher',
    preferences: { official: 1.5, sarcastic: 0.6, empathetic: 1.0 },
    chatNodes: ['dis_chat_1', 'dis_chat_2', 'dis_chat_3'],
    quest: [
      {
        unlockSegment: 0,
        node: 'dis_q1',
        hint: { cs: 'Co zdrželo vlak?', en: 'What delayed the train?' },
      },
      {
        unlockSegment: 1,
        node: 'dis_q2',
        hint: { cs: 'Chyba v návěstidlech', en: 'Signal mix-up' },
      },
      {
        unlockSegment: 3,
        node: 'dis_q3',
        hint: { cs: 'Přiznání šéfovi', en: 'Confessing to the boss' },
      },
    ],
  },
];

const aff = (npc: NpcId, amount: number, extra: Effects = {}): Effects => ({
  ...extra,
  affection: { npc, amount },
});
const solve = (npc: NpcId, amount: number, extra: Effects = {}): Effects => ({
  ...aff(npc, amount, extra),
  solvesQuest: true,
});

export const NPC_NODES: DialogueNode[] = [
  // ======== Markéta (JLV attendant) =========================================================
  node(
    'att_chat_1',
    'Markéta',
    [
      'Dneska mám na vozíku jen guláš a nervy. Co si dáte?',
      'Today my trolley has only goulash and nerves. What will you have?',
    ],
    [
      off(
        'Kávu a jízdní řád, děkuji.',
        'A coffee and the timetable, thank you.',
        aff('attendant', 6),
      ),
      sar(
        'Guláš s nervy? To je degustační menu ČD.',
        'Goulash with nerves? That is the ČD tasting menu.',
        aff('attendant', 8, { sanity: 2 }),
      ),
      emp(
        'Vypadáte unaveně. Sedněte si, kafe donesu já.',
        'You look tired. Sit down, I will bring the coffee.',
        aff('attendant', 9, { stamina: -3 }),
      ),
    ],
  ),
  node(
    'att_chat_2',
    'Markéta',
    [
      'Víte, že v jídelním voze je teplo jen u fritézy? Jinak topení dělá, co chce.',
      'Did you know the dining car is warm only near the fryer? Otherwise the heating does what it wants.',
    ],
    [
      off(
        'Topení je v kompetenci údržby. Zapíšu to.',
        'Heating is maintenance’s job. I will log it.',
        aff('attendant', 5),
      ),
      sar(
        'Aspoň máme vlastní mikroklima. Dvě stě stupňů a pět.',
        'At least we have our own microclimate. Two hundred degrees and five.',
        aff('attendant', 8, { sanity: 2 }),
      ),
      emp(
        'Postavte se vedle mě. Pokud já zmrznu, tak spolu.',
        'Stand next to me. If I freeze, we freeze together.',
        aff('attendant', 9),
      ),
    ],
  ),
  node(
    'att_chat_3',
    'Markéta',
    [
      'Vy vedete vlak, já vedu bar. Z toho by mohl být dobrý tým. Nechcete po směně zůstat na jedno?',
      'You run the train, I run the bar. That could be a good team. Want to stay for a drink after the shift?',
    ],
    [
      off(
        'Po službě? Budu muset zkontrolovat předpisy.',
        'After work? I will have to check the regulations.',
        aff('attendant', 4),
      ),
      sar(
        'Po směně? Zaručeně budu ve stavu, kdy mě bar potřebuje.',
        'After the shift? I am sure to be in a state where the bar needs me.',
        aff('attendant', 9),
      ),
      emp(
        'Ráda… tedy rád. Jen neslibuju, že budu mluvit o jízdních řádech.',
        'Gladly. I just do not promise not to talk about timetables.',
        aff('attendant', 12, { sanity: 3 }),
        undefined,
        true,
      ),
    ],
    true,
  ),
  node(
    'att_q1',
    'Markéta',
    [
      'Lednice vypověděla službu. Máma by řekla: „Hezky se rozmrazuje.“ Máte nápad?',
      'The fridge has died. Mum would say: “Nice and thawing.” Any ideas?',
    ],
    [
      off(
        'Sepíšu protokol o závadě a nahlásím údržbě.',
        'I will write a fault report and notify maintenance.',
        solve('attendant', 3, { chaos: -2 }),
      ),
      sar(
        'Řekněte jídlu, ať se rozmrazuje potichu.',
        'Tell the food to thaw quietly.',
        aff('attendant', -3, { sanity: 1 }),
      ),
      emp(
        'Přeneseme zásoby ke kamarádovi do vedlejšího vozu. Pomůžu vám.',
        'We will move the stock to a friend in the next car. I will help.',
        solve('attendant', 7, { stamina: -10, chaos: -3 }),
      ),
    ],
  ),
  node(
    'att_q2',
    'Markéta',
    [
      'Došly rohlíky. Cestující chtějí rohlíky. Já chci zmizet.',
      'We are out of bread rolls. Passengers want rolls. I want to vanish.',
    ],
    [
      off(
        'Vydáme poukázky na příští jízdu.',
        'We will issue vouchers for the next trip.',
        solve('attendant', 3, { chaos: -3 }),
      ),
      sar(
        'Řekněte jim, že pečivo je mýtus. Jen je na dietě.',
        'Tell them bread is a myth. They are just on a diet.',
        aff('attendant', -2, { sanity: 2 }),
      ),
      emp(
        'Obejdeme kupé a nasbíráme nesnězené svačiny. Dáme dohromady raut.',
        'We will tour the compartments and collect uneaten snacks. A buffet is born.',
        solve('attendant', 7, { stamina: -8, chaos: -4 }),
      ),
    ],
  ),
  node(
    'att_q3',
    'Markéta',
    [
      'Šéf mi nepodepíše smlouvu, když dnes uděláme ztrátu. A jeden pán odmítl zaplatit panáka.',
      'My boss will not sign my contract if we make a loss today. And one gentleman refused to pay for a shot.',
    ],
    [
      off(
        'Sepíšu záznam: zákazník odmítl platit, vina není vaše.',
        'I will write a record: the customer refused to pay, it is not your fault.',
        solve('attendant', 4, { chaos: -3 }),
      ),
      sar(
        'Ztráta? V ČD je ztráta standardní položka rozpočtu.',
        'A loss? At ČD a loss is a standard budget item.',
        solve('attendant', 6, { sanity: 3 }),
      ),
      emp(
        'Jdeme za ním spolu. Zaplatí – jinak ho vysadím v Kolíně.',
        'We go to him together. He pays – or I drop him in Kolín.',
        solve('attendant', 8, { stamina: -10, chaos: -4 }),
      ),
    ],
  ),

  // ======== Honza (stranded commuter) =======================================================
  node(
    'com_chat_1',
    'Honza',
    [
      'Zpoždění? Já tu mám stálé místo. Už mi sem chodí pošta.',
      'A delay? I have a regular seat here. My post is delivered to the train now.',
    ],
    [
      off('Zpoždění je v toleranci.', 'The delay is within tolerance.', aff('commuter', 4)),
      sar(
        'Pošta ať chodí na dispečink. Tam to stejně nikdo nečte.',
        'Send the post to dispatch. Nobody reads it there anyway.',
        aff('commuter', 9, { sanity: 2 }),
      ),
      emp(
        'Dám vám sedadlo u okna. Zasloužíte si to.',
        'I will give you a window seat. You deserve it.',
        aff('commuter', 6),
      ),
    ],
  ),
  node(
    'com_chat_2',
    'Honza',
    [
      'Víte, co mě na železnici baví? Že to, co se zdá nemožné, se tu stává denně.',
      'Do you know what I like about the railway? What seems impossible happens here daily.',
    ],
    [
      off('Jízdní řád je závazný.', 'The timetable is binding.', aff('commuter', 3)),
      sar(
        'Taky mi pořád říkají, že zítra bude lépe. Dnes je zítřek.',
        'They keep telling me tomorrow will be better. Today is tomorrow.',
        aff('commuter', 10, { sanity: 3 }),
      ),
      emp(
        'Aspoň nejste sám. Já jsem tu s vámi.',
        'At least you are not alone. I am here with you.',
        aff('commuter', 6),
      ),
    ],
  ),
  node(
    'com_chat_3',
    'Honza',
    [
      'Jestli to dnes stihnu, dlužím vám pivo. A jestli ne, dlužím vám dvě.',
      'If I make it today I owe you a beer. If I do not, I owe you two.',
    ],
    [
      off(
        'Alkohol v době služby nekonzumuji.',
        'I do not consume alcohol on duty.',
        aff('commuter', 3),
      ),
      sar(
        'Dvě piva? To je přesně ta sazba ČD pro zpoždění přes hodinu.',
        'Two beers? That is exactly the ČD rate for delays over an hour.',
        aff('commuter', 11),
      ),
      emp(
        'Pivo si dáme spolu. A pak někam, kde se nejezdí vlakem.',
        'We will have that beer together. And then somewhere you do not go by train.',
        aff('commuter', 9, { sanity: 3 }),
        undefined,
        true,
      ),
    ],
    true,
  ),
  node(
    'com_q1',
    'Honza',
    [
      'Telefon mám mrtvý a v něm jízdenku i adresu pohovoru. Fakt dobré načasování.',
      'My phone is dead and so are my ticket and the interview address. Fine timing.',
    ],
    [
      off(
        'U okna v jídelním voze je zásuvka. Pojďte tam.',
        'There is a power socket by the window in the dining car. Come with me.',
        solve('commuter', 3),
      ),
      sar(
        'Telefon umřel. Aspoň ne sám – s celým systémem ČD.',
        'The phone died. At least not alone – along with the entire ČD system.',
        solve('commuter', 8, { sanity: 2 }),
      ),
      emp(
        'Dám vám svou nabíječku, ať vám to vydrží do Prahy.',
        'Take my charger so it lasts until Prague.',
        solve('commuter', 5, { stamina: -3 }),
      ),
    ],
  ),
  node(
    'com_q2',
    'Honza',
    [
      'Ztratil jsem jízdenku. Jestli mě přistihnou, zaplatím víc než za pohovor.',
      'I lost my ticket. If they catch me I will pay more than the interview is worth.',
    ],
    [
      off(
        'Dohledám vás v systému podle občanky. Žádná přirážka.',
        'I will find you in the system by ID. No surcharge.',
        solve('commuter', 3, { chaos: -2 }),
      ),
      sar(
        'Ztracená jízdenka? V ČD je to obvyklé: ztratí se i vlak.',
        'A lost ticket? At ČD it is common: even trains get lost.',
        solve('commuter', 8),
      ),
      emp(
        'Vydám vám náhradní. Neříkejte to nikomu.',
        'I will issue you a replacement. Do not tell anyone.',
        solve('commuter', 6, { chaos: 2, sanity: 1 }),
      ),
    ],
  ),
  node(
    'com_q3',
    'Honza',
    [
      'Pohovor je ve 14:00. Vlak má zpoždění. Přiznám se, že už mi jde o všechno.',
      'The interview is at 2 pm. The train is late. I admit that everything is at stake now.',
    ],
    [
      off(
        'Vyhlásím rychlý výstup: tramvaj z Hlavního nádraží vás vezme za sedm minut.',
        'I will arrange a quick exit: a tram from the main station gets you there in seven minutes.',
        aff('commuter', 3),
      ),
      sar(
        'Řekněte jim, že jste přijel s Českými drahami. Pochopí. Poznají to na vás.',
        'Tell them you came with České dráhy. They will understand. They can see it on you.',
        solve('commuter', 12, { sanity: 3 }),
      ),
      emp(
        'Vyšlu vzkaz do firmy, že jste na cestě a že vás zdržela vyšší moc.',
        'I will message the firm that you are on your way, delayed by a higher power.',
        solve('commuter', 8, { chaos: -2 }),
      ),
    ],
  ),

  // ======== Lenka (off-duty dispatcher) =====================================================
  node(
    'dis_chat_1',
    'Lenka',
    [
      'Nemám službu, ale stejně poslouchám vysílačku. Nemůžu si pomoct.',
      'I am off duty but still listen to the radio. I cannot help it.',
    ],
    [
      off(
        'Máte přehled. Kolik minut zpoždění si myslíte, že dnes dáme?',
        'You have the overview. How many minutes of delay do you think we will manage today?',
        aff('dispatcher', 9),
      ),
      sar(
        'Vysílačka je vaše Netflix.',
        'The radio is your Netflix.',
        aff('dispatcher', 4, { sanity: 2 }),
      ),
      emp(
        'Odpočiňte si. Tohle kolo vysílačku poslechnu já.',
        'Rest. I will listen to the radio this round.',
        aff('dispatcher', 6),
      ),
    ],
  ),
  node(
    'dis_chat_2',
    'Lenka',
    [
      'Víte, že kdysi jsem vypravila vlak na špatnou kolej? A nic se nestalo. Skoro.',
      'You know I once dispatched a train onto the wrong track? Nothing happened. Almost.',
    ],
    [
      off(
        'Škoda, že to není v zápise. Rád bych to viděl v bezpečnostním reportu.',
        'Pity it is not on record. I would love to see it in a safety report.',
        aff('dispatcher', 9),
      ),
      sar(
        'Skoro je v ČD synonymum pro „včas“.',
        'Almost is ČD for “on time”.',
        aff('dispatcher', 4, { sanity: 2 }),
      ),
      emp(
        'Stává se to nejlepším. Já vím, jak se cítíte.',
        'It happens to the best. I know how you feel.',
        aff('dispatcher', 6),
      ),
    ],
  ),
  node(
    'dis_chat_3',
    'Lenka',
    [
      'Mám vás ráda, ale ne víc než pořádek. Nechcete mi jednou ukázat vlak v noci, bez cestujících?',
      'I like you, but not more than order. Want to show me a train at night, without passengers?',
    ],
    [
      off(
        'Prohlídka mimo provoz se musí hlásit dopředu.',
        'Out-of-service tours must be requested in advance.',
        aff('dispatcher', 9),
      ),
      sar(
        'V noci bez cestujících? To je nejromantičtější nabídka, jakou jsem od ČD slyšel.',
        'At night without passengers? The most romantic offer I have heard from ČD.',
        aff('dispatcher', 5, { sanity: 2 }),
        undefined,
        true,
      ),
      emp(
        'S vámi bych šel i na odstavné koleje.',
        'With you I would go even to the sidings.',
        aff('dispatcher', 8, { sanity: 2 }),
        undefined,
        true,
      ),
    ],
    true,
  ),
  node(
    'dis_q1',
    'Lenka',
    [
      'Dnešní zpoždění… myslím, že jsem to způsobila já. Ale nevím jak. Pomůžete mi to dohledat?',
      'Today’s delay… I think I caused it. But I do not know how. Can you help me trace it?',
    ],
    [
      off(
        'Projdeme hlášení dispečinku podle času. Krok za krokem.',
        'We will go through the dispatch log by time. Step by step.',
        solve('dispatcher', 4, { chaos: -2 }),
      ),
      sar(
        'Zpoždění vzniká samo. Je to jako plíseň.',
        'Delays arise on their own. Like mould.',
        aff('dispatcher', -2, { sanity: 2 }),
      ),
      emp(
        'Společně na to přijdeme. Nejste v tom sama.',
        'We will figure it out together. You are not alone.',
        solve('dispatcher', 6, { stamina: -4 }),
      ),
    ],
  ),
  node(
    'dis_q2',
    'Lenka',
    [
      'Našla jsem to: špatně nastavená návěst u Zábřehu. Jak to nahlásit, aby mi nechtěli ustřihnout hlavu?',
      'I found it: a wrongly set signal near Zábřeh. How do I report it without losing my head?',
    ],
    [
      off(
        'Formální hlášení s časovou osou. Pomůžu vám ho napsat.',
        'A formal report with a timeline. I will help you write it.',
        solve('dispatcher', 6, { chaos: -2 }),
      ),
      sar(
        'Napište „vyšší moc“. Funguje to od roku 1845.',
        'Write “force majeure”. It has worked since 1845.',
        aff('dispatcher', -2, { sanity: 2 }),
      ),
      emp(
        'Řekněte to otevřeně. Šéf to ocení víc než výmluvu.',
        'Say it openly. The boss will value it more than an excuse.',
        solve('dispatcher', 6),
      ),
    ],
  ),
  node(
    'dis_q3',
    'Lenka',
    [
      'Mám zavolat šéfovi a přiznat se. Mám strach. Co mi radíte?',
      'I have to call the boss and confess. I am scared. What do you advise?',
    ],
    [
      off(
        'Zavoláme společně. Já potvrdím čas a okolnosti.',
        'We call together. I will confirm time and circumstances.',
        solve('dispatcher', 8, { chaos: -4 }),
      ),
      sar(
        'Řekněte: „Mám dobrou a špatnou zprávu.“ Dobrá: přiznávám se. Špatná: už to ví celé ČD.',
        'Say: “I have good and bad news.” Good: I confess. Bad: all of ČD already knows.',
        solve('dispatcher', 3, { sanity: 3 }),
      ),
      emp(
        'Držím vás za ruku, i když jen virtuálně.',
        'I will hold your hand, even if only virtually.',
        solve('dispatcher', 8, { sanity: -2 }),
      ),
    ],
  ),
];
