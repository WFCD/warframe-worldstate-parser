import { Type } from 'class-transformer';
import { IsArray, IsDate, IsObject, IsString } from 'class-validator';
import type { Locale } from 'warframe-worldstate-data';
import type { SteelPathOffering } from 'warframe-worldstate-data/types';
import {
  steelPath,
  timeDeltaToString,
} from 'warframe-worldstate-data/utilities';

import { steelPathIncursionNodes, tauDailyIncursionNode } from '@/supporting';

const monday = 1;

/**
 * Gets the first day of the week
 */
function getFirstDayOfWeek(): Date {
  const resultDate = new Date();
  /* istanbul ignore next */
  const offset =
    resultDate.getUTCDay() === 0 ? 6 : resultDate.getUTCDay() - monday;
  resultDate.setUTCDate(resultDate.getUTCDate() - offset);
  resultDate.setUTCHours(0);
  resultDate.setUTCMinutes(0);
  resultDate.setUTCSeconds(0);
  resultDate.setUTCMilliseconds(0);
  return resultDate;
}

/**
 * Get the last day of the week
 */
function getLastDayOfWeek(): Date {
  const last = new Date(getFirstDayOfWeek());
  last.setUTCDate(last.getUTCDate() + 6);
  last.setUTCHours(23);
  last.setUTCMinutes(59);
  last.setUTCSeconds(59);
  last.setUTCMilliseconds(0);
  return last;
}

/**
 * When was the start of the day
 */
function getStartOfDay(): Date {
  const today = new Date();
  today.setUTCHours(0);
  today.setUTCMinutes(0);
  today.setUTCSeconds(0);
  today.setUTCMilliseconds(0);
  return today;
}

/**
 * When was the end of the day
 */
function getEndOfDay(): Date {
  const last = new Date();
  last.setUTCHours(23);
  last.setUTCMinutes(59);
  last.setUTCSeconds(59);
  last.setUTCMilliseconds(0);
  return last;
}

/**
 *  General data pertaining to incursions
 */
export interface Incursion {
  /**
   * Identifier for steel path incursion based on start of day.
   */
  id: string;
  /**
   * when the current incursions became active
   */
  activation: Date;
  /**
   * when the current incursions become inactive
   */
  expiry: Date;
  /**
   * The six Origin System incursion node keys for the current UTC day.
   */
  nodes: string[];
  /**
   * The Tau system daily incursion node key for the current UTC day.
   */
  tauNode: string;
}

/**
 * Start of Steel Path cycle calculations
 */
const start: Date = new Date('2020-11-16T00:00:00.000Z');

export class SteelPathOfferings {
  /**
   * Current week's steel path reward
   */
  @IsObject()
  currentReward: SteelPathOffering;

  /**
   * When the current rotation started
   */
  @IsDate()
  @Type(() => Date)
  activation: Date;

  /**
   * When the current rotation ends
   */
  @IsDate()
  @Type(() => Date)
  expiry: Date;

  /**
   * Time remaining string
   */
  @IsString()
  remaining: string;

  /**
   * Full rotation of steel path rewards
   */
  @IsArray()
  rotation: SteelPathOffering[];

  /**
   * Evergreen steel path rewards
   */
  @IsArray()
  evergreens: SteelPathOffering[];

  /**
   * Steel path incursion information
   */
  @IsObject()
  incursions: Incursion;

  constructor({ locale }: { locale: Locale }) {
    const now = new Date();
    const sSinceStart = (now.getTime() - start.getTime()) / 1000;
    const eightWeeks = 4838400;
    const sevenDays = 604800;

    const ind = Math.floor((sSinceStart % eightWeeks) / sevenDays);

    this.currentReward = steelPath(locale).rotation[ind];

    this.activation = getFirstDayOfWeek();

    this.expiry = getLastDayOfWeek();

    this.remaining = timeDeltaToString(this.expiry.getTime() - now.getTime());

    this.rotation = steelPath(locale).rotation;
    this.evergreens = steelPath(locale).evergreen;

    this.incursions = {
      id: `spi:${getStartOfDay().getTime()}`,
      activation: getStartOfDay(),
      expiry: getEndOfDay(),
      nodes: steelPathIncursionNodes(now),
      tauNode: tauDailyIncursionNode(now),
    };
  }
}
