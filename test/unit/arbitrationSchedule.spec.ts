import * as chai from 'chai';

import { arbitrationNodeForTime } from '@/supporting';

const expect = chai.expect;

describe('Arbitration schedule', () => {
  it('reproduces known hours of the regular branch', () => {
    expect(arbitrationNodeForTime(new Date('2026-12-16T00:05:00Z'))).to.equal(
      'ClanNode0'
    );
    expect(arbitrationNodeForTime(new Date('2026-12-15T23:30:00Z'))).to.equal(
      'SolNode17'
    );
  });

  it('reproduces the periodic six-node branch', () => {
    expect(arbitrationNodeForTime(new Date('2025-01-02T01:00:00Z'))).to.equal(
      'SolNode309'
    );
  });

  it('uses the hour containing the supplied time', () => {
    expect(arbitrationNodeForTime(new Date('2026-12-16T00:59:59Z'))).to.equal(
      'ClanNode0'
    );
    expect(
      arbitrationNodeForTime(new Date('2026-12-16T01:00:00Z'))
    ).to.not.equal('ClanNode0');
  });
});
