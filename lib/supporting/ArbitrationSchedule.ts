/**
 * Deterministic Arbitration (Elite Alert) schedule, reproduced from the client.
 *
 * Reverse-engineered by Tong317 (https://github.com/1499501762) from the
 * Warframe client Lua (Background.lua, the EliteAlert generator) and its C++
 * RNG bindings. Reproduces the 44056-hour community schedule (2024-10-02 to
 * 2029-10-12) and the 87649 hours generated from 2025-12-31 to 2035-12-31.
 *
 *   hour = floor(time / 3600);  seed = hour * 3600 - 0x40048680
 *   if (hour + 23) % 37 == 0:
 *     shuffle the six fixed EliteAlert nodes -> first
 *   else:
 *     shuffle the allowed region ids -> first region
 *     shuffle that region's eligible nodes -> first
 */

import { BASE, SRng, shuffle } from './ClientRng';

/**
 * Region ids eligible as Arbitration locations.
 */
const ALLOWED_REGIONS = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 17,
];

/**
 * The fixed node list used for the periodic ((hour + 23) % 37 == 0) branch.
 */
const SPECIAL_NODES = [
  'SolNode718',
  'SolNode232',
  'SolNode233',
  'SolNode230',
  'SolNode719',
  'SolNode309',
];

/**
 * Eligible node order per region id (as stored by the client).
 */
const SECTOR_ORDER: Record<number, string[]> = {
  0: ['SolNode94', 'SolNode130', 'SolNode224'],
  1: [
    'SolNode123',
    'SolNode23',
    'ClanNode1',
    'SolNode22',
    'SolNode101',
    'ClanNode0',
  ],
  2: ['SolNode39', 'SolNode26', 'SolNode85', 'ClanNode2', 'ClanNode3'],
  3: [
    'SolNode30',
    'SolNode46',
    'SolNode106',
    'SolNode16',
    'ClanNode8',
    'ClanNode9',
    'SolNode450',
  ],
  4: [
    'SolNode87',
    'SolNode125',
    'SolNode100',
    'SolNode25',
    'ClanNode4',
    'ClanNode5',
  ],
  5: ['SolNode42', 'SolNode96', 'SolNode18', 'ClanNode13', 'ClanNode12'],
  6: ['SolNode64', 'ClanNode16', 'SolNode122', 'ClanNode17'],
  7: ['SolNode17', 'SolNode6', 'SolNode118', 'ClanNode20', 'ClanNode21'],
  8: ['SolNode72', 'SolNode43', 'SolNode81', 'ClanNode24', 'ClanNode25'],
  9: ['SolNode149', 'SolNode147', 'SolNode146', 'ClanNode23', 'ClanNode22'],
  10: [
    'SolNode164',
    'SolNode167',
    'SolNode166',
    'ClanNode18',
    'SolNode172',
    'ClanNode19',
  ],
  11: [
    'SolNode177',
    'SolNode185',
    'SolNode187',
    'SolNode195',
    'ClanNode14',
    'ClanNode15',
  ],
  12: ['SolNode216', 'SolNode211', 'SolNode212', 'ClanNode6', 'ClanNode7'],
  14: ['SolNode402', 'SolNode405', 'SolNode408', 'SolNode409', 'SolNode412'],
  15: ['SettlementNode3', 'SettlementNode11', 'ClanNode10', 'ClanNode11'],
  16: ['SolNode707', 'SolNode711'],
  17: ['SolNode302', 'SolNode305', 'SolNode308'],
};

const HOUR_MS = 3_600_000;
const PERIOD_HOURS = 37;

/**
 * The Arbitration (Elite Alert) node for the hour containing `time`.
 */
export function arbitrationNodeForTime(time: Date = new Date()): string {
  const hour = Math.floor(time.getTime() / HOUR_MS);
  const rng = new SRng(BigInt(hour) * 3600n - BASE);

  if ((hour + 23) % PERIOD_HOURS === 0) {
    return shuffle([...SPECIAL_NODES], rng)[0];
  }

  const regions = shuffle([...ALLOWED_REGIONS], rng);
  const nodes = shuffle([...SECTOR_ORDER[regions[0]]], rng);
  return nodes[0];
}
