import type { HeroPieceRole } from './storyCampaign';

export type CastleZoneId =
  | 'throne'
  | 'treasury'
  | 'armory'
  | 'puzzle_room'
  | 'library'
  | 'history_hall'
  | 'dragon_roost'
  | 'courtyard'
  | 'town_square'
  | 'town_market';

export interface CastleZoneDef {
  id: CastleZoneId;
  floor: 0 | 1 | 2 | 3 | 4; // 0 = outside/town, 1..4 = castle stories!
  label: string;
  shortLabel: string;
  kind: 'castle' | 'outside' | 'town';
  camPos: [number, number, number];
  target: [number, number, number];
  walkPos: [number, number, number];
}

export const CASTLE_ZONES: CastleZoneDef[] = [
  // Floor 1 — Ground Hall
  {
    id: 'throne',
    floor: 1,
    label: 'Floor 1 · Grand Throne Hall',
    shortLabel: 'F1 Throne',
    kind: 'castle',
    camPos: [0, 9.6, 8.8],
    target: [0, 1.8, -5.2],
    walkPos: [0, 0, -3.5],
  },
  {
    id: 'treasury',
    floor: 1,
    label: 'Floor 1 · Royal Treasury Vault',
    shortLabel: 'F1 Vault',
    kind: 'castle',
    camPos: [6.4, 6.2, 4.4],
    target: [12.4, 1.6, -2.5],
    walkPos: [9.4, 0, -2.2],
  },
  {
    id: 'armory',
    floor: 1,
    label: 'Floor 1 · Knight Armory Forge',
    shortLabel: 'F1 Armory',
    kind: 'castle',
    camPos: [5.5, 6.2, 11.4],
    target: [11.6, 1.4, 5.2],
    walkPos: [8.8, 0, 5.2],
  },
  // Floor 2 — Study & Framed Painting Puzzle Room
  {
    id: 'puzzle_room',
    floor: 2,
    label: 'Floor 2 · Puzzle Painting Gallery',
    shortLabel: 'F2 Puzzles',
    kind: 'castle',
    camPos: [0, 10.2, 2.2],
    target: [0, 6.1, -11.5],
    walkPos: [0, 4.6, -9.2],
  },
  {
    id: 'library',
    floor: 2,
    label: 'Floor 2 · Grand Library',
    shortLabel: 'F2 Library',
    kind: 'castle',
    camPos: [-6.8, 10.6, -1.8],
    target: [-12.0, 5.8, -10.4],
    walkPos: [-9.8, 4.6, -9.6],
  },
  // Floor 3 — Hero History & Friendship Hall
  {
    id: 'history_hall',
    floor: 3,
    label: 'Floor 3 · Hall of Hero Histories',
    shortLabel: 'F3 Histories',
    kind: 'castle',
    camPos: [0, 15.2, 2.2],
    target: [0, 10.8, -11.5],
    walkPos: [0, 9.2, -9.2],
  },
  // Floor 4 — Sky Observatory & Dragon Roost (Unlocks War 30!)
  {
    id: 'dragon_roost',
    floor: 4,
    label: 'Floor 4 · Sky Observatory & Dragon Roost',
    shortLabel: 'F4 Dragon',
    kind: 'castle',
    camPos: [11.5, 22.8, 1.5],
    target: [0, 15.6, -10.8],
    walkPos: [0, 13.8, -9.2],
  },
  // Outside & Big Town
  {
    id: 'courtyard',
    floor: 0,
    label: 'Castle Courtyard & Fountain',
    shortLabel: 'Courtyard',
    kind: 'outside',
    camPos: [10.0, 10.2, 27.5],
    target: [0, 1.5, 17.5],
    walkPos: [0, 0, 15.2],
  },
  {
    id: 'town_square',
    floor: 0,
    label: 'Royal Town Square',
    shortLabel: 'Town',
    kind: 'town',
    camPos: [15.5, 12.2, 53.0],
    target: [0, 1.5, 40.5],
    walkPos: [0, 0, 35.5],
  },
  {
    id: 'town_market',
    floor: 0,
    label: 'Market, Windmill & Green',
    shortLabel: 'Market',
    kind: 'town',
    camPos: [-18.5, 11.2, 56.5],
    target: [-6.5, 1.5, 44.5],
    walkPos: [-8.5, 0, 44.0],
  },
];

export interface HeroHistoryEntry {
  role: HeroPieceRole;
  joinedWhen: string;
  originStory: string;
  friendship: string;
  struggle: string;
  accentHex: string;
}

export const HERO_HISTORIES: Record<HeroPieceRole, HeroHistoryEntry> = {
  k: {
    role: 'k',
    joinedWhen: 'Founding Day · War 0',
    originStory: 'Alder inherited a tiny crumbling fort with only five loyal friends and vowed to unite every valley peacefully.',
    friendship: 'Best friends with Bastion since childhood; treats Pip like a brave younger sibling.',
    struggle: 'Carries the heavy fear of losing anyone in battle — he would rather retreat than risk a friend.',
    accentHex: '#e6cd8d',
  },
  q: {
    role: 'q',
    joinedWhen: 'Before War 1 · Crown Guard',
    originStory: 'Aurora traveled across three mountain passes as a royal fencer to defend Alder’s fledgling kingdom.',
    friendship: 'Shares quiet tea with Sora on the 3rd-floor balcony and playfully races Gallant.',
    struggle: 'Struggles with carrying too much responsibility alone instead of leaning on her team.',
    accentHex: '#f472b6',
  },
  r: {
    role: 'r',
    joinedWhen: 'Founding Day · Gatekeeper',
    originStory: 'Bastion was the mason who rebuilt the first castle wall with his bare hands during a winter storm.',
    friendship: 'Bickers loudly with Gallant, yet always jumps in front of danger to shield him.',
    struggle: 'Stubborn about straight lines — finds it hard to bend or adapt when plans change quickly.',
    accentHex: '#fbbf24',
  },
  b: {
    role: 'b',
    joinedWhen: 'Before War 1 · Scrollkeeper',
    originStory: 'Sora discovered the glowing starlight prism buried beneath the old library and taught the squad tactics.',
    friendship: 'Mentors Pip on reading maps and quietly settles fights between Aurora and Bastion.',
    struggle: 'Overthinks every diagonal choice and sometimes forgets to enjoy peaceful moments.',
    accentHex: '#a78bfa',
  },
  n: {
    role: 'n',
    joinedWhen: 'War 1 Eve · The Scout',
    originStory: 'Gallant literally vaulted over the outer courtyard wall on a runaway pony looking for adventure.',
    friendship: 'Cheers up the whole castle with pranks; secretly admires Bastion’s steady courage.',
    struggle: 'Feels embarrassed about rushing ahead too fast and getting caught out of position.',
    accentHex: '#38bdf8',
  },
  p: {
    role: 'p',
    joinedWhen: 'Founding Day · Little Squire',
    originStory: 'Pip wandered in carrying a wooden broom taller than himself and refused to leave until sworn in.',
    friendship: 'Everyone’s favorite — King Alder saves him the seat right beside the war map.',
    struggle: 'Worries about being small, until realizing a single brave step forward can win the whole war.',
    accentHex: '#34d399',
  },
};

export interface RealmTownDef {
  id: number; // 1..12
  name: string;
  region: string;
  unlockWar: number; // 0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55
  biome: 'meadow' | 'river' | 'pine' | 'harbor' | 'dragon' | 'autumn' | 'frost' | 'emerald' | 'starlight' | 'obsidian' | 'capital';
  grassHex: number;
  roofHex: string;
  bannerHex: string;
  skyHex: number;
  worldX: number; // 3D Dragon Continent map position
  worldZ: number;
  tagline: string;
}

export const REALM_TOWNS_12: RealmTownDef[] = [
  { id: 1, name: 'Oakhaven Village', region: 'Western Coast', unlockWar: 0, biome: 'meadow', grassHex: 0x2f4e2f, roofHex: '#855834', bannerHex: '#1c6b4a', skyHex: 0x274059, worldX: -52, worldZ: 28, tagline: 'Warm homeland meadow' },
  { id: 2, name: 'Riverbend Crossing', region: 'Western Coast', unlockWar: 5, biome: 'river', grassHex: 0x2c5439, roofHex: '#9b4232', bannerHex: '#275782', skyHex: 0x234463, worldX: -40, worldZ: 12, tagline: 'Twin mills along the ford' },
  { id: 3, name: 'Sunmeadow Market', region: 'Great Greenwood', unlockWar: 10, biome: 'meadow', grassHex: 0x455a2b, roofHex: '#b45309', bannerHex: '#d97706', skyHex: 0x2e4a66, worldX: -28, worldZ: -10, tagline: 'Golden trade crossroads' },
  { id: 4, name: 'Pinecrest Hold', region: 'Great Greenwood', unlockWar: 15, biome: 'pine', grassHex: 0x224030, roofHex: '#334155', bannerHex: '#0f766e', skyHex: 0x1d344a, worldX: -12, worldZ: -30, tagline: 'Deep timber watchtower' },
  { id: 5, name: 'Saltwind Harbor', region: 'The Valelands', unlockWar: 20, biome: 'harbor', grassHex: 0x2e5348, roofHex: '#1d4ed8', bannerHex: '#38bdf8', skyHex: 0x1e405e, worldX: -44, worldZ: -28, tagline: 'Sea trade & lantern docks' },
  { id: 6, name: 'Dragonwatch Keep', region: 'The Valelands', unlockWar: 25, biome: 'dragon', grassHex: 0x3b4931, roofHex: '#7c2d12', bannerHex: '#f59e0b', skyHex: 0x2c2842, worldX: -6, worldZ: 2, tagline: 'Where the Royal Dragon awakens!' },
  { id: 7, name: 'Ambervale Shire', region: 'River Crossing', unlockWar: 30, biome: 'autumn', grassHex: 0x5c4727, roofHex: '#92400e', bannerHex: '#eab308', skyHex: 0x3c344a, worldX: 14, worldZ: 22, tagline: 'Harvest orchards & warm gold' },
  { id: 8, name: 'Frostgate Outpost', region: 'Stone Peaks', unlockWar: 35, biome: 'frost', grassHex: 0x4c606d, roofHex: '#38bdf8', bannerHex: '#e2e8f0', skyHex: 0x2a445e, worldX: 18, worldZ: -38, tagline: 'Snow-capped mountain pass' },
  { id: 9, name: 'Emerald Bay Port', region: 'Stone Peaks', unlockWar: 40, biome: 'emerald', grassHex: 0x1f4f3c, roofHex: '#047857', bannerHex: '#34d399', skyHex: 0x1a3f4a, worldX: 36, worldZ: 8, tagline: 'Jewel-green cove & fleets' },
  { id: 10, name: 'Starlight Citadel', region: 'Eastern Frontier', unlockWar: 45, biome: 'starlight', grassHex: 0x2b3650, roofHex: '#4338ca', bannerHex: '#a78bfa', skyHex: 0x18213d, worldX: 40, worldZ: -20, tagline: 'Telescope spires under stars' },
  { id: 11, name: 'Obsidian Ridge', region: 'Eastern Frontier', unlockWar: 50, biome: 'obsidian', grassHex: 0x36323a, roofHex: '#1e293b', bannerHex: '#f43f5e', skyHex: 0x261d2e, worldX: 54, worldZ: 26, tagline: 'Volcanic fortress border' },
  { id: 12, name: 'Grand Imperial Capital', region: 'Imperial Crown', unlockWar: 55, biome: 'capital', grassHex: 0x305232, roofHex: '#d4af5e', bannerHex: '#e6cd8d', skyHex: 0x2a3b5c, worldX: 58, worldZ: -4, tagline: 'Shining heart of all realms' },
];

export interface RivalKingdomDef {
  id: string;
  name: string;
  ruler: string;
  x: number;
  z: number;
  wallHex: number;
  bannerHex: number;
  motto: string;
}

export const RIVAL_KINGDOMS: RivalKingdomDef[] = [
  { id: 'crimson', name: 'Crimson Duchy', ruler: 'Duke Calder', x: 28, z: 46, wallHex: 0x5c3434, bannerHex: 0xdc2626, motto: 'Iron and bold sacrifice.' },
  { id: 'sapphire', name: 'Azure Isles', ruler: 'Lady Mira', x: -58, z: -48, wallHex: 0x33475c, bannerHex: 0x3b82f6, motto: 'Control every open sea lane.' },
  { id: 'obsidian', name: 'Obsidian Empire', ruler: 'Lord Vex', x: 66, z: -44, wallHex: 0x242830, bannerHex: 0xa855f7, motto: 'Silence before checkmate.' },
];

export type MiniGameId = 'dummy' | 'memory' | 'vault' | 'kingdom_map';

export interface CastleStationDef {
  id: MiniGameId;
  label: string;
  subtitle: string;
  x: number;
  y: number;
  z: number;
  color: number;
  zone: CastleZoneId;
}

export const CASTLE_STATIONS: CastleStationDef[] = [
  {
    id: 'memory',
    label: 'Library Scroll Lectern',
    subtitle: 'Memory match for Gold & Food',
    x: -12.0,
    y: 4.6,
    z: -10.8,
    color: 0xa78bfa,
    zone: 'library',
  },
  {
    id: 'vault',
    label: 'Treasury Vault Chest',
    subtitle: 'Crack piece-value codes for Gold',
    x: 12.2,
    y: 0,
    z: -3.2,
    color: 0xfbbf24,
    zone: 'treasury',
  },
  {
    id: 'dummy',
    label: 'Courtyard Shield Rack',
    subtitle: 'Reflex drill for Gold & Stone',
    x: 8.8,
    y: 0,
    z: 18.2,
    color: 0x38bdf8,
    zone: 'courtyard',
  },
  {
    id: 'kingdom_map',
    label: 'War Table Atlas',
    subtitle: 'Inspect towns, lands & dragon map',
    x: 0,
    y: 0,
    z: -1.5,
    color: 0x34d399,
    zone: 'throne',
  },
];

export interface TownProblemDef {
  id: string;
  title: string;
  villagerLine: string;
  fixedLine: string;
  x: number;
  z: number;
  goldCost: number;
  stoneCost: number;
  foodCost: number;
  rewardGold: number;
  rewardProsperity: number;
  unlockLands: number;
  color: number;
}

export const TOWN_PROBLEMS: TownProblemDef[] = [
  {
    id: 'dry_well',
    title: 'Dry Square Well',
    villagerLine: '“Our well ran dry! Families walk miles for water.”',
    fixedLine: '“Crystal water! Thank you, Your Majesty!”',
    x: 0,
    z: 38.8,
    goldCost: 30,
    stoneCost: 15,
    foodCost: 0,
    rewardGold: 55,
    rewardProsperity: 1,
    unlockLands: 0,
    color: 0x38bdf8,
  },
  {
    id: 'broken_mill',
    title: 'Stuck Windmill Sails',
    villagerLine: '“The mill sails snapped — no fresh bread for town!”',
    fixedLine: '“The sails spin again! Fresh loaves for everyone!”',
    x: -13.5,
    z: 42.5,
    goldCost: 40,
    stoneCost: 20,
    foodCost: 0,
    rewardGold: 65,
    rewardProsperity: 1,
    unlockLands: 0,
    color: 0xfbbf24,
  },
  {
    id: 'dark_lanterns',
    title: 'Dark Market Street',
    villagerLine: '“Merchants pack up early because the street is dark!”',
    fixedLine: '“Glowing lanterns! Our market stays bustling all night!”',
    x: 11.8,
    z: 39.2,
    goldCost: 45,
    stoneCost: 10,
    foodCost: 10,
    rewardGold: 75,
    rewardProsperity: 1,
    unlockLands: 1,
    color: 0xf59e0b,
  },
  {
    id: 'empty_granary',
    title: 'Sagging Granary Roof',
    villagerLine: '“Rain is spoiling our harvest! Help patch the roof!”',
    fixedLine: '“Dry golden grain stacked sky high! Winter is safe!”',
    x: -12.0,
    z: 51.0,
    goldCost: 50,
    stoneCost: 25,
    foodCost: 15,
    rewardGold: 90,
    rewardProsperity: 2,
    unlockLands: 2,
    color: 0x34d399,
  },
  {
    id: 'muddy_bridge',
    title: 'Cracked South Bridge',
    villagerLine: '“Trade wagons can’t cross safely with cracked stone!”',
    fixedLine: '“A grand marble road! Caravans roll in with treasure!”',
    x: 0,
    z: 53.5,
    goldCost: 70,
    stoneCost: 35,
    foodCost: 0,
    rewardGold: 120,
    rewardProsperity: 2,
    unlockLands: 4,
    color: 0xa78bfa,
  },
  {
    id: 'guild_hall',
    title: 'Unfinished Grand Guildhall',
    villagerLine: '“Build our Town Guildhall and the whole realm shines!”',
    fixedLine: '“Long live the King! Our town is a jewel of the realm!”',
    x: 13.5,
    z: 49.5,
    goldCost: 90,
    stoneCost: 45,
    foodCost: 25,
    rewardGold: 180,
    rewardProsperity: 3,
    unlockLands: 6,
    color: 0xf472b6,
  },
];

export interface TownTierInfo {
  tier: 1 | 2 | 3 | 4 | 5;
  name: string;
  tagline: string;
  villagerCount: number;
  roofColor: string;
  bannerColor: string;
}

export const TOWN_TIERS: TownTierInfo[] = [
  { tier: 1, name: 'Humble Village', tagline: 'Cozy thatch cottages ready to grow', villagerCount: 8, roofColor: '#855834', bannerColor: '#64748b' },
  { tier: 2, name: 'Market Town', tagline: 'Spinning windmill & warm street lanterns', villagerCount: 12, roofColor: '#9b4232', bannerColor: '#275782' },
  { tier: 3, name: 'Prosperous Shire', tagline: 'Two-story stone homes & busy caravans', villagerCount: 16, roofColor: '#25537c', bannerColor: '#1c6b4a' },
  { tier: 4, name: 'Gilded City', tagline: 'Marble domes, gardens & golden roofs', villagerCount: 20, roofColor: '#1c6b4a', bannerColor: '#c9a45c' },
  { tier: 5, name: 'Imperial Capital', tagline: 'Soaring spires & festival lights everywhere', villagerCount: 24, roofColor: '#d4af5e', bannerColor: '#e6cd8d' },
];

export const MAX_REALMS = 5;
export const DRAGON_UNLOCK_WAR = 30;
export const DRAGON_CAVE_UNLOCK_REALM = 3;

export interface TownHouseDef {
  id: string;
  name: string;
  owner: string;
  role: string;
  greeting: string;
  chessTipTitle: string;
  chessTip: string;
  x: number;
  z: number;
  rot: number;
  minTier: number;
  wallHex: number;
  roofHex: number;
}

export const TOWN_HOUSES_DATA: TownHouseDef[] = [
  {
    id: 'baker',
    name: 'Sunloaf Bakery',
    owner: 'Marta the Baker',
    role: 'Village Baker',
    greeting: 'Welcome in! Fresh honey bread is warm by the oven — pull up a chair and check out our chess poster!',
    chessTipTitle: 'Control the Center',
    chessTip: 'Just like Oakhaven Square links every road, pawns and knights on e4, d4, e5, and d5 control the whole chessboard.',
    x: -10.5, z: 34.5, rot: Math.PI / 2, minTier: 1, wallHex: 0xefe2c6, roofHex: 0x9b4232,
  },
  {
    id: 'smith',
    name: 'Anvil & Crown Forge',
    owner: 'Tomas the Smith',
    role: 'Royal Blacksmith',
    greeting: 'Mind the sparks! I hammer sturdy shields for Bastion and horseshoes for the town stables.',
    chessTipTitle: 'Master the Fork',
    chessTip: 'One strong strike hitting two pieces at once — especially a Knight checking the King and attacking a Queen — wins material fast.',
    x: 10.5, z: 34.5, rot: -Math.PI / 2, minTier: 1, wallHex: 0xd9d2c5, roofHex: 0x334155,
  },
  {
    id: 'scholar',
    name: 'Lantern Study House',
    owner: 'Elder Corin',
    role: 'Town Historian',
    greeting: 'Every family here hangs the Spectacular Chess emblem above their hearth to honor King Alder’s peaceful rules.',
    chessTipTitle: 'Spot the Pin',
    chessTip: 'A Bishop, Rook, or Queen traps an enemy piece against their King behind it so the pinned piece cannot move away.',
    x: -17.5, z: 36.5, rot: Math.PI / 2, minTier: 1, wallHex: 0xe6dbc8, roofHex: 0x25537c,
  },
  {
    id: 'stable',
    name: 'Silver Mane Stables',
    owner: 'Lina the Groom',
    role: 'Stablekeeper',
    greeting: 'The horses love gentle pats! Feed them apples from the orchard before your next march.',
    chessTipTitle: 'Think Like a Knight',
    chessTip: 'Knights always jump from a light square to a dark square (or dark to light) in an L-shape — never trapped by pawns!',
    x: 17.5, z: 36.5, rot: -Math.PI / 2, minTier: 1, wallHex: 0xe0d1b8, roofHex: 0x855834,
  },
  {
    id: 'mayor',
    name: 'Oakhaven Manor',
    owner: 'Mayor Cedric',
    role: 'Town Mayor',
    greeting: 'Thanks to your leadership, our roads are smooth, ponds are clear, and windows glow every evening.',
    chessTipTitle: 'Castle Early for Safety',
    chessTip: 'Tuck your King safely behind three pawns by castling early — and connect your Rooks toward the open middle files.',
    x: -16.5, z: 45.5, rot: Math.PI / 2, minTier: 2, wallHex: 0xede6d6, roofHex: 0x1c6b4a,
  },
  {
    id: 'guild',
    name: 'Emerald Guildhouse',
    owner: 'Captain Bram',
    role: 'Town Watch Captain',
    greeting: 'Our scouts report calm waters in the ponds — and strange warm echoes from the east Dragon Cave!',
    chessTipTitle: 'Watch the Back Rank',
    chessTip: 'Always give your castled King a breathing square (luft) by pushing a corner pawn so an enemy Rook can never deliver back-rank mate.',
    x: 16.5, z: 45.5, rot: -Math.PI / 2, minTier: 2, wallHex: 0xe2dfd5, roofHex: 0x7c2d12,
  },
];

export interface RealmDef {
  id: 1 | 2 | 3 | 4 | 5;
  name: string;
  tagline: string;
  mapOverlay: string;
  mapFilter: string;
  skyHex: number;
  fogHex: number;
  groundHex: number;
  oceanHex: number;
  accentHex: string;
  maxTowns: number;
  maxCaves: number;
  hasDragon: boolean;
  unlockSummary: string;
}

export const REALMS_5: RealmDef[] = [
  {
    id: 1,
    name: 'Emerald Kingdom',
    tagline: 'Cozy meadows, lush forests, Oakhaven Village & your first 60 lands',
    mapOverlay: 'linear-gradient(180deg, rgba(16,44,32,0.42) 0%, rgba(16,44,32,0.08) 40%, rgba(9,12,15,0.88) 100%)',
    mapFilter: 'saturate(1.05) hue-rotate(0deg)',
    skyHex: 0x3b6e94,
    fogHex: 0x457396,
    groundHex: 0x305936,
    oceanHex: 0x1a4f73,
    accentHex: '#6ee7b7',
    maxTowns: 1,
    maxCaves: 0,
    hasDragon: false,
    unlockSummary: 'Oakhaven Village · No Dragon Yet · Learn Core Chess Tactics',
  },
  {
    id: 2,
    name: 'Golden Highlands',
    tagline: 'Oakhaven grows richer while a mysterious sealed cave appears in the east cliffs',
    mapOverlay: 'linear-gradient(180deg, rgba(72,44,12,0.45) 0%, rgba(120,76,22,0.14) 45%, rgba(14,11,8,0.9) 100%)',
    mapFilter: 'sepia(0.28) saturate(1.25) hue-rotate(-12deg) brightness(1.03)',
    skyHex: 0x5d4736,
    fogHex: 0x5c4838,
    groundHex: 0x5f4e2a,
    oceanHex: 0x1d4d63,
    accentHex: '#fde68a',
    maxTowns: 1,
    maxCaves: 1,
    hasDragon: false,
    unlockSummary: 'Town Expands · Dragon Cave Sealed (Progress to Realm 3!)',
  },
  {
    id: 3,
    name: 'Frostveil Peaks',
    tagline: 'The sealed Dragon Cave opens! Mount your Royal Dragon & explore crystal caverns',
    mapOverlay: 'linear-gradient(180deg, rgba(22,48,76,0.48) 0%, rgba(120,175,220,0.16) 45%, rgba(8,14,22,0.92) 100%)',
    mapFilter: 'saturate(0.88) hue-rotate(155deg) brightness(1.04)',
    skyHex: 0x345c80,
    fogHex: 0x456b8c,
    groundHex: 0x5a7384,
    oceanHex: 0x183f63,
    accentHex: '#7dd3fc',
    maxTowns: 1,
    maxCaves: 2,
    hasDragon: true,
    unlockSummary: 'Dragon Cave Opens! · Ride the Royal Dragon · 2 Crystal Caves',
  },
  {
    id: 4,
    name: 'Amber Sunlands',
    tagline: 'Thriving Oakhaven, soaring dragon flight & 4 glowing desert caves',
    mapOverlay: 'linear-gradient(180deg, rgba(84,32,16,0.48) 0%, rgba(190,104,36,0.18) 45%, rgba(18,10,8,0.92) 100%)',
    mapFilter: 'sepia(0.35) saturate(1.4) hue-rotate(-32deg) brightness(0.98)',
    skyHex: 0x6e3f2c,
    fogHex: 0x663e2e,
    groundHex: 0x7d552c,
    oceanHex: 0x1e4454,
    accentHex: '#fdba74',
    maxTowns: 1,
    maxCaves: 4,
    hasDragon: true,
    unlockSummary: 'Dragon Flight · 4 Canyon Caves · Thriving Royal City',
  },
  {
    id: 5,
    name: 'Starlight Dominion',
    tagline: 'The final realm — Imperial Oakhaven, 6 deep caves & rival citadels',
    mapOverlay: 'linear-gradient(180deg, rgba(28,18,62,0.56) 0%, rgba(82,56,142,0.18) 45%, rgba(7,6,16,0.94) 100%)',
    mapFilter: 'saturate(1.15) hue-rotate(218deg) contrast(1.06)',
    skyHex: 0x1e2a4d,
    fogHex: 0x263159,
    groundHex: 0x333c5e,
    oceanHex: 0x132042,
    accentHex: '#c4b5fd',
    maxTowns: 1,
    maxCaves: 6,
    hasDragon: true,
    unlockSummary: 'Final Realm · 6 Caves · Imperial Capital · Rival Citadels',
  },
];

export function getRealmDef(realmLevel: number): RealmDef {
  const clamped = Math.max(1, Math.min(MAX_REALMS, realmLevel || 1));
  return REALMS_5[clamped - 1];
}

export interface HomecomingBeat {
  speakerRole: HeroPieceRole;
  speakerName: string;
  mood: 'warm' | 'suspense' | 'mystery' | 'awe';
  line: string;
}

export interface HomecomingStoryDef {
  afterRealm: 1 | 2 | 3 | 4 | 5;
  title: string;
  subtitle: string;
  bgGradient: string;
  beats: HomecomingBeat[];
  nextUnlockReveal: string;
}

export const HOMECOMING_STORIES: Record<1 | 2 | 3 | 4 | 5, HomecomingStoryDef> = {
  1: {
    afterRealm: 1,
    title: 'Coming Home to Oakhaven',
    subtitle: 'After War 60 · Quiet Dusk',
    bgGradient: 'linear-gradient(160deg, #0d1a16 0%, #162620 45%, #2b1d12 100%)',
    beats: [
      { speakerRole: 'p', speakerName: 'Pip', mood: 'warm', line: 'We did it! Every single lantern in Oakhaven is glowing for our return!' },
      { speakerRole: 'n', speakerName: 'Gallant', mood: 'warm', line: 'Sixty battles later and my horse finally gets a carrot nap. Who wants warm bread from Marta?' },
      { speakerRole: 'r', speakerName: 'Bastion', mood: 'suspense', line: '...Hold on. Do you hear that low rumble echoing from the eastern cliffside?' },
      { speakerRole: 'b', speakerName: 'Sora', mood: 'mystery', line: 'Iron bars seal an ancient stone cave nobody noticed before. It radiates steady amber warmth...' },
      { speakerRole: 'q', speakerName: 'Aurora', mood: 'mystery', line: 'The seal won’t budge yet — we’ll need to grow stronger across the Golden Highlands first.' },
      { speakerRole: 'k', speakerName: 'King Alder', mood: 'awe', line: 'Let Oakhaven flourish and watch that cave carefully. Onward to Realm 2!' },
    ],
    nextUnlockReveal: 'Realm 2 Unlocked: Golden Highlands · Town Expands · Sealed Cave Discovered (Keep progressing to Realm 3!)',
  },
  2: {
    afterRealm: 2,
    title: 'The Seal Breaks Open',
    subtitle: 'Returning Home · Misty Twilight',
    bgGradient: 'linear-gradient(160deg, #1b1610 0%, #1d2838 55%, #0c1726 100%)',
    beats: [
      { speakerRole: 'q', speakerName: 'Aurora', mood: 'warm', line: 'Oakhaven looks wonderful! The horses grazed right by the ponds as we rode through the gate.' },
      { speakerRole: 'p', speakerName: 'Pip', mood: 'warm', line: 'Two realms safe and sound! I think I even heard the east cliff hum our victory song.' },
      { speakerRole: 'b', speakerName: 'Sora', mood: 'suspense', line: 'Wait — look at the iron cave gate! The ancient lock just melted away in a shower of golden sparks!' },
      { speakerRole: 'r', speakerName: 'Bastion', mood: 'mystery', line: 'Two shining eyes glow inside the cavern... step slowly, everyone!' },
      { speakerRole: 'n', speakerName: 'Gallant', mood: 'awe', line: 'It’s a ROYAL DRAGON — and it bowed straight to King Alder! We can finally fly across the whole world!' },
      { speakerRole: 'k', speakerName: 'King Alder', mood: 'awe', line: 'Welcome home, great friend. Next stop: the snowy passes of Frostveil Peaks!' },
    ],
    nextUnlockReveal: 'Realm 3 Unlocked: Frostveil Peaks · Royal Dragon Awakens in Its Cave! · 2 Crystal Caves',
  },
  3: {
    afterRealm: 3,
    title: 'Footsteps Beneath the Floor',
    subtitle: 'Home Again · Late Lantern Hour',
    bgGradient: 'linear-gradient(160deg, #101e2b 0%, #241b20 55%, #2e1810 100%)',
    beats: [
      { speakerRole: 'r', speakerName: 'Bastion', mood: 'warm', line: 'Shaking snow off my boots feels glorious. Finally, a quiet night by the castle hearth.' },
      { speakerRole: 'n', speakerName: 'Gallant', mood: 'warm', line: 'I bet I can eat three pies before Pip finishes telling his glacier story.' },
      { speakerRole: 'p', speakerName: 'Pip', mood: 'suspense', line: 'Shh! Do you hear that tapping sound coming straight up through the checkered stone floor?' },
      { speakerRole: 'q', speakerName: 'Aurora', mood: 'mystery', line: 'Look! Dry red sand spilled between the tiles — and a hidden stair leads toward the southern caves.' },
      { speakerRole: 'b', speakerName: 'Sora', mood: 'mystery', line: 'An ancient brass dial sits at the bottom pointing straight into the Amber Sunlands...' },
      { speakerRole: 'k', speakerName: 'King Alder', mood: 'awe', line: 'Every victory uncovers an older secret. Take to the skies for Realm 4!' },
    ],
    nextUnlockReveal: 'Realm 4 Unlocked: Amber Sunlands · 4 Desert Caves · Thriving City',
  },
  4: {
    afterRealm: 4,
    title: 'When Every Torch Went Dark',
    subtitle: 'Harvest Return · Clear Night Sky',
    bgGradient: 'linear-gradient(160deg, #24150e 0%, #16142e 55%, #0a0b1d 100%)',
    beats: [
      { speakerRole: 'b', speakerName: 'Sora', mood: 'warm', line: 'Look at Oakhaven below us — warm lanterns in every window and peaceful ripples across the ponds.' },
      { speakerRole: 'k', speakerName: 'King Alder', mood: 'warm', line: 'Only one realm remains to unite our whole continent. Tonight, we rest beside our friends.' },
      { speakerRole: 'n', speakerName: 'Gallant', mood: 'suspense', line: 'Whoa — did the wind just blow out EVERY single torch in the courtyard at once?!' },
      { speakerRole: 'p', speakerName: 'Pip', mood: 'mystery', line: 'Look at the King’s throne... something silver is humming in the dark! A star-shaped compass!' },
      { speakerRole: 'q', speakerName: 'Aurora', mood: 'awe', line: 'It points straight toward the Obsidian Ridge — and the sky above it burns with purple auroras!' },
      { speakerRole: 'r', speakerName: 'Bastion', mood: 'awe', line: 'One final realm, friends. All six of us together — let’s unite the Starlight Dominion!' },
    ],
    nextUnlockReveal: 'Final Realm 5 Unlocked: Starlight Dominion · All 6 Caves · Imperial Capital & Rival Citadels',
  },
  5: {
    afterRealm: 5,
    title: 'Crown of the Five Realms',
    subtitle: 'Grand Finale · Golden Dawn',
    bgGradient: 'linear-gradient(160deg, #12152e 0%, #1c3a32 55%, #3d2e14 100%)',
    beats: [
      { speakerRole: 'k', speakerName: 'King Alder', mood: 'warm', line: 'Look across the horizon... from Oakhaven’s ponds to Starlight Citadel, every beacon burns gold.' },
      { speakerRole: 'p', speakerName: 'Pip', mood: 'warm', line: 'Remember when I walked in holding a wooden broom? We really united five whole worlds!' },
      { speakerRole: 'r', speakerName: 'Bastion', mood: 'warm', line: 'Never thought I’d say it, Gallant — riding beside you was the best part of all three hundred battles.' },
      { speakerRole: 'n', speakerName: 'Gallant', mood: 'warm', line: 'Aww, you’re making the knight tear up! Group victory race back to the square!' },
      { speakerRole: 'b', speakerName: 'Sora', mood: 'awe', line: 'The town is thriving, the caves rest quiet, and our dragon guards the skies in peace.' },
      { speakerRole: 'q', speakerName: 'Aurora', mood: 'awe', line: 'Five realms united — forever home, Commander. Anytime you wish, you can replay from Realm 1!' },
    ],
    nextUnlockReveal: 'Grand Victory! All 5 Realms United — Replay from Realm 1 anytime!',
  },
};

export interface CaveDef {
  id: string;
  name: string;
  realmUnlock: 2 | 3 | 4 | 5;
  x: number;
  z: number;
  rockHex: number;
  glowHex: number;
  riddle: string;
  choices: { id: string; label: string; correct: boolean; outcome: string }[];
  rewardGold: number;
  rewardStone: number;
  rewardFood: number;
  relicName: string;
}

export const CAVES_DATA: CaveDef[] = [
  {
    id: 'ember_den',
    name: 'Ember Hollow Cave',
    realmUnlock: 2,
    x: -18,
    z: 18,
    rockHex: 0x5c4636,
    glowHex: 0xf59e0b,
    riddle: 'Three carved pedestals guard the warm dragon nest. Which crest unlocks the safe chamber?',
    choices: [
      { id: 'c1', label: 'Sun Crest (matches the glowing warm egg)', correct: true, outcome: 'Warm golden light floods the cavern — a stash of dragon-forged coins appears!' },
      { id: 'c2', label: 'Ice Crest', correct: false, outcome: 'A puff of harmless steam hisses out! Try the warm emblem.' },
      { id: 'c3', label: 'Empty Ring', correct: false, outcome: 'Nothing clicks. Look for the emblem matching the nest.' },
    ],
    rewardGold: 110,
    rewardStone: 45,
    rewardFood: 20,
    relicName: 'Warm Amber Scale',
  },
  {
    id: 'frost_crystal',
    name: 'Frost Crystal Cavern',
    realmUnlock: 3,
    x: 4,
    z: -32,
    rockHex: 0x4b6378,
    glowHex: 0x38bdf8,
    riddle: 'Two echoing tunnels branch beneath the snow peak. Which bridge holds safely?',
    choices: [
      { id: 'c1', label: 'The thin glass bridge over mist', correct: false, outcome: 'A gentle crack warns you back before you step!' },
      { id: 'c2', label: 'The thick blue crystal arch anchored in stone', correct: true, outcome: 'The arch hums softly and leads straight to a glowing sapphire cache!' },
      { id: 'c3', label: 'Jump blindly into the snowdrift', correct: false, outcome: 'Gallant pulls you back laughing — try the sturdy arch!' },
    ],
    rewardGold: 130,
    rewardStone: 60,
    rewardFood: 25,
    relicName: 'Singing Frost Prism',
  },
  {
    id: 'smuggler_tunnel',
    name: 'Lantern Smuggler Tunnel',
    realmUnlock: 4,
    x: -36,
    z: -16,
    rockHex: 0x4a3e38,
    glowHex: 0xfb923c,
    riddle: 'A wooden lockbox sits beside an old compass: "I point North even in total darkness. What am I?"',
    choices: [
      { id: 'c1', label: 'A heavy shield', correct: false, outcome: 'Solid, but it doesn’t guide travelers.' },
      { id: 'c2', label: 'A compass needle', correct: true, outcome: 'Click! The smugglers’ forgotten chest swings wide open!' },
      { id: 'c3', label: 'A sack of flour', correct: false, outcome: 'Tasty for bread, not much help finding North!' },
    ],
    rewardGold: 150,
    rewardStone: 55,
    rewardFood: 40,
    relicName: 'Old Brass Compass',
  },
  {
    id: 'echo_mine',
    name: 'Sunlit Echo Mine',
    realmUnlock: 4,
    x: 24,
    z: 24,
    rockHex: 0x6b4c32,
    glowHex: 0xfacc15,
    riddle: 'Follow the gentle chime pattern painted on the mine beam: Gold → Copper → Gold → ?',
    choices: [
      { id: 'c1', label: 'Copper Chime', correct: true, outcome: 'A rich vein of golden ore shines behind the unlocked timber gate!' },
      { id: 'c2', label: 'Iron Bell', correct: false, outcome: 'The echo sounds off-key! Match the alternating chime.' },
      { id: 'c3', label: 'Wooden Drum', correct: false, outcome: 'Too dull! Check the repeating pair.' },
    ],
    rewardGold: 170,
    rewardStone: 75,
    rewardFood: 30,
    relicName: 'Sunbeam Nugget',
  },
  {
    id: 'obsidian_vault',
    name: 'Obsidian Rift Cave',
    realmUnlock: 5,
    x: 48,
    z: 14,
    rockHex: 0x2c2836,
    glowHex: 0xc084fc,
    riddle: 'A floating chess knight stone marks the door: "I jump in an L-shape to escape any trap."',
    choices: [
      { id: 'c1', label: 'Slide straight like a Rook', correct: false, outcome: 'The obsidian barrier glows softly — it wants the jumper’s path!' },
      { id: 'c2', label: 'Trace an L-step (2 up, 1 right)', correct: true, outcome: 'Violet runes fade open to reveal royal armor and ancient gold!' },
      { id: 'c3', label: 'Walk diagonally like a Bishop', correct: false, outcome: 'Close, wrong hero! Try the Knight’s jump.' },
    ],
    rewardGold: 220,
    rewardStone: 90,
    rewardFood: 45,
    relicName: 'Violet Rune Crown',
  },
  {
    id: 'star_sanctum',
    name: 'Starlight Sanctum',
    realmUnlock: 5,
    x: 34,
    z: -30,
    rockHex: 0x28324c,
    glowHex: 0xa78bfa,
    riddle: 'The oldest cavern in all five realms asks one final question: "What made five kingdoms unite?"',
    choices: [
      { id: 'c1', label: 'Working together as friends', correct: true, outcome: 'Constellations shimmer across the dome! The Starlight Treasure is yours!' },
      { id: 'c2', label: 'Never asking for help', correct: false, outcome: 'The stars stay quiet — think of King Alder’s loyal squad.' },
      { id: 'c3', label: 'Hiding every clue', correct: false, outcome: 'Truth shines brighter together! Try again.' },
    ],
    rewardGold: 300,
    rewardStone: 120,
    rewardFood: 80,
    relicName: 'Starlight Medallion',
  },
];

export function computeTownTier(
  conqueredCount: number,
  fixedProblemCount: number,
  overrideTier?: number | null,
): TownTierInfo {
  if (overrideTier && overrideTier >= 1 && overrideTier <= 5) {
    return TOWN_TIERS[overrideTier - 1];
  }
  const score = conqueredCount + fixedProblemCount * 2;
  if (score >= 28) return TOWN_TIERS[4];
  if (score >= 16) return TOWN_TIERS[3];
  if (score >= 8) return TOWN_TIERS[2];
  if (score >= 3) return TOWN_TIERS[1];
  return TOWN_TIERS[0];
}
