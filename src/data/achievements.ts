import type { PlayerProfile } from '../types/chess';
import type { HeroPieceRole, RealmSaveState } from './storyCampaign';

export type AchievementCategory =
  | 'all'
  | 'story'
  | 'towns'
  | 'kingdom'
  | 'heroes'
  | 'puzzles'
  | 'rating'
  | 'club';

export interface AchievementStats {
  profile: PlayerProfile;
  solvedCount: number;
  realm: RealmSaveState;
  extra: AchievementMeta;
}

export interface AchievementMeta {
  gamesStarted: number;
  tournamentsCreated: number;
  watchedGame: boolean;
  visitedLearn: boolean;
  feedbackSent: boolean;
  flippedBoard: boolean;
}

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
  category: Exclude<AchievementCategory, 'all'>;
  glyph: string;
  tier: 'bronze' | 'silver' | 'gold' | 'royal';
  check: (s: AchievementStats) => boolean;
}

const META_KEY = 'spectacular_achievements_meta_v1';
const META_BY_ACCOUNT_KEY = 'spectacular_achievements_meta_by_account_v1';
const META_LEGACY_CLAIMED_KEY = 'spectacular_achievements_meta_legacy_claimed_v1';

export const DEFAULT_ACHIEVEMENT_META: AchievementMeta = {
  gamesStarted: 0,
  tournamentsCreated: 0,
  watchedGame: false,
  visitedLearn: false,
  feedbackSent: false,
  flippedBoard: false,
};

export function sanitizeAchievementMeta(raw: unknown): AchievementMeta {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_ACHIEVEMENT_META };
  const obj = raw as Record<string, unknown>;
  return {
    gamesStarted: Math.max(0, Number(obj.gamesStarted) || 0),
    tournamentsCreated: Math.max(0, Number(obj.tournamentsCreated) || 0),
    watchedGame: Boolean(obj.watchedGame),
    visitedLearn: Boolean(obj.visitedLearn),
    feedbackSent: Boolean(obj.feedbackSent),
    flippedBoard: Boolean(obj.flippedBoard),
  };
}

export function mergeAchievementMeta(local: AchievementMeta, remote: AchievementMeta): AchievementMeta {
  return {
    gamesStarted: Math.max(local.gamesStarted, remote.gamesStarted),
    tournamentsCreated: Math.max(local.tournamentsCreated, remote.tournamentsCreated),
    watchedGame: local.watchedGame || remote.watchedGame,
    visitedLearn: local.visitedLearn || remote.visitedLearn,
    feedbackSent: local.feedbackSent || remote.feedbackSent,
    flippedBoard: local.flippedBoard || remote.flippedBoard,
  };
}

export function loadAchievementMeta(accountKey?: string): AchievementMeta {
  try {
    if (accountKey) {
      const normalized = accountKey.toLowerCase().trim();
      const mapObj = JSON.parse(localStorage.getItem(META_BY_ACCOUNT_KEY) || '{}');
      if (mapObj && typeof mapObj === 'object' && mapObj[normalized]) {
        return sanitizeAchievementMeta(mapObj[normalized]);
      }
      const claimed = localStorage.getItem(META_LEGACY_CLAIMED_KEY);
      if (!claimed) {
        const legacyRaw = JSON.parse(localStorage.getItem(META_KEY) || 'null');
        if (legacyRaw && typeof legacyRaw === 'object') {
          const migrated = sanitizeAchievementMeta(legacyRaw);
          if (!normalized.startsWith('guest_')) {
            mapObj[normalized] = migrated;
            localStorage.setItem(META_BY_ACCOUNT_KEY, JSON.stringify(mapObj));
            localStorage.setItem(META_LEGACY_CLAIMED_KEY, normalized);
          }
          return migrated;
        }
      }
      return { ...DEFAULT_ACHIEVEMENT_META };
    }

    const raw = JSON.parse(localStorage.getItem(META_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      return sanitizeAchievementMeta(raw);
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_ACHIEVEMENT_META };
}

export function saveAchievementMeta(meta: AchievementMeta, accountKey?: string): void {
  try {
    if (accountKey) {
      const normalized = accountKey.toLowerCase().trim();
      const mapObj = JSON.parse(localStorage.getItem(META_BY_ACCOUNT_KEY) || '{}');
      mapObj[normalized] = meta;
      localStorage.setItem(META_BY_ACCOUNT_KEY, JSON.stringify(mapObj));
      if (!localStorage.getItem(META_LEGACY_CLAIMED_KEY) && !normalized.startsWith('guest_')) {
        localStorage.setItem(META_LEGACY_CLAIMED_KEY, normalized);
      }
      return;
    }
    localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch {
    // ignore
  }
}

function totalHeroLevels(realm: RealmSaveState): number {
  const levels = realm.heroLevels || { k: 1, q: 1, r: 1, b: 1, n: 1, p: 1 };
  return (Object.values(levels) as number[]).reduce((sum, n) => sum + Math.max(1, n), 0);
}

function heroLv(realm: RealmSaveState, role: HeroPieceRole): number {
  return realm.heroLevels?.[role] || 1;
}

export const ACHIEVEMENTS_54: AchievementDef[] = [
  // KINGDOM & CASTLE CONQUEST (16)
  { id: 'k_first_castle', title: 'Royal Council Guest', desc: 'Step inside the 3D Castle Council Hall.', category: 'kingdom', glyph: '🏰', tier: 'bronze', check: (s) => (s.realm.castleVisits || 0) >= 1 },
  { id: 'k_3d_scholar', title: '3D Tactician', desc: 'Toggle a tactic lesson into 3D inside the Castle.', category: 'kingdom', glyph: '🧊', tier: 'bronze', check: (s) => Boolean(s.realm.used3DLesson) },
  { id: 'k_drill_1', title: 'Warm-Up Scholar', desc: 'Solve 1 tactic drill before marching to war.', category: 'kingdom', glyph: '📘', tier: 'bronze', check: (s) => (s.realm.tacticDrillsSolved || 0) >= 1 },
  { id: 'k_drill_5', title: 'Battlefield Planner', desc: 'Solve 5 tactic drills inside the Castle.', category: 'kingdom', glyph: '📜', tier: 'silver', check: (s) => (s.realm.tacticDrillsSolved || 0) >= 5 },
  { id: 'k_drill_15', title: 'Grand Strategist', desc: 'Solve 15 tactic drills inside the Castle.', category: 'kingdom', glyph: '⚜', tier: 'gold', check: (s) => (s.realm.tacticDrillsSolved || 0) >= 15 },
  { id: 'k_war_1', title: 'First Victory', desc: 'Conquer War 1 and claim your first territory.', category: 'kingdom', glyph: '⚔', tier: 'bronze', check: (s) => s.realm.conqueredWars.length >= 1 },
  { id: 'k_war_4', title: 'Field Commander', desc: 'Complete all 4 guided opening wars and take full command.', category: 'kingdom', glyph: '🛡', tier: 'silver', check: (s) => s.realm.conqueredWars.length >= 4 },
  { id: 'k_war_8', title: 'Border Captain', desc: 'Control 8 territories in a single realm campaign.', category: 'kingdom', glyph: '⚑', tier: 'silver', check: (s) => s.realm.conqueredWars.length >= 8 },
  { id: 'k_war_12', title: 'Vanguard Leader', desc: 'Capture 12 territories across meadows and woodlands.', category: 'kingdom', glyph: '🌲', tier: 'silver', check: (s) => s.realm.conqueredWars.length >= 12 },
  { id: 'k_war_20', title: 'Realm Strategist', desc: 'Hold 20 conquered lands in one realm.', category: 'kingdom', glyph: '🗺', tier: 'gold', check: (s) => s.realm.conqueredWars.length >= 20 },
  { id: 'k_war_30', title: 'Halfway Sovereign', desc: 'Conquer 30 of the 60 lands inside a realm.', category: 'kingdom', glyph: '👑', tier: 'gold', check: (s) => s.realm.conqueredWars.length >= 30 },
  { id: 'k_war_40', title: 'High Warden', desc: 'Capture 40 territories across the realm map.', category: 'kingdom', glyph: '🏔', tier: 'gold', check: (s) => s.realm.conqueredWars.length >= 40 },
  { id: 'k_war_50', title: 'Siege Master', desc: 'Capture 50 lands — the capital awaits.', category: 'kingdom', glyph: '🔥', tier: 'royal', check: (s) => s.realm.conqueredWars.length >= 50 },
  { id: 'k_war_55', title: 'Final Approach', desc: 'Reach the final 5 Master Siege battles (55+ lands).', category: 'kingdom', glyph: '⚡', tier: 'royal', check: (s) => s.realm.conqueredWars.length >= 55 },
  { id: 'k_war_60', title: 'Realm Conqueror', desc: 'Capture all 60 territories and complete Realm 1.', category: 'kingdom', glyph: '🏆', tier: 'royal', check: (s) => s.realm.conqueredWars.length >= 60 || s.realm.realmLevel >= 2 },
  { id: 'k_level_2', title: 'Golden Highlands', desc: 'Advance into Realm 2 after the homecoming mystery.', category: 'story', glyph: '✨', tier: 'royal', check: (s) => s.realm.realmLevel >= 2 },

  // LIVING HERO TRAINING (12)
  { id: 'h_knight_2', title: 'Gallant’s Saddle', desc: 'Train Gallant (Knight) to Level 2.', category: 'heroes', glyph: '♘', tier: 'bronze', check: (s) => heroLv(s.realm, 'n') >= 2 },
  { id: 'h_knight_4', title: 'Thunder Steed', desc: 'Train Gallant (Knight) to Level 4.', category: 'heroes', glyph: '🐴', tier: 'gold', check: (s) => heroLv(s.realm, 'n') >= 4 },
  { id: 'h_rook_2', title: 'Iron Bastion', desc: 'Train Bastion (Rook) to Level 2.', category: 'heroes', glyph: '♖', tier: 'bronze', check: (s) => heroLv(s.realm, 'r') >= 2 },
  { id: 'h_rook_4', title: 'Fortress Wall', desc: 'Train Bastion (Rook) to Level 4.', category: 'heroes', glyph: '🧱', tier: 'gold', check: (s) => heroLv(s.realm, 'r') >= 4 },
  { id: 'h_bishop_2', title: 'Sora’s Lens', desc: 'Train Sora (Bishop) to Level 2.', category: 'heroes', glyph: '♗', tier: 'bronze', check: (s) => heroLv(s.realm, 'b') >= 2 },
  { id: 'h_bishop_4', title: 'Twin Diagonals', desc: 'Train Sora (Bishop) to Level 4.', category: 'heroes', glyph: '🔷', tier: 'gold', check: (s) => heroLv(s.realm, 'b') >= 4 },
  { id: 'h_queen_2', title: 'Aurora’s Grace', desc: 'Train Aurora (Queen) to Level 2.', category: 'heroes', glyph: '♕', tier: 'bronze', check: (s) => heroLv(s.realm, 'q') >= 2 },
  { id: 'h_queen_4', title: 'Starlight Empress', desc: 'Train Aurora (Queen) to Level 4.', category: 'heroes', glyph: '🌟', tier: 'gold', check: (s) => heroLv(s.realm, 'q') >= 4 },
  { id: 'h_pawn_2', title: 'Pip’s Promotion', desc: 'Train Pip (Pawn) to Level 2.', category: 'heroes', glyph: '♙', tier: 'bronze', check: (s) => heroLv(s.realm, 'p') >= 2 },
  { id: 'h_king_2', title: 'Alder’s Resolve', desc: 'Train King Alder to Level 2.', category: 'heroes', glyph: '♔', tier: 'bronze', check: (s) => heroLv(s.realm, 'k') >= 2 },
  { id: 'h_team_12', title: 'United Council', desc: 'Reach 12 combined levels across all 6 heroes.', category: 'heroes', glyph: '🤝', tier: 'silver', check: (s) => totalHeroLevels(s.realm) >= 12 },
  { id: 'h_team_20', title: 'Legendary Six', desc: 'Reach 20 combined levels across all 6 heroes.', category: 'heroes', glyph: '💎', tier: 'royal', check: (s) => totalHeroLevels(s.realm) >= 20 },

  // CLASSIC PUZZLES & TACTICS (11)
  { id: 'p_1', title: 'First Checkmate', desc: 'Solve your first classic checkmate puzzle.', category: 'puzzles', glyph: '🧩', tier: 'bronze', check: (s) => s.solvedCount >= 1 },
  { id: 'p_3', title: 'Pattern Spotter', desc: 'Solve 3 classic checkmate puzzles.', category: 'puzzles', glyph: '🔍', tier: 'bronze', check: (s) => s.solvedCount >= 3 },
  { id: 'p_5', title: 'Sharp Eye', desc: 'Solve 5 classic checkmate puzzles.', category: 'puzzles', glyph: '👁', tier: 'bronze', check: (s) => s.solvedCount >= 5 },
  { id: 'p_10', title: 'Tactician', desc: 'Solve 10 classic checkmate puzzles.', category: 'puzzles', glyph: '🎯', tier: 'silver', check: (s) => s.solvedCount >= 10 },
  { id: 'p_15', title: 'Mate Hunter', desc: 'Solve 15 classic checkmate puzzles.', category: 'puzzles', glyph: '🏹', tier: 'silver', check: (s) => s.solvedCount >= 15 },
  { id: 'p_20', title: 'Combination Artist', desc: 'Solve 20 classic checkmate puzzles.', category: 'puzzles', glyph: '🎨', tier: 'silver', check: (s) => s.solvedCount >= 20 },
  { id: 'p_25', title: 'Halfway Master', desc: 'Solve 25 of the 50 classic checkmate puzzles.', category: 'puzzles', glyph: '⚖', tier: 'gold', check: (s) => s.solvedCount >= 25 },
  { id: 'p_30', title: 'Calculating Mind', desc: 'Solve 30 classic checkmate puzzles.', category: 'puzzles', glyph: '⚔', tier: 'gold', check: (s) => s.solvedCount >= 30 },
  { id: 'p_40', title: 'Checkmate Virtuoso', desc: 'Solve 40 classic checkmate puzzles.', category: 'puzzles', glyph: '🎼', tier: 'gold', check: (s) => s.solvedCount >= 40 },
  { id: 'p_45', title: 'Grand Precision', desc: 'Solve 45 classic checkmate puzzles.', category: 'puzzles', glyph: '🌠', tier: 'royal', check: (s) => s.solvedCount >= 45 },
  { id: 'p_50', title: 'Puzzle Grandmaster', desc: 'Solve all 50 classic checkmate puzzles.', category: 'puzzles', glyph: '🏅', tier: 'royal', check: (s) => s.solvedCount >= 50 },

  // RATING / ELO (7)
  { id: 'r_1210', title: 'First Climb', desc: 'Reach a 1210+ club Elo rating.', category: 'rating', glyph: '📈', tier: 'bronze', check: (s) => s.profile.elo >= 1210 },
  { id: 'r_1250', title: 'Club Climber', desc: 'Reach a 1250+ club Elo rating.', category: 'rating', glyph: '🥉', tier: 'bronze', check: (s) => s.profile.elo >= 1250 },
  { id: 'r_1300', title: 'Rising Star', desc: 'Reach a 1300+ club Elo rating.', category: 'rating', glyph: '🥈', tier: 'silver', check: (s) => s.profile.elo >= 1300 },
  { id: 'r_1350', title: 'Sharp Contender', desc: 'Reach a 1350+ club Elo rating.', category: 'rating', glyph: '🥇', tier: 'silver', check: (s) => s.profile.elo >= 1350 },
  { id: 'r_1400', title: 'Club Champion', desc: 'Reach a 1400+ club Elo rating.', category: 'rating', glyph: '🏆', tier: 'gold', check: (s) => s.profile.elo >= 1400 },
  { id: 'r_1500', title: 'Master Candidate', desc: 'Reach a 1500+ club Elo rating.', category: 'rating', glyph: '🎖', tier: 'gold', check: (s) => s.profile.elo >= 1500 },
  { id: 'r_1700', title: 'Grandmaster Tier', desc: 'Reach a 1700+ club Elo rating.', category: 'rating', glyph: '👑', tier: 'royal', check: (s) => s.profile.elo >= 1700 },

  // PLAY & CLUB (11)
  { id: 'c_first_game', title: 'Opening Move', desc: 'Start your first live chess match in Play mode.', category: 'club', glyph: '♟', tier: 'bronze', check: (s) => s.extra.gamesStarted >= 1 },
  { id: 'c_five_games', title: 'Regular Competitor', desc: 'Play 5 chess games in the club.', category: 'club', glyph: '🎯', tier: 'silver', check: (s) => s.extra.gamesStarted >= 5 },
  { id: 'c_tourney_host', title: 'Tournament Director', desc: 'Create and host a custom club tournament.', category: 'club', glyph: '🏟', tier: 'gold', check: (s) => s.extra.tournamentsCreated >= 1 },
  { id: 'c_signed_in', title: 'Club Member', desc: 'Create or sign in to an Online Chess profile.', category: 'club', glyph: '🗝', tier: 'bronze', check: (s) => s.profile.loggedIn },
  { id: 'c_academy', title: 'Academy Scholar', desc: 'Visit the Chess Academy coaching hall.', category: 'club', glyph: '🎓', tier: 'bronze', check: (s) => s.extra.visitedLearn },
  { id: 'c_watch', title: 'Match Analyst', desc: 'Watch a live game in Spectator Mode.', category: 'club', glyph: '👀', tier: 'bronze', check: (s) => s.extra.watchedGame },
  { id: 'c_board_style', title: 'Artisan Board', desc: 'Customize your chessboard theme.', category: 'club', glyph: '🎨', tier: 'bronze', check: (s) => s.profile.theme !== 'emerald-gold' },
  { id: 'c_piece_style', title: 'Carver’s Touch', desc: 'Select a custom chess piece set.', category: 'club', glyph: '🗿', tier: 'bronze', check: (s) => s.profile.pieceStyle !== 'pstyle-1' },
  { id: 'c_banner_collector', title: 'Royal Standard', desc: 'Command armies in all 4 royal colors.', category: 'club', glyph: '🚩', tier: 'gold', check: (s) => (s.realm.colorsUsed?.length || 0) >= 4 },
  { id: 'c_sound_on', title: 'Sound of Battle', desc: 'Play with sound effects enabled.', category: 'club', glyph: '🔊', tier: 'bronze', check: (s) => Boolean(s.profile.soundFx) },
  { id: 'c_resilient', title: 'Comeback Spirit', desc: 'Survive a war defeat and rally back to fight.', category: 'club', glyph: '🔥', tier: 'silver', check: (s) => (s.realm.warsLost || 0) >= 1 },

  // STORY MODE: EPISODES, CHRONICLES, DRAGON CAVE & 5 REALMS (11)
  { id: 's_detective', title: 'Royal Detective', desc: 'Solve "The Silent Sentry" castle mystery.', category: 'story', glyph: '🕵', tier: 'silver', check: (s) => (s.realm.resolvedEpisodes || []).some((k) => k.endsWith('_detective')) },
  { id: 's_spy', title: 'Shadow Catcher', desc: 'Intercept the infiltrator in "Midnight Spy!".', category: 'story', glyph: '🛡', tier: 'silver', check: (s) => (s.realm.resolvedEpisodes || []).some((k) => k.endsWith('_spy')) },
  { id: 's_peace', title: 'Peacemaker Crown', desc: 'Reconcile Gallant & Bastion in "Cracks in the Crown".', category: 'story', glyph: '🤝', tier: 'silver', check: (s) => (s.realm.resolvedEpisodes || []).some((k) => k.endsWith('_tension')) },
  { id: 's_rescue', title: 'Hero of Aurora', desc: 'Rescue Aurora in the castle adventure.', category: 'story', glyph: '🗝', tier: 'gold', check: (s) => (s.realm.resolvedEpisodes || []).some((k) => k.endsWith('_rescue')) },
  { id: 's_history_1', title: 'Keeper of Tales', desc: 'Read a hero’s chronicle on Floor 3.', category: 'story', glyph: '📖', tier: 'bronze', check: (s) => (s.realm.historiesRead?.length || 0) >= 1 },
  { id: 's_history_6', title: 'Chronicle Master', desc: 'Read the full history of all 6 chess heroes.', category: 'story', glyph: '📚', tier: 'gold', check: (s) => (s.realm.historiesRead?.length || 0) >= 6 },
  { id: 's_realm_3', title: 'Frostveil Explorer', desc: 'Reach Realm 3: Frostveil Peaks.', category: 'story', glyph: '❄', tier: 'gold', check: (s) => s.realm.realmLevel >= 3 },
  { id: 's_dragon_unlock', title: 'Dragon Awakened', desc: 'Unseal the Dragon Cave by progressing to Realm 3.', category: 'story', glyph: '🐉', tier: 'royal', check: (s) => s.realm.realmLevel >= 3 || Boolean(s.realm.flewDragon) },
  { id: 's_dragon_ride', title: 'Sky Sovereign', desc: 'Mount and fly the Royal Dragon across the 3D world.', category: 'story', glyph: '🦅', tier: 'royal', check: (s) => Boolean(s.realm.flewDragon) },
  { id: 's_realm_4', title: 'Sunlands Wanderer', desc: 'Reach Realm 4: Amber Sunlands.', category: 'story', glyph: '☀', tier: 'royal', check: (s) => s.realm.realmLevel >= 4 },
  { id: 's_realm_5', title: 'Five Realms United', desc: 'Reach the final Realm 5: Starlight Dominion.', category: 'story', glyph: '🌌', tier: 'royal', check: (s) => s.realm.realmLevel >= 5 },

  // TOWN DEVELOPMENT, PUZZLE ROOM & CAVES (10)
  { id: 't_fix_1', title: 'Village Helper', desc: 'Resolve your first problem in Oakhaven Village.', category: 'towns', glyph: '🔧', tier: 'bronze', check: (s) => (s.realm.fixedTownProblems?.length || 0) >= 1 },
  { id: 't_fix_3', title: 'Beloved Ruler', desc: 'Fix 3 town problems in Oakhaven.', category: 'towns', glyph: '🏘', tier: 'silver', check: (s) => (s.realm.fixedTownProblems?.length || 0) >= 3 },
  { id: 't_fix_6', title: 'Golden Architect', desc: 'Complete all 6 improvements across Oakhaven.', category: 'towns', glyph: '🌟', tier: 'royal', check: (s) => (s.realm.fixedTownProblems?.length || 0) >= 6 },
  { id: 't_rich_500', title: 'Royal Treasury', desc: 'Save 500+ Gold inside the castle vault.', category: 'towns', glyph: '🪙', tier: 'gold', check: (s) => (s.realm.gold || 0) >= 500 },
  { id: 't_minigame_1', title: 'Castle Challenger', desc: 'Win a mini-game inside the 4-story castle.', category: 'towns', glyph: '🎮', tier: 'bronze', check: (s) => (s.realm.miniGamesWon || 0) >= 1 },
  { id: 't_towns_6', title: 'Prosperous Shire', desc: 'Grow Oakhaven into a thriving city by Realm 3.', category: 'towns', glyph: '🏙', tier: 'gold', check: (s) => s.realm.realmLevel >= 3 },
  { id: 't_puzzle_nonchess', title: 'Clever Lockpicker', desc: 'Solve 3 wall puzzles in the Floor 2 Puzzle Room.', category: 'towns', glyph: '🖼', tier: 'silver', check: (s) => (s.realm.nonChessSolved?.length || 0) >= 3 },
  { id: 't_puzzle_all', title: 'Master of Riddles', desc: 'Solve all 6 mixed puzzles in the Floor 2 Puzzle Room.', category: 'towns', glyph: '🗝', tier: 'gold', check: (s) => (s.realm.nonChessSolved?.length || 0) >= 6 },
  { id: 't_cave_1', title: 'Cave Seeker', desc: 'Explore a hidden cave on the dragon world map.', category: 'towns', glyph: '🕳', tier: 'silver', check: (s) => (s.realm.cavesExplored?.length || 0) >= 1 },
  { id: 't_cave_6', title: 'Deep Delver', desc: 'Discover relics inside all 6 caves across the realms.', category: 'towns', glyph: '💎', tier: 'royal', check: (s) => (s.realm.cavesExplored?.length || 0) >= 6 },
];

export const TOTAL_ACHIEVEMENTS = ACHIEVEMENTS_54.length;
