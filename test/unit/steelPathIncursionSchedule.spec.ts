import * as chai from 'chai';

import {
  generateDailyIncursion,
  steelPathIncursionNodes,
  tauDailyIncursionNode,
} from '@/supporting';

const expect = chai.expect;

const dayIndex = (iso: string) => Math.floor(Date.parse(iso) / 86_400_000);

describe('Steel Path incursion schedule', () => {
  it('reproduces the 2026-12-15 incursion', () => {
    const result = generateDailyIncursion(dayIndex('2026-12-15T00:00:00Z'));

    expect(result.nodes).to.deep.equal([
      'SolNode748',
      'SolNode196',
      'SolNode130',
      'SettlementNode1',
      'ClanNode24',
      'SolNode716',
    ]);
    expect(result.tauNode).to.equal('TauNode125');
  });

  it('reproduces the 2026-12-16 incursion', () => {
    const result = generateDailyIncursion(dayIndex('2026-12-16T00:00:00Z'));

    expect(result.nodes).to.deep.equal([
      'SolNode184',
      'SolNode706',
      'SolNode14',
      'SolNode62',
      'SolNode306',
      'SolNode235',
    ]);
    expect(result.tauNode).to.equal('TauNode156');
  });

  it('uses the UTC day for the date helpers', () => {
    expect(
      steelPathIncursionNodes(new Date('2026-12-16T23:59:59Z'))
    ).to.deep.equal([
      'SolNode184',
      'SolNode706',
      'SolNode14',
      'SolNode62',
      'SolNode306',
      'SolNode235',
    ]);
    expect(tauDailyIncursionNode(new Date('2026-12-16T23:59:59Z'))).to.equal(
      'TauNode156'
    );
  });
});
