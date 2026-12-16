import * as chai from 'chai';

import { Fissure, type RawFissure } from '@/models';

const expect = chai.expect;

const rawFissure = {
  _id: { $id: 'fissure-test' },
  Node: 'SolNode20',
  MissionType: 'MT_EXTERMINATION',
  Modifier: 'VoidT1',
  ActiveMissionTier: '',
  Activation: { $date: { $numberLong: '1767225600000' } },
  Expiry: { $date: { $numberLong: '1767229200000' } },
};

describe('Fissure', () => {
  describe('#constructor()', () => {
    it('should throw TypeError when called with no arguments or an invalid argument', () => {
      expect(() => {
        new Fissure(undefined as unknown as RawFissure);
      }).to.throw(TypeError);
      expect(() => {
        new Fissure({} as unknown as RawFissure);
      }).to.throw(TypeError);
    });

    it('should expose the region and flag Tau fissures', () => {
      const tau = new Fissure({ ...rawFissure, Region: 27 } as RawFissure, {
        locale: 'en',
      });
      expect(tau.region).to.equal(27);
      expect(tau.isTau).to.equal(true);

      const origin = new Fissure({ ...rawFissure, Region: 6 } as RawFissure, {
        locale: 'en',
      });
      expect(origin.region).to.equal(6);
      expect(origin.isTau).to.equal(false);
    });

    it('should leave the region unset when the raw entry has none', () => {
      const storm = new Fissure(rawFissure as RawFissure, { locale: 'en' });
      expect(storm.region).to.be.undefined;
      expect(storm.isTau).to.equal(false);
    });
  });
});
