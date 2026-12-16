import { createHash } from 'node:crypto';

import { Type } from 'class-transformer';
import {
  IsArray,
  IsDate,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import wsData from 'warframe-worldstate-data';
import {
  node,
  nodeMissionType,
  parseDate,
} from 'warframe-worldstate-data/utilities';

import {
  Alert,
  Archimedea,
  type BaseContentObject,
  Calendar,
  CambionCycle,
  CetusCycle,
  ClanInitiativeRewards,
  ConclaveChallenge,
  ConstructionProgress,
  DailyDeal,
  DarkSector,
  Descendia,
  DuviriCycle,
  EarthCycle,
  Fissure,
  FlashSale,
  GlobalUpgrade,
  Invasion,
  type Kinepage,
  Kuva,
  type LibraryInfo,
  News,
  Nightwave,
  PersistentEnemy,
  type RawAlert,
  type RawArchimedea,
  type RawCalender,
  type RawChallenge,
  type RawDailyDeal,
  type RawDarkSector,
  type RawDescent,
  type RawFissure,
  type RawFlashSale,
  type RawGlobalUpgrade,
  type RawInvasion,
  type RawNews,
  type RawNightwave,
  type RawPersistentEnemy,
  type RawSortie,
  type RawSyndicateMission,
  type RawVoidTrader,
  type RawWeeklyChallenge,
  type RawWorldEvent,
  type SentientOutpost,
  Simaris,
  Sortie,
  SteelPathOfferings,
  SyndicateMission,
  Tmp,
  VallisCycle,
  VoidTrader,
  WeeklyChallenge,
  type WeeklyVaultBonusReward,
  WorldEvent,
  type WorldStateObject,
  ZarimanCycle,
} from '@/models';
import {
  arbitrationNodeForTime,
  type Dependency,
  DuviriChoice,
  ExternalMission,
  type RawChoice,
} from '@/supporting';

const { sortie } = wsData;

const safeArray = <T>(arr: T[] | undefined) => (arr ?? []) as T[];
const safeObj = <T>(obj: T | undefined) => (obj ?? {}) as T;

/**
 * Default Dependency object
 * @type {Dependency}
 */
const defaultDeps: Dependency = {
  sortieData: sortie,
  locale: 'en',
  logger: console,
};

/**
 * Build the current Arbitration mission from the client's hourly schedule, used
 * when no external Kuvalog data was provided.
 */
const generatedArbitration = (
  locale: Dependency['locale']
): ExternalMission => {
  const now = new Date();
  const hourMs = 3_600_000;
  const hourStart = Math.floor(now.getTime() / hourMs) * hourMs;
  const hourEnd = hourStart + hourMs;
  const nodeKey = arbitrationNodeForTime(now);

  return {
    id: createHash('sha256')
      .update(`${nodeKey}:${hourStart}`, 'utf8')
      .digest('hex'),
    activation: new Date(hourStart),
    expiry: new Date(hourEnd),
    node: node(nodeKey, locale),
    nodeKey,
    type: nodeMissionType(nodeKey, locale),
    typeKey: nodeMissionType(nodeKey, 'en'),
    archwing: false,
    sharkwing: false,
    expired: false,
  };
};

/**
 *
 * @param ParserClass class for parsing data
 * @param dataArray array of raw data
 * @param deps shared dependency object
 * @param uniqueField field to treat as unique
 * @returns  array of parsed objects
 */
export function parseArray<T, D extends BaseContentObject>(
  // Not all instances of T extend WorldStateObject
  ParserClass: new (data: D, deps: Dependency) => T,
  dataArray: Array<D>,
  deps: Dependency,
  uniqueField?: keyof T
): T[] {
  const arr = (dataArray || []).map((d) => new ParserClass(d, deps));
  if (uniqueField) {
    const utemp: Record<string, T> = {};
    // biome-ignore lint/suspicious/noExplicitAny: There's a safety net for these any
    arr.sort((a: any, b: any) => (a.id || '').localeCompare(b.id || ''));
    arr.forEach((obj) => {
      const key = String(obj[uniqueField]);
      utemp[key] = obj;
    });
    // biome-ignore lint/suspicious/noExplicitAny: See line 75
    return Array.from(arr).filter((obj: any) => {
      if (obj?.active && typeof obj.active !== 'undefined') return obj.active;
      return true;
    });
  }
  return arr;
}

/**
 * Parse array of objects that requires async parsing
 * @param ParserClass class for parsing data - must expose a static build method
 * @param dataArray array of raw data
 * @param deps shared dependency object
 * @param uniqueField field to treat as unique
 * @returns array of parsed objects
 */
export async function parseAsyncArray<
  T extends WorldStateObject,
  D extends BaseContentObject,
>(
  ParserClass: { build: (data: D, deps: Dependency) => Promise<T> },
  dataArray: Array<D>,
  deps: Dependency,
  uniqueField?: keyof T
): Promise<T[]> {
  const arr = [];
  for await (const d of dataArray ?? []) {
    arr.push(await ParserClass.build(d, deps));
  }
  if (uniqueField) {
    const utemp: Record<string, T> = {};
    arr.sort((a, b) => (a.id ?? '').localeCompare(b.id ?? ''));
    arr.forEach((obj) => {
      const key = String(obj[uniqueField]);
      utemp[key] = obj;
    });
    return Array.from(arr).filter((obj) => {
      if (obj?.active && typeof obj.active !== 'undefined') return obj.active;
      return true;
    });
  }
  return arr;
}

export interface InitialWorldState {
  Time: number;
  BuildLabel: string;
  Events: RawNews[];
  Goals: RawWorldEvent[];
  Alerts: RawAlert[];
  Sorties: RawSortie[];
  LiteSorties: RawSortie[];
  SyndicateMissions: RawSyndicateMission[];
  ActiveMissions: RawFissure[];
  VoidStorms: RawFissure[];
  GlobalUpgrades: RawGlobalUpgrade[];
  FlashSales: RawFlashSale[];
  Invasions: RawInvasion[];
  BadlandNodes: RawDarkSector[];
  VoidTraders: RawVoidTrader[];
  DailyDeals: RawDailyDeal[];
  LibraryInfo?: LibraryInfo;
  PVPChallengeInstances: RawChallenge[];
  PersistentEnemies: RawPersistentEnemy[];
  WeeklyChallenges?: RawWeeklyChallenge;
  ProjectPct: number[];
  SeasonInfo: RawNightwave;
  PrimeVaultTraders: RawVoidTrader[];
  EndlessXpSchedule: Array<{ CategoryChoices: RawChoice[] }>;
  KnownCalendarSeasons: RawCalender[];
  Conquests: RawArchimedea[];
  Descents?: RawDescent[];
  WeeklyVaultBonusRewards: WeeklyVaultBonusReward[];
  Tmp: string;
}

/**
 * Parses Warframe Worldstate JSON
 */
export class WorldState {
  /**
   * The date and time at which the World State was generated
   */
  @IsDate()
  @Type(() => Date)
  timestamp: Date;

  /**
   * Current Warframe version
   */
  @IsString()
  buildLabel: string;

  /**
   * The in-game news
   */
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => News)
  news: News[];

  /**
   * The current events
   */
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WorldEvent)
  events: WorldEvent[];

  /**
   * The current alerts
   */
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => Alert)
  alerts: Alert[];

  /**
   * The current sortie
   */
  @ValidateNested()
  @Type(() => Sortie)
  sortie: Sortie;

  /**
   * The current syndicate missions
   */
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SyndicateMission)
  syndicateMissions: SyndicateMission[];

  /**
   * The current fissures: 'ActiveMissions' & 'VoidStorms'
   */
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => Fissure)
  fissures: Fissure[];

  /**
   * The current global upgrades
   */
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GlobalUpgrade)
  globalUpgrades: GlobalUpgrade[];

  /**
   * The current flash sales
   */
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FlashSale)
  flashSales: FlashSale[];

  /**
   * The current invasions
   */
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => Invasion)
  invasions: Invasion[];

  /**
   * The state of the dark sectors
   */
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DarkSector)
  darkSectors: DarkSector[];

  /**
   * The state of all Void Traders
   */
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VoidTrader)
  voidTraders: VoidTrader[];

  /**
   * The first entry for voidTraders
   * @deprecated
   */
  @ValidateNested()
  @Type(() => VoidTrader)
  voidTrader: VoidTrader;

  /**
   * The current daily deals
   */
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DailyDeal)
  dailyDeals: DailyDeal[];

  /**
   * The state of the sanctuary synthesis targets
   */
  @ValidateNested()
  @Type(() => Simaris)
  simaris: Simaris;

  /**
   * The current conclave challenges
   */
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ConclaveChallenge)
  conclaveChallenges: ConclaveChallenge[];

  /**
   * The currently active persistent enemies
   */
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PersistentEnemy)
  persistentEnemies: PersistentEnemy[];

  /**
   * The current earth cycle
   */
  @ValidateNested()
  @Type(() => EarthCycle)
  earthCycle: EarthCycle;

  /**
   * The current Cetus cycle
   */
  @ValidateNested()
  @Type(() => CetusCycle)
  cetusCycle: CetusCycle;

  /**
   * Cambion Drift Cycle
   */
  @ValidateNested()
  @Type(() => CambionCycle)
  cambionCycle: CambionCycle;

  /**
   * The current Zariman cycle based off current time
   */
  @ValidateNested()
  @Type(() => ZarimanCycle)
  zarimanCycle: ZarimanCycle;

  /**
   * Midrath cycle (soulframe)
   * Game seems to desync while you play and appearntly it changes between updates.
   */
  // midrathCycle: MidrathCycle;

  /**
   * Weekly challenges
   */
  @IsOptional()
  @ValidateNested()
  @Type(() => WeeklyChallenge)
  weeklyChallenges?: WeeklyChallenge;

  /**
   * The Current construction progress for Fomorians/Razorback/etc.
   */
  @ValidateNested()
  @Type(() => ConstructionProgress)
  constructionProgress: ConstructionProgress;

  /**
   * The current Orb Vallis cycle state
   */
  @ValidateNested()
  @Type(() => VallisCycle)
  vallisCycle: VallisCycle;

  /**
   * The current nightwave season
   */
  @IsOptional()
  @ValidateNested()
  @Type(() => Nightwave)
  nightwave?: Nightwave;

  /**
   * Kuva missions array
   */
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ExternalMission)
  kuva?: ExternalMission[];

  /**
   * Arbitration mission
   */
  @IsOptional()
  @ValidateNested()
  @Type(() => ExternalMission)
  arbitration?: ExternalMission;

  /**
   * Current sentient outposts
   */
  sentientOutposts: SentientOutpost;

  /**
   * Steel path offering rotation
   */
  @ValidateNested()
  @Type(() => SteelPathOfferings)
  steelPath: SteelPathOfferings;

  /**
   * The current prime resurgence
   */
  @ValidateNested()
  @Type(() => VoidTrader)
  vaultTrader: VoidTrader;

  /**
   * The current archon hunt
   */
  @ValidateNested()
  @Type(() => Sortie)
  archonHunt: Sortie;

  /**
   * Current Duviri circuit choices
   */
  @ValidateNested()
  @Type(() => DuviriCycle)
  duviriCycle: DuviriCycle;

  /**
   * Current kinepage message
   */
  kinepage: Kinepage;

  /**
   * The current Archimedea missions and modifiers
   */
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => Archimedea)
  archimedeas: Archimedea[];

  /**
   * Current week's Descendia rotation (first Descents entry)
   */
  @IsOptional()
  @ValidateNested()
  @Type(() => Descendia)
  descendia?: Descendia;

  /**
   * The current calendar for 1999
   */
  @ValidateNested()
  @Type(() => Calendar)
  calendar: Calendar;

  /**
   * Faceoff bonus current state
   */
  faceoffBonus?: { activation: Date; expiry: Date; next: Date };

  /**
   * Warframe's annual Quest to Conquer Cancer donation count and next tier goal
   */
  questToConquerCancer?: { count: number; goal: number };

  /**
   * The current week's clan initiative rewards
   */
  @ValidateNested()
  @Type(() => ClanInitiativeRewards)
  clanWeeklyInitiative?: ClanInitiativeRewards;

  /**
   * Generates the worldstate json as a string into usable objects
   */
  static async build(
    json: string,
    deps: Dependency = defaultDeps
  ): Promise<WorldState> {
    if (typeof json !== 'string') {
      throw new TypeError(
        `json needs to be a string, provided ${typeof json} : ${JSON.stringify(json)}`
      );
    }

    const data = JSON.parse(json);
    const ws = new WorldState(data, deps);

    ws.events = await parseAsyncArray<WorldEvent, RawWorldEvent>(
      WorldEvent,
      data.Goals,
      deps
    );
    ws.syndicateMissions = await parseAsyncArray<
      SyndicateMission,
      RawSyndicateMission
    >(SyndicateMission, data.SyndicateMissions, deps, 'syndicate');

    return ws;
  }

  /**
   * @param data The worldstate JSON string
   * @param deps The options object
   */
  constructor(data: InitialWorldState, deps: Dependency = defaultDeps) {
    deps = {
      ...defaultDeps,
      ...deps,
    };

    this.timestamp = new Date(data.Time * 1000);

    this.buildLabel = data.BuildLabel;

    this.news = parseArray(
      News,
      safeArray<RawNews>(data.Events).filter(
        (e) =>
          typeof e.Messages.find((msg) => msg.LanguageCode === deps.locale) !==
          'undefined'
      ),
      deps
    );

    this.events = [];

    this.alerts = parseArray(Alert, data.Alerts, deps);

    [this.sortie] = parseArray(Sortie, data.Sorties, deps);

    this.syndicateMissions = [];

    this.fissures = parseArray(Fissure, data.ActiveMissions, deps).concat(
      parseArray(Fissure, data.VoidStorms, deps)
    );

    this.globalUpgrades = parseArray(GlobalUpgrade, data.GlobalUpgrades, deps);

    this.flashSales = parseArray(FlashSale, data.FlashSales, deps);

    this.invasions = parseArray(Invasion, data.Invasions, deps);

    this.darkSectors = parseArray(DarkSector, data.BadlandNodes, deps);

    this.voidTraders = parseArray(VoidTrader, data.VoidTraders, deps).sort(
      (a, b) => a.activation!.getTime() - b.activation!.getTime()
    );

    [this.voidTrader] = this.voidTraders;

    this.dailyDeals = parseArray(DailyDeal, data.DailyDeals, deps);

    this.simaris = new Simaris(safeObj(data.LibraryInfo), deps);

    this.conclaveChallenges = parseArray(
      ConclaveChallenge,
      data.PVPChallengeInstances,
      deps
    );

    this.persistentEnemies = parseArray(
      PersistentEnemy,
      data.PersistentEnemies,
      deps
    );

    this.earthCycle = new EarthCycle();

    // bounties are 2.5 hours regardless of faction, so this can be reused
    const cetusSynd = safeArray<RawSyndicateMission>(
      data.SyndicateMissions
    ).filter((syndicate) => syndicate.Tag === 'CetusSyndicate');
    const bountyEnd = parseDate(
      cetusSynd.length > 0 ? cetusSynd[0].Expiry : { $date: { $numberLong: 0 } }
    );

    this.cetusCycle = new CetusCycle(bountyEnd);

    this.cambionCycle = new CambionCycle(this.cetusCycle);

    this.zarimanCycle = new ZarimanCycle(bountyEnd);

    // this.midrathCycle = new MidrathCycle();

    this.weeklyChallenges = data.WeeklyChallenges
      ? new WeeklyChallenge(data.WeeklyChallenges)
      : undefined;

    this.constructionProgress = new ConstructionProgress(data.ProjectPct);

    this.vallisCycle = new VallisCycle();

    if (data.SeasonInfo) {
      this.nightwave = new Nightwave(data.SeasonInfo, deps);
    }

    const externalMissions = new Kuva(deps);

    ({ kuva: this.kuva, arbitration: this.arbitration } = externalMissions);

    if (!this.arbitration || !Object.keys(this.arbitration).length) {
      this.arbitration = generatedArbitration(deps.locale);
    }

    this.steelPath = new SteelPathOfferings(deps);

    [this.vaultTrader] = parseArray(VoidTrader, data.PrimeVaultTraders, {
      ...deps,
      character: 'Varzia',
    });

    [this.archonHunt] = parseArray(Sortie, data.LiteSorties, deps);

    const rawChoices = safeArray<RawChoice>(
      data.EndlessXpSchedule?.[0]?.CategoryChoices
    );
    const choices = parseArray(DuviriChoice, rawChoices, deps);
    this.duviriCycle = new DuviriCycle(choices);

    [this.calendar] = parseArray(Calendar, data.KnownCalendarSeasons, deps);

    this.archimedeas = parseArray(Archimedea, data.Conquests, deps);

    this.descendia = parseArray(
      Descendia,
      safeArray<RawDescent>(data.Descents),
      deps
    )[0];

    ({
      kinepage: this.kinepage,
      sentientOutposts: this.sentientOutposts,
      faceoffBonus: this.faceoffBonus,
      questToConquerCancer: this.questToConquerCancer,
    } = new Tmp(data.Tmp, deps));

    const clanWeeklyInitiative = parseArray(
      ClanInitiativeRewards,
      data.WeeklyVaultBonusRewards,
      deps
    );

    this.clanWeeklyInitiative = clanWeeklyInitiative?.[0];
  }
}

export default async (json: string, deps: Dependency) =>
  WorldState.build(json, deps);
