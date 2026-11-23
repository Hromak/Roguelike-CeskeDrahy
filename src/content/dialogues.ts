import type { DialogueNode } from '../core/dialogue';
import { emp, node, off, sar } from './dsl';

/** Passenger-incident dialogues. Effects: chaos/sanity/stamina are deltas, anger is the passenger's. */
export const PASSENGER_NODES: DialogueNode[] = [
  // ---- connection ----------------------------------------------------------------------------
  node(
    'connection_1',
    'Cestující do Brna',
    [
      'Pane vlakvedoucí, přípoj do Brna počká, že jo? Prosím, řekněte, že počká!',
      'Conductor, the Brno connection will wait, right? Please say it will!',
    ],
    [
      off(
        'Přípoje nejsou v naší pravomoci. Vyčkejte na informace dispečinku.',
        'Connections are outside our authority. Wait for dispatch information.',
        { chaos: -2, anger: 15 },
        'connection_2',
      ),
      sar(
        'Přípoj počká. Přípoj o tom jen zatím neví.',
        'The connection will wait. It just does not know yet.',
        { chaos: -6, sanity: 2, anger: 5 },
      ),
      emp(
        'Zavolám výpravčímu. Dýchejte, Brno nikam neuteče.',
        'I will call the dispatcher. Breathe, Brno is not going anywhere.',
        { chaos: -9, sanity: -3, anger: -15 },
      ),
    ],
  ),
  node(
    'connection_2',
    'Cestující do Brna',
    ['A kdo tedy rozhoduje?!', 'And who decides, then?!'],
    [
      off('Dispečink. Ten právě obědvá.', 'Dispatch. They are at lunch right now.', {
        chaos: -2,
        anger: 25,
      }),
      sar('Pán Bůh a výpravčí, v tomto pořadí.', 'The Lord and the dispatcher, in that order.', {
        chaos: -5,
        sanity: 3,
        anger: 5,
      }),
      emp('Zkusím to s nimi vyjednat. Pro vás.', 'I will try to negotiate with them. For you.', {
        chaos: -8,
        sanity: -2,
        anger: -20,
      }),
    ],
  ),
  // ---- no ticket ------------------------------------------------------------------------------
  node(
    'no_ticket_1',
    'Cestující bez jízdenky',
    [
      'Jízdenku mám v mobilu. Mobil mám vybitý. Vybitý mám i nervy.',
      'My ticket is on my phone. My phone is dead. So are my nerves.',
    ],
    [
      off(
        'Bez platné jízdenky musím účtovat přirážku 1 000 Kč.',
        'Without a valid ticket I must charge a 1,000 CZK surcharge.',
        { chaos: -4, anger: 30 },
      ),
      sar(
        'Vybitý mobil, vybité nervy… skoro jako ČD: všichni klesáme k nule.',
        'Dead phone, dead nerves… just like ČD: we all trend towards zero.',
        { chaos: -4, sanity: 3, anger: 10 },
      ),
      emp(
        'Podívám se do systému, jestli vás najdu podle jména.',
        'I will check the system and try to find you by name.',
        { chaos: -9, sanity: -2, anger: -15, stamina: -3 },
      ),
    ],
  ),
  // ---- Haná grandpa ---------------------------------------------------------------------------
  node(
    'hana_grandpa_1',
    'Děda z Hané',
    [
      'Pón vlakvedóucí, ména fčil zmizél kufr, gu! Měl v ném tvarůžky pro celó rodinu!',
      'Mister conductor, my suitcase has just vanished, y’know! It had tvarůžky for the whole family!',
    ],
    [
      off(
        'Vyplňte formulář ztráty zavazadla, dědo. Ve třech kopiích.',
        'Fill in the lost luggage form, grandpa. In triplicate.',
        { chaos: -2, anger: 15 },
      ),
      sar(
        'Kufr s tvarůžky se neztratí. Ten si cestu najde sám, čichem.',
        'A suitcase of tvarůžky never gets lost. It finds its own way, by smell.',
        { chaos: -6, sanity: 3, anger: -5 },
      ),
      emp(
        'Pojďte, dědo, najdeme ho spolu. Já vím, kde to voní.',
        'Come, grandpa, we will find it together. I know where it smells.',
        { chaos: -10, stamina: -5, anger: -20 },
        'hana_grandpa_2',
      ),
    ],
  ),
  node(
    'hana_grandpa_2',
    'Děda z Hané',
    [
      'Dyť ste ho našél! Na, vezměte si jeden, gu. Néni to na prodej, to je z lásky.',
      'You found it! Here, take one, y’know. It is not for sale, it is out of love.',
    ],
    [
      off('Nesmím přijímat dary od cestujících.', 'I may not accept gifts from passengers.', {
        chaos: -2,
      }),
      sar('Děkuju. Vypadá to… živě.', 'Thanks. It looks… alive.', { chaos: -2, sanity: 4 }),
      emp(
        'Díky, dědo. Dám ho do lednice. V jiném vagonu.',
        'Thanks, grandpa. I will put it in a fridge. In another car.',
        { chaos: -3, sanity: 6 },
      ),
    ],
  ),
  // ---- students -------------------------------------------------------------------------------
  node(
    'students_1',
    'Studenti UP',
    [
      'Máme zápočet z dějin, pane průvodčí! Slavíme! Dáte si s náma panáka?',
      'We passed history, mister conductor! We are celebrating! Join us for a shot?',
    ],
    [
      off(
        'Konzumace alkoholu na místech k tomu neurčených je zakázána.',
        'Drinking alcohol in places not designated for it is forbidden.',
        { chaos: -5, anger: 20 },
      ),
      sar(
        'Dějiny učí, že po panáku bývá hůř. Ztlumte to o půl epochy.',
        'History teaches that after the shot comes worse. Turn it down by half an epoch.',
        { chaos: -7, sanity: 2, anger: -5 },
      ),
      emp(
        'Gratuluju! Ale vedle spí dítě – dáme to o stupeň tišeji?',
        'Congratulations! But a child sleeps next door – shall we go one notch quieter?',
        { chaos: -10, anger: -15 },
      ),
    ],
  ),
  // ---- bikes ----------------------------------------------------------------------------------
  node(
    'bikes_1',
    'Cyklista',
    [
      'Kola nemáme kam dát. Šest kol, jedno místo, žádný plán.',
      'We have nowhere to put the bikes. Six bikes, one spot, no plan.',
    ],
    [
      off(
        'Kola patří do vyhrazeného prostoru. Odstraňte je okamžitě.',
        'Bikes belong in the designated area. Remove them immediately.',
        { chaos: -3, anger: 30 },
      ),
      sar(
        'Gratulujeme, vytvořili jste nejdražší cyklostojan na Moravě.',
        'Congratulations, you have built the most expensive bike rack in Moravia.',
        { chaos: -5, sanity: 3, anger: 10 },
      ),
      emp(
        'Pomůžu vám je zavěsit na háky ve vestibulu.',
        'I will help you hang them on the hooks in the vestibule.',
        { chaos: -10, stamina: -10, anger: -10 },
      ),
    ],
  ),
  // ---- dog ------------------------------------------------------------------------------------
  node(
    'dog_seat_1',
    'Pán s psem',
    [
      'Rexík má lístek. Já ne. Ale Rexík je lepší cestující než já.',
      'Rexík has a ticket. I do not. But Rexík is a better passenger than me.',
    ],
    [
      off(
        'Pes musí být na zemi nebo v přepravce, ne na sedadle.',
        'The dog must be on the floor or in a carrier, not on a seat.',
        { chaos: -3, anger: 20 },
      ),
      sar(
        'Rexík může zůstat. Jeho jízdné je pohlazení pro průvodčího.',
        'Rexík may stay. His fare is a pat for the conductor.',
        { chaos: -6, sanity: 5, anger: -10 },
      ),
      emp(
        'Dobře, ale uvolníte místo té paní vedle.',
        'Fine, but you will free a seat for that lady next to you.',
        { chaos: -8, sanity: -1, anger: -10 },
      ),
    ],
  ),
  // ---- wifi -----------------------------------------------------------------------------------
  node(
    'wifi_1',
    'Zákazník',
    [
      'Wi-Fi nejede! Za dvě hodiny mám prezentaci na Teamsech!',
      'The Wi-Fi is down! I have a presentation on Teams in two hours!',
    ],
    [
      off(
        'Wi-Fi je dostupná. Připojte se k síti ČD-Free. Heslo: heslo.',
        'Wi-Fi is available. Join the network ČD-Free. Password: password.',
        { chaos: -3, anger: 10 },
      ),
      sar(
        'Zkuste restart. Pomáhá to na Wi-Fi, vztahy i dráhy.',
        'Try a restart. It works on Wi-Fi, relationships and railways.',
        { chaos: -5, sanity: 2, anger: 5 },
      ),
      emp(
        'Dám vám svůj hotspot. Prezentaci zachráníme.',
        'I will give you my hotspot. We will save that presentation.',
        { chaos: -9, sanity: -4, anger: -20 },
      ),
    ],
  ),
  // ---- reservation ----------------------------------------------------------------------------
  node(
    'reservation_1',
    'Dva cestující',
    [
      '„Mám rezervaci na 42!“ – „Já taky!“ – „Já byl první!“',
      '“I have a reservation for 42!” – “So do I!” – “I was first!”',
    ],
    [
      off('Ukažte mi obě jízdenky.', 'Show me both tickets.', { chaos: -6, anger: 10 }),
      sar(
        'Rozdělte si to: jeden sedí do Pardubic, druhý od Pardubic.',
        'Split it: one sits until Pardubice, the other from Pardubice.',
        { chaos: -7, sanity: 2, anger: 5 },
      ),
      emp(
        'Jeden dostane kávu v jídelním voze na účet ČD. Domluvíte se?',
        'One gets a coffee in the dining car on ČD. Deal?',
        { chaos: -10, sanity: -3, anger: -20 },
      ),
    ],
  ),
  // ---- toilet queue ---------------------------------------------------------------------------
  node(
    'toilet_queue_1',
    'Cestující ve frontě',
    [
      'Záchod je zavřený od Olomouce. Nikdo neví proč. Fronta je delší než vlak.',
      'The toilet has been closed since Olomouc. Nobody knows why. The queue is longer than the train.',
    ],
    [
      off(
        'Záchod je mimo provoz z technických důvodů.',
        'The toilet is out of order for technical reasons.',
        { chaos: -2, anger: 25 },
      ),
      sar(
        'Technický důvod? Nezvládl náš Chaos.',
        'Technical reason? It could not handle our Chaos.',
        { chaos: -5, sanity: 3, anger: 10 },
      ),
      emp(
        'Odemknu vám ten v jídelním voze. Hned to zařídím.',
        'I will unlock the one in the dining car. Right away.',
        { chaos: -10, stamina: -8, anger: -20 },
      ),
    ],
  ),
  // ---- loud phone -----------------------------------------------------------------------------
  node(
    'loud_phone_1',
    'Manažer',
    [
      '…takže synergie, KPI a pak se spojíme offline. — Pane, jedu ve vlaku, hovor je důležitý!',
      '…so synergy, KPIs and then we sync offline. — Sir, I am on a train, this call is important!',
    ],
    [
      off('V tomto voze platí tichý provoz.', 'This car is a quiet zone.', {
        chaos: -4,
        anger: 25,
      }),
      sar(
        'Ve vagonu máme jiné KPI: Klid Při Jízdě.',
        'In this car we have different KPIs: Keeping Peace In transit.',
        { chaos: -7, sanity: 4, anger: 5 },
      ),
      emp(
        'Chápu, že je to důležité. Ve vestibulu je signál i soukromí.',
        'I get that it matters. The vestibule has signal and privacy.',
        { chaos: -9, anger: -10 },
      ),
    ],
  ),
  // ---- smuggler -------------------------------------------------------------------------------
  node(
    'smuggler_1',
    'Pašerák tvarůžků',
    [
      'To nejsou tvarůžky. To je… umělecká instalace. Vůně je součást díla.',
      'That is not tvarůžky. That is… an art installation. The smell is part of the work.',
    ],
    [
      off(
        'Zavazadlo otevřete. Provedu kontrolu.',
        'Open the suitcase. I will inspect it.',
        {
          chaos: -1,
          anger: 30,
        },
        'smuggler_2',
      ),
      sar(
        'Umělecká instalace? Odneseme ji do galerie. Konkrétně do vestibulu.',
        'An art installation? Let us move it to the gallery. Specifically, the vestibule.',
        { chaos: -6, stamina: -5, anger: 5 },
      ),
      emp(
        'Nic neřeknu. Jen to schovejte, ať se nikdo nepozvrací.',
        'I will not tell. Just hide it so nobody throws up.',
        { chaos: -7, sanity: -2, anger: -10 },
      ),
    ],
  ),
  node(
    'smuggler_2',
    'Pašerák tvarůžků',
    [
      'Dobře, dobře… tři sta kousků tvarůžků a lahev slivovice. Nabídnu vám podíl?',
      'All right, all right… three hundred pieces of tvarůžky and a bottle of slivovice. Shall I offer you a cut?',
    ],
    [
      off('Zabavuji vše. Pojďte se mnou.', 'I am confiscating everything. Come with me.', {
        chaos: -4,
        brawl: true,
      }),
      sar(
        'Podíl nechci. Chci jen otevřít okno.',
        'I do not want a cut. I just want to open a window.',
        {
          chaos: -6,
          sanity: 3,
        },
      ),
      emp('Nechte si to. Zabalte to ale třikrát.', 'Keep it. But wrap it three times.', {
        chaos: -8,
        sanity: -2,
        anger: -10,
      }),
    ],
  ),
  // ---- Sigma fans -----------------------------------------------------------------------------
  node(
    'sigma_fans_1',
    'Fanoušci Sigmy',
    [
      'Sigmááá! Hoši, vezmem si průvodčího na ramena!',
      'Siiigma! Lads, let us carry the conductor on our shoulders!',
    ],
    [
      off('Opusťte vlak na nejbližší stanici!', 'Leave the train at the nearest station!', {
        chaos: -2,
        anger: 40,
        brawl: true,
      }),
      sar(
        'Pánové, Sigma dnes prohrála. Aspoň ať vyhraje ten, kdo ztlumí zpěv.',
        'Gentlemen, Sigma lost today. At least let the one who turns down the singing win.',
        { chaos: -6, sanity: 2, anger: 15 },
      ),
      emp(
        'Fandíte srdcem, to je krásné. Zpívejte potichu, ať máte hlas na další zápas.',
        'You cheer with your hearts, beautiful. Sing quietly to save your voices for the next match.',
        { chaos: -9, sanity: -3, anger: -20 },
      ),
    ],
  ),
  // ---- childbirth -----------------------------------------------------------------------------
  node(
    'childbirth_1',
    'Rodička',
    ['Au! To dítě… nechce čekat do Pardubic!', 'Ow! The baby… will not wait until Pardubice!'],
    [
      off(
        'Postupuji podle protokolu: volám záchranku a dispečink.',
        'Following protocol: calling an ambulance and dispatch.',
        { chaos: -8, sanity: -2 },
        'childbirth_2',
      ),
      sar(
        'Tohle bude první dítě s přednostním právem jízdy.',
        'This will be the first baby with right of way.',
        { chaos: -6, sanity: 1 },
        'childbirth_2',
      ),
      emp(
        'Dýchejte. Jsem tu. Pomůže mi někdo s horkou vodou?',
        'Breathe. I am here. Can someone help me with hot water?',
        { chaos: -12, sanity: -5, stamina: -10 },
        'childbirth_2',
      ),
    ],
  ),
  node(
    'childbirth_2',
    'Seniorka',
    [
      'Já jsem zdravotní sestra v důchodu! Pusťte mě k ní, držte jí ruku!',
      'I am a retired nurse! Let me through, hold her hand!',
    ],
    [
      off('Děkuji. Přebírám koordinaci okolí.', 'Thank you. I am taking over crowd coordination.', {
        chaos: -6,
      }),
      sar(
        'Konečně někdo, kdo ví, co dělá. V tomhle vlaku.',
        'Finally someone who knows what they are doing. On this train.',
        { chaos: -5, sanity: 4 },
      ),
      emp('Jste hrdinka. Pomůžu vám.', 'You are a hero. I will help you.', {
        chaos: -10,
        sanity: -3,
        stamina: -6,
      }),
    ],
  ),
  // ---- mature: drunk flirt --------------------------------------------------------------------
  node(
    'drunk_flirt_1',
    'Podnapilý cestující',
    [
      'Hele, pane průvodčí, v tý uniformě vypadáte jako dobrá partie. Nechcete dojít na kávu do mýho kupé?',
      'Hey conductor, in that uniform you look like a catch. Fancy a coffee in my compartment?',
    ],
    [
      off(
        'Pane, toto je služební chování. Vraťte se prosím na místo.',
        'Sir, I am on duty. Please return to your seat.',
        { chaos: -5, anger: 20 },
      ),
      sar(
        'Ve službě dělám jediné s hlavou v pozoru: kontrolu jízdenek.',
        'On duty the only thing I do at attention is check tickets.',
        { chaos: -7, sanity: 4, anger: 5 },
        undefined,
        true,
      ),
      emp(
        'Dám vám vodu a posadím vás. Zítra na to budete vzpomínat s hrůzou.',
        'I will get you water and a seat. Tomorrow you will remember this with horror.',
        { chaos: -8, anger: -15 },
      ),
    ],
    true,
  ),
  // ---- mature: couple noise -------------------------------------------------------------------
  node(
    'couple_noise_1',
    'Hlas z kupé',
    [
      '*vrz, vrz* — „To je jen jóga! Hluboké… protahování!“',
      '*creak, creak* — “It is just yoga! Deep… stretching!”',
    ],
    [
      off('Prosím o klid, vlak není hotel.', 'Quiet please, a train is not a hotel.', {
        chaos: -5,
        sanity: -2,
        anger: 15,
      }),
      sar('Jóga? Pozice „Dopravní špička“ zřejmě.', 'Yoga? The “Rush Hour” pose, I suppose.', {
        chaos: -6,
        sanity: 3,
      }),
      emp(
        'Gratuluju ke kondici. Zavřete aspoň závěs, venku jsou lidé.',
        'Congratulations on your fitness. At least close the curtain, people are outside.',
        { chaos: -8, sanity: -2 },
      ),
    ],
    true,
  ),
];
