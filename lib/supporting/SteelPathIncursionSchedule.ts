/**
 * Deterministic Steel Path incursion schedule, reproduced from the client.
 *
 * Reverse-engineered by Tong317 (https://github.com/1499501762) from the
 * Warframe client Lua (HardModeDaily.lua GenerateMissions) and its C++ RNG
 * bindings. Reproduces the bundled schedule for every one of the 3309 days
 * from 2026-12-10 to 2035-12-31 (6 Origin System nodes + the Tau daily node)
 * and the older 1337-day community table.
 *
 *   seed = day * 86400 - 0x40048680
 *   rng : state = (state * 0x5851F42D4C957F2D + 0x14057B7EF767814F) mod 2^64
 *         randomInt(lo, hi) = lo + (((state >> 32) & 0x3FFFFFFF) % (hi - lo + 1))
 *
 * The five normal nodes come from shuffling the 18 star-chart regions and
 * then each region's node list. The sixth is the special Deimos/Zariman pick,
 * and the seventh (Tau) shuffles the two Tau region groups and the chosen
 * group's nodes.
 */

import { BASE, SRng, shuffle } from './ClientRng';

/**
 * Star-chart region order used by the client (ExportRegions order).
 */
const INCURSION_REGION_ORDER = [
  'Mercury',
  'Venus',
  'Earth',
  'Mars',
  'Jupiter',
  'Saturn',
  'Uranus',
  'Neptune',
  'Pluto',
  'Ceres',
  'Eris',
  'Sedna',
  'Europa',
  'Void',
  'Phobos',
  'SolarMapDeimosName',
  'Moon',
  'Fortress',
];

/**
 * Eligible incursion nodes per region.
 */
const INCURSION_POOLS: Record<string, string[]> = {
  Mercury: [
    'SolNode94',
    'SolNode130',
    'SolNode119',
    'SolNode12',
    'SolNode103',
    'SolNode28',
    'SolNode108',
    'SolNode223',
    'SolNode224',
    'SolNode225',
    'SolNode226',
  ],
  Venus: [
    'SolNode123',
    'SolNode61',
    'SolNode2',
    'SolNode23',
    'SolNode128',
    'SolNode109',
    'SolNode104',
    'SolNode66',
    'ClanNode1',
    'SolNode107',
    'SolNode22',
    'SolNode101',
    'ClanNode0',
    'SolNode902',
  ],
  Earth: [
    'SolNode63',
    'SolNode27',
    'SolNode79',
    'SolNode39',
    'SolNode15',
    'SolNode26',
    'SolNode89',
    'SolNode85',
    'SolNode59',
    'SolNode75',
    'SolNode24',
    'ClanNode2',
    'SolNode903',
    'ClanNode3',
    'SolNode451',
  ],
  Mars: [
    'SolNode30',
    'SolNode113',
    'SolNode46',
    'SolNode68',
    'SolNode58',
    'SolNode106',
    'SolNode41',
    'SolNode14',
    'SolNode16',
    'SolNode45',
    'SolNode36',
    'ClanNode8',
    'SolNode99',
    'SolNode65',
    'ClanNode9',
    'SolNode11',
    'SolNode904',
    'SolNode450',
  ],
  Jupiter: [
    'SolNode87',
    'SolNode88',
    'SolNode97',
    'SolNode126',
    'SolNode125',
    'SolNode100',
    'SolNode10',
    'SolNode25',
    'SolNode121',
    'SolNode53',
    'SolNode74',
    'SolNode740',
    'ClanNode4',
    'SolNode73',
    'SolNode905',
    'ClanNode5',
  ],
  Saturn: [
    'SolNode42',
    'SolNode19',
    'SolNode96',
    'SolNode67',
    'SolNode93',
    'SolNode32',
    'SolNode18',
    'SolNode20',
    'SolNode70',
    'SolNode31',
    'SolNode50',
    'SolNode82',
    'SolNode906',
    'ClanNode13',
    'ClanNode12',
  ],
  Uranus: [
    'SolNode33',
    'SolNode105',
    'SolNode64',
    'SolNode69',
    'SolNode83',
    'SolNode98',
    'SolNode9',
    'SolNode60',
    'SolNode114',
    'ClanNode16',
    'SolNode34',
    'SolNode122',
    'SolNode907',
    'ClanNode17',
    'SolNode723',
  ],
  Neptune: [
    'SolNode49',
    'SolNode1',
    'SolNode17',
    'SolNode78',
    'SolNode6',
    'SolNode57',
    'SolNode62',
    'SolNode908',
    'SolNode127',
    'SolNode118',
    'SolNode84',
    'ClanNode20',
    'ClanNode21',
  ],
  Pluto: [
    'SolNode4',
    'SolNode72',
    'SolNode48',
    'SolNode21',
    'SolNode76',
    'SolNode51',
    'SolNode38',
    'SolNode56',
    'SolNode43',
    'SolNode81',
    'ClanNode24',
    'SolNode102',
    'ClanNode25',
  ],
  Ceres: [
    'SolNode131',
    'SolNode135',
    'SolNode132',
    'SolNode139',
    'SolNode141',
    'SolNode137',
    'SolNode140',
    'SolNode138',
    'SolNode144',
    'SolNode149',
    'SolNode147',
    'SolNode146',
    'ClanNode23',
    'ClanNode22',
  ],
  Eris: [
    'SolNode153',
    'SolNode164',
    'SolNode162',
    'SolNode171',
    'SolNode167',
    'SolNode166',
    'SolNode173',
    'ClanNode18',
    'SolNode172',
    'ClanNode19',
    'SolNode175',
  ],
  Sedna: [
    'SolNode177',
    'SolNode184',
    'SolNode181',
    'SolNode185',
    'SolNode187',
    'SolNode191',
    'SolNode188',
    'SolNode189',
    'SolNode193',
    'SolNode196',
    'SolNode195',
    'ClanNode14',
    'ClanNode15',
  ],
  Europa: [
    'SolNode203',
    'SolNode204',
    'SolNode209',
    'SolNode210',
    'SolNode205',
    'SolNode216',
    'SolNode214',
    'SolNode211',
    'SolNode215',
    'SolNode212',
    'SolNode217',
    'ClanNode6',
    'SolNode220',
    'ClanNode7',
  ],
  Void: [
    'SolNode400',
    'SolNode401',
    'SolNode402',
    'SolNode403',
    'SolNode404',
    'SolNode405',
    'SolNode406',
    'SolNode407',
    'SolNode408',
    'SolNode409',
    'SolNode410',
    'SolNode411',
    'SolNode412',
  ],
  Phobos: [
    'SettlementNode1',
    'SettlementNode3',
    'SettlementNode2',
    'SettlementNode12',
    'SettlementNode10',
    'SettlementNode15',
    'SettlementNode11',
    'SettlementNode14',
    'ClanNode10',
    'SettlementNode20',
    'ClanNode11',
  ],
  SolarMapDeimosName: [
    'SolNode706',
    'SolNode707',
    'SolNode708',
    'SolNode709',
    'SolNode710',
    'SolNode711',
    'SolNode712',
  ],
  Moon: [
    'SolNode300',
    'SolNode306',
    'SolNode302',
    'SolNode305',
    'SolNode304',
    'SolNode301',
    'SolNode307',
    'SolNode308',
  ],
  Fortress: [
    'SolNode741',
    'SolNode742',
    'SolNode743',
    'SolNode745',
    'SolNode746',
    'SolNode747',
    'SolNode748',
  ],
};

/**
 * Special (Deimos / Zariman) node groups; one node is picked from one group.
 */
const INCURSION_SPECIAL_GROUPS: Record<string, string[]> = {
  SolarMapDeimosName: [
    'SolNode715',
    'SolNode716',
    'SolNode717',
    'SolNode718',
    'SolNode721',
  ],
  ZarimanRegionName: ['SolNode230', 'SolNode231', 'SolNode232', 'SolNode235'],
};

const INCURSION_SPECIAL_ORDER = ['SolarMapDeimosName', 'ZarimanRegionName'];

const TAU_FORNAX_NODES = [
  'TauNode102',
  'TauNode104',
  'TauNode112',
  'TauNode124',
  'TauNode113',
  'TauNode122',
  'TauNode125',
  'TauNode120',
  'TauNode121',
  'TauNode123',
  'TauNode103',
  'TauNode105',
];

const TAU_PERITA_NODES = [
  'TauNode151',
  'TauNode152',
  'TauNode153',
  'TauNode154',
  'TauNode155',
  'TauNode156',
];

/**
 * The date of a UTC day, as a day index since the Unix epoch.
 */
function utcDay(date: Date): number {
  return Math.floor(date.getTime() / 86_400_000);
}

/**
 * Generate the daily Steel Path incursion for a UTC day index.
 * Returns the six Origin System nodes in pick order plus the Tau daily node.
 */
export function generateDailyIncursion(day: number): {
  nodes: string[];
  tauNode: string;
} {
  const rng = new SRng(BigInt(day) * 86_400n - BASE);

  const regions = shuffle([...INCURSION_REGION_ORDER], rng);
  const nodes: string[] = [];
  for (const region of regions) {
    const regionNodes = shuffle([...INCURSION_POOLS[region]], rng);
    nodes.push(regionNodes[0]);
    if (nodes.length >= 5) break;
  }

  const groups = INCURSION_SPECIAL_ORDER.map((region) => [
    ...INCURSION_SPECIAL_GROUPS[region],
  ]);
  shuffle(groups, rng);
  shuffle(groups[0], rng);
  nodes.push(groups[0][0]);

  const tauGroups = [[...TAU_FORNAX_NODES], [...TAU_PERITA_NODES]];
  shuffle(tauGroups, rng);
  shuffle(tauGroups[0], rng);

  return { nodes, tauNode: tauGroups[0][0] };
}

/**
 * The six Origin System Steel Path incursion nodes for a given date (UTC day).
 */
export function steelPathIncursionNodes(date: Date = new Date()): string[] {
  return generateDailyIncursion(utcDay(date)).nodes;
}

/**
 * The Tau system daily incursion node for a given date (UTC day).
 */
export function tauDailyIncursionNode(date: Date = new Date()): string {
  return generateDailyIncursion(utcDay(date)).tauNode;
}
