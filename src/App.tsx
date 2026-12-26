import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Move } from 'chess.js';
import {
  get,
  limitToLast,
  off,
  onChildAdded,
  onDisconnect,
  onValue,
  push,
  query,
  ref,
  remove,
  serverTimestamp,
  set,
  update,
  type Database,
} from 'firebase/database';
import {
  Eye,
  Gamepad2,
  GraduationCap,
  LayoutDashboard,
  Puzzle,
  ScrollText,
  ShieldAlert,
  SlidersHorizontal,
  Trophy,
  Unlock,
} from 'lucide-react';
import { ArenaView, MoveHistoryContext } from './components/ArenaView';
import { IntroSplash } from './components/IntroSplash';
import { LeaderboardView } from './components/LeaderboardView';
import { LearnView } from './components/LearnView';
import { LobbyView } from './components/LobbyView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { PlayView } from './components/PlayView';
import { ProfileModal } from './components/ProfileModal';
import { PuzzlesView } from './components/PuzzlesView';
import { StaffView } from './components/StaffView';
import { StoryView } from './components/StoryView';
import { WatchView } from './components/WatchView';
import {
  DEFAULT_ACHIEVEMENT_META,
  loadAchievementMeta,
  mergeAchievementMeta,
  sanitizeAchievementMeta,
  saveAchievementMeta,
  type AchievementMeta,
} from './data/achievements';
import {
  getDefaultRealmState,
  loadRealmState,
  mergeRealmStates,
  sanitizeRealmState,
  saveRealmState,
  type RealmSaveState,
} from './data/storyCampaign';
import { BOT_META, applyBoardThemeToDocument } from './data/themes';
import { getFirebaseSession } from './services/firebase';
import {
  DEFAULT_PROFILE,
  clearAllLocalAppData,
  getAccountKey,
  hashPassword,
  hydrateProfile,
  isPlayerBanned,
  loadSolvedPuzzles,
  loadStoryProgress,
  persistProfile,
  readBannedPlayers,
  readClubTournaments,
  readLeaderboardData,
  readLocalAccounts,
  readTournaments,
  sanitizeFirebaseKey,
  saveSolvedPuzzles,
  saveStoryProgress,
  syncUserToLeaderboard,
  writeBannedPlayers,
  writeClubTournaments,
  writeLeaderboardData,
  writeLocalAccounts,
  writeTournaments,
} from './services/storage';
import type {
  ArenaLaunchConfig,
  BotLevel,
  ChatMessage,
  ClubTournament,
  LastMove,
  LeaderboardEntry,
  LiveMatchRecord,
  PendingInvite,
  PieceColor,
  PlayerProfile,
  RoomMember,
  StaffTournament,
  TabId,
  ToastItem,
  TournamentFormat,
  TournamentMatch,
  WatchableGame,
} from './types/chess';
import {
  chooseBotMove,
  isAdminUserName,
  isInappropriateText,
  playSoundTone,
} from './utils/safety';

const ADMIN_PIN = 'Spec@1448';
const STAFF_PASSWORD = atob('QXVzdGk1MDBAMjAxMw==');

function generateTournamentCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `SC-${suffix}`;
}

function buildTournamentMatches(
  players: string[],
  format: TournamentFormat,
): TournamentMatch[] {
  const cleaned = [...new Set(players.map((p) => p.trim()).filter(Boolean))];
  if (cleaned.length < 2) return [];
  const matches: TournamentMatch[] = [];

  if (format === 'Knockout') {
    for (let i = 0; i < cleaned.length; i += 2) {
      const white = cleaned[i];
      const black = cleaned[i + 1] || 'BYE';
      matches.push({
        id: `tm_${i / 2 + 1}`,
        round: 1,
        white,
        black,
        winner: black === 'BYE' ? white : null,
      });
    }
    return matches;
  }

  // Round Robin or Swiss Round 1+
  if (format === 'Swiss Club') {
    for (let i = 0; i < cleaned.length; i += 2) {
      const white = cleaned[i];
      const black = cleaned[i + 1] || 'BYE';
      matches.push({
        id: `tm_s1_${i / 2 + 1}`,
        round: 1,
        white,
        black,
        winner: black === 'BYE' ? white : null,
      });
    }
    return matches;
  }

  // Full Round Robin using circle method
  const list = [...cleaned];
  if (list.length % 2 === 1) list.push('BYE');
  const n = list.length;
  const rounds = n - 1;
  let counter = 1;
  for (let r = 0; r < rounds; r++) {
    for (let i = 0; i < n / 2; i++) {
      const w = list[i];
      const b = list[n - 1 - i];
      if (w === 'BYE' && b === 'BYE') continue;
      matches.push({
        id: `tm_${counter++}`,
        round: r + 1,
        white: w === 'BYE' ? b : w,
        black: w === 'BYE' ? 'BYE' : b,
        winner: w === 'BYE' || b === 'BYE' ? (w === 'BYE' ? b : w) : null,
      });
    }
    const fixed = list[0];
    const rest = list.slice(1);
    rest.unshift(rest.pop()!);
    list.splice(0, list.length, fixed, ...rest);
  }
  return matches;
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>('lobby');
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [previewPieceStyle, setPreviewPieceStyle] = useState<string | null>(null);

  const [profile, setProfile] = useState<PlayerProfile>(() => hydrateProfile());
  const effectivePieceStyle = previewPieceStyle ?? profile.pieceStyle;
  const [solvedIds, setSolvedIds] = useState<number[]>(() => loadSolvedPuzzles(hydrateProfile()));
  const [storyCompletedIds, setStoryCompletedIds] = useState<number[]>(() =>
    loadStoryProgress(hydrateProfile()),
  );
  const [realmState, setRealmState] = useState<RealmSaveState>(() =>
    loadRealmState(getAccountKey(hydrateProfile())),
  );
  const [achievementMeta, setAchievementMeta] = useState<AchievementMeta>(() =>
    loadAchievementMeta(getAccountKey(hydrateProfile())),
  );
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() =>
    syncUserToLeaderboard(hydrateProfile()),
  );
  const [tournaments, setTournaments] = useState<StaffTournament[]>(() => readTournaments());
  const [clubTournaments, setClubTournaments] = useState<ClubTournament[]>(() =>
    readClubTournaments(),
  );
  const [bannedPlayers, setBannedPlayers] = useState<string[]>(() => readBannedPlayers());
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [selectedBot, setSelectedBot] = useState<BotLevel>('medium');
  const [staffUnlocked, setStaffUnlocked] = useState(false);

  // Multiplayer (Firebase RTDB) state
  const fbRef = useRef<{ db: Database; uid: string } | null>(null);
  const [fbReady, setFbReady] = useState(false);
  const [onlineCount, setOnlineCount] = useState(0);
  const [liveMatchesMap, setLiveMatchesMap] = useState<Record<string, LiveMatchRecord>>({});
  const [searchingRandom, setSearchingRandom] = useState(false);
  const [searchStatus, setSearchStatus] = useState<{
    message: string;
    colorClass: string;
  } | null>(null);
  const [pendingInvite, setPendingInvite] = useState<PendingInvite | null>(null);
  const [currentRoomCode, setCurrentRoomCode] = useState('');
  const [roomMembers, setRoomMembers] = useState<Record<string, RoomMember>>({});
  const [roomHostUid, setRoomHostUid] = useState('');
  const [selectedWatchId, setSelectedWatchId] = useState<string | null>(null);

  const searchingRef = useRef(false);
  const outgoingInviteIdRef = useRef<string | null>(null);
  const searchTimerRef = useRef<number | null>(null);
  const roomCodeRef = useRef('');
  const activeTabRef = useRef<TabId>('lobby');
  const profileRef = useRef(profile);
  const pendingInviteRef = useRef<PendingInvite | null>(null);

  searchingRef.current = searchingRandom;
  roomCodeRef.current = currentRoomCode;
  activeTabRef.current = activeTab;
  profileRef.current = profile;
  pendingInviteRef.current = pendingInvite;

  // Live Arena state
  const chessRef = useRef<Chess>(new Chess());
  const botTimerRef = useRef<number | null>(null);
  const botEloAppliedRef = useRef(false);
  const onlineMatchUnsubRef = useRef<(() => void) | null>(null);
  const onlineChatUnsubRef = useRef<(() => void) | null>(null);

  const [arenaConfig, setArenaConfig] = useState<ArenaLaunchConfig>({
    mode: 'bot',
    botLevel: 'medium',
    playerSide: 'w',
    timeSec: 300,
    pillText: 'VS CASUAL BOT (MEDIUM)',
    topName: BOT_META.medium.label,
    topAvatar: '⚔️',
    topSub: BOT_META.medium.sub,
  });
  const [arenaFen, setArenaFen] = useState(() => new Chess().fen());
  const [arenaMoves, setArenaMoves] = useState<string[]>([]);
  const [arenaOrientation, setArenaOrientation] = useState<PieceColor>('w');
  const [arenaSelectedSq, setArenaSelectedSq] = useState<string | null>(null);
  const [arenaLegalMoves, setArenaLegalMoves] = useState<Move[]>([]);
  const [arenaLastMove, setArenaLastMove] = useState<LastMove | null>(null);
  const [premove, setPremove] = useState<LastMove | null>(null);
  const premoveRef = useRef<LastMove | null>(null);
  premoveRef.current = premove;
  const [whiteTime, setWhiteTime] = useState(300);
  const [blackTime, setBlackTime] = useState(300);
  const [gameOver, setGameOver] = useState<{ title: string; desc: string } | null>(null);
  const [pendingPromo, setPendingPromo] = useState<{ from: string; to: string } | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  // Dynamically sync canonical & social preview URLs only on public domains (never overwrite with ais-dev preview URLs)
  useEffect(() => {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1' || host.startsWith('ais-dev-')) return;
    const pageUrl = `${window.location.origin}${window.location.pathname}`;
    const logoUrl = `${window.location.origin}/assets/aistudio/Online_Chess_Chrome_Emblem_ec7161d0.png`;

    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = pageUrl;

    const setMeta = (attr: 'property' | 'name', key: string, value: string) => {
      let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.content = value;
    };

    setMeta('property', 'og:url', pageUrl);
    setMeta('property', 'og:image', logoUrl);
    setMeta('name', 'twitter:image', logoUrl);
  }, []);

  // Track virtual page views per tab in GA4 so analytics reflect Story Mode, Puzzles, Play, and Learn usage
  useEffect(() => {
    const w = window as Window & { gtag?: (...args: unknown[]) => void };
    if (typeof w.gtag === 'function') {
      w.gtag('event', 'page_view', {
        page_title: `Online Chess – ${activeTab.charAt(0).toUpperCase()}${activeTab.slice(1)}`,
        page_path: `/${activeTab}`,
      });
    }
  }, [activeTab]);

  const toast = useCallback((message: string, type: 'info' | 'success' | 'error' = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  useEffect(() => {
    applyBoardThemeToDocument(profile.theme);
  }, [profile.theme]);

  useEffect(() => {
    return () => {
      if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
      if (searchTimerRef.current) window.clearTimeout(searchTimerRef.current);
      onlineMatchUnsubRef.current?.();
      onlineChatUnsubRef.current?.();
    };
  }, []);

  const clearArenaTimers = useCallback(() => {
    if (botTimerRef.current) {
      window.clearTimeout(botTimerRef.current);
      botTimerRef.current = null;
    }
  }, []);

  const pushCloudAccount = useCallback(
    (
      prof: PlayerProfile,
      solved: number[],
      storyCompleted?: number[],
      realmOverride?: RealmSaveState,
      metaOverride?: AchievementMeta,
      passwordHashOverride?: string,
    ) => {
      if (!prof.loggedIn || prof.isAdmin || !fbRef.current) return;
      const key = sanitizeFirebaseKey(prof.email || prof.username);
      const storyIds = storyCompleted ?? storyCompletedIdsRef.current;
      const nextRealm = realmOverride ?? realmStateRef.current;
      const nextMeta = metaOverride ?? achievementMetaRef.current;
      const payload: Record<string, unknown> = {
        username: prof.username,
        email: prof.email || '',
        homeroom: prof.homeroom || '',
        avatar: prof.avatar,
        theme: prof.theme,
        pieceStyle: prof.pieceStyle,
        legalDots: prof.legalDots,
        soundFx: prof.soundFx,
        premoves: prof.premoves,
        elo: Number(prof.elo) || 1200,
        solvedIds: [...new Set(solved)],
        storyCompletedIds: [...new Set(storyIds)],
        realmState: nextRealm,
        achievementMeta: nextMeta,
        updatedAt: serverTimestamp(),
      };
      if (passwordHashOverride) {
        payload.passwordHash = passwordHashOverride;
      }
      update(ref(fbRef.current.db, `playerProfiles/${key}`), payload).catch(() => undefined);
    },
    [],
  );

  const syncCloudTournament = useCallback((t: ClubTournament) => {
    if (!fbRef.current) return;
    const key = sanitizeFirebaseKey(t.code);
    set(ref(fbRef.current.db, `clubTournaments/${key}`), t).catch(() => undefined);
  }, []);

  const solvedIdsRef = useRef(solvedIds);
  solvedIdsRef.current = solvedIds;
  const storyCompletedIdsRef = useRef(storyCompletedIds);
  storyCompletedIdsRef.current = storyCompletedIds;
  const realmStateRef = useRef(realmState);
  realmStateRef.current = realmState;
  const achievementMetaRef = useRef(achievementMeta);
  achievementMetaRef.current = achievementMeta;
  const startupSyncedKeyRef = useRef<string | null>(null);

  const persistClubTournaments = useCallback((next: ClubTournament[]) => {
    setClubTournaments(next);
    writeClubTournaments(next);
  }, []);

  const recordTournamentResult = useCallback(
    (tId: string, matchId: string, result: 'white' | 'black' | 'draw') => {
      setClubTournaments((prev) => {
        const next = prev.map((t) => {
          if (t.id !== tId) return t;
          const matches = t.matches.map((m) => {
            if (m.id !== matchId) return m;
            const winner =
              result === 'draw' ? 'draw' : result === 'white' ? m.white : m.black;
            return { ...m, winner };
          });
          const allDone = matches.length > 0 && matches.every((m) => Boolean(m.winner));
          const updated: ClubTournament = {
            ...t,
            matches,
            status: allDone ? 'completed' : 'active',
          };
          syncCloudTournament(updated);
          return updated;
        });
        writeClubTournaments(next);
        return next;
      });
      toast('Tournament result recorded.', 'success');
    },
    [syncCloudTournament, toast],
  );

  const applyBotElo = useCallback(
    (outcome: 'win' | 'draw' | 'loss', level: BotLevel) => {
      if (botEloAppliedRef.current) return;
      botEloAppliedRef.current = true;
      const meta = BOT_META[level] || BOT_META.medium;
      const delta =
        outcome === 'win' ? meta.winDelta : outcome === 'draw' ? meta.drawDelta : meta.lossDelta;
      setProfile((prev) => {
        const nextElo = Math.max(100, prev.elo + delta);
        const nextProfile = { ...prev, elo: nextElo };
        persistProfile(nextProfile);
        pushCloudAccount(nextProfile, solvedIdsRef.current);
        setLeaderboard(syncUserToLeaderboard(nextProfile));
        const sign = delta >= 0 ? `+${delta}` : `${delta}`;
        toast(`${meta.shortName}: ${sign} Elo (Now ${nextElo})`, delta >= 0 ? 'success' : 'info');
        return nextProfile;
      });
    },
    [pushCloudAccount, toast],
  );

  const detachOnlineListeners = useCallback(() => {
    onlineMatchUnsubRef.current?.();
    onlineMatchUnsubRef.current = null;
    onlineChatUnsubRef.current?.();
    onlineChatUnsubRef.current = null;
  }, []);

  const tryExecutePremoveRef = useRef<() => void>(() => undefined);

  const scheduleBotTurn = useCallback(
    (level: BotLevel, playerSide: PieceColor) => {
      if (botTimerRef.current) window.clearTimeout(botTimerRef.current);
      botTimerRef.current = window.setTimeout(() => {
        const c = chessRef.current;
        if (c.isGameOver() || c.turn() === playerSide) return;
        const move = chooseBotMove(c.fen(), level);
        if (!move) return;
        const applied = c.move({ from: move.from, to: move.to, promotion: move.promotion || 'q' });
        if (!applied) return;
        setArenaFen(c.fen());
        setArenaMoves(c.history());
        setArenaLastMove({ from: applied.from, to: applied.to });
        playSoundTone(profileRef.current.soundFx, Boolean(applied.captured));

        if (c.isGameOver()) {
          setPremove(null);
          if (c.isCheckmate()) {
            const winnerSide = c.turn() === 'w' ? 'black' : 'white';
            const won =
              (winnerSide === 'white' && playerSide === 'w') ||
              (winnerSide === 'black' && playerSide === 'b');
            applyBotElo(won ? 'win' : 'loss', level);
            setGameOver({
              title: 'Checkmate!',
              desc: `${winnerSide === 'white' ? 'White' : 'Black'} wins the match.`,
            });
          } else if (c.isStalemate()) {
            applyBotElo('draw', level);
            setGameOver({ title: 'Stalemate', desc: 'Game drawn by stalemate.' });
          } else {
            applyBotElo('draw', level);
            setGameOver({ title: 'Draw', desc: 'Game ended in a draw.' });
          }
          return;
        }

        if (premoveRef.current && profileRef.current.premoves) {
          window.setTimeout(() => tryExecutePremoveRef.current(), 60);
        }
      }, 420);
    },
    [applyBotElo],
  );

  const launchArena = useCallback(
    (cfg: ArenaLaunchConfig) => {
      clearArenaTimers();
      detachOnlineListeners();
      botEloAppliedRef.current = false;

      const freshChess = cfg.customFen ? new Chess(cfg.customFen) : new Chess();
      chessRef.current = freshChess;
      setArenaConfig(cfg);
      setArenaFen(freshChess.fen());
      setArenaMoves([]);
      setArenaOrientation(cfg.onlineColor || cfg.playerSide);
      setArenaSelectedSq(null);
      setArenaLegalMoves([]);
      setArenaLastMove(null);
      setPremove(null);
      setWhiteTime(cfg.timeSec || 300);
      setBlackTime(cfg.timeSec || 300);
      setGameOver(null);
      setPendingPromo(null);
      setChatMessages([]);
      setActiveTab('arena');
      window.scrollTo({ top: 0, behavior: 'smooth' });

      if (cfg.mode === 'online' && cfg.onlineMatchId && fbRef.current) {
        const { db, uid } = fbRef.current;
        const mRef = ref(db, `matches/${cfg.onlineMatchId}`);
        const handleMatchVal = (snap: { val: () => LiveMatchRecord | null }) => {
          const data = snap.val();
          if (!data) return;
          if (data.status === 'resigned' && data.resignedBy !== uid) {
            setPremove(null);
            setGameOver({ title: 'Opponent Resigned', desc: 'You win by resignation.' });
            return;
          }
          if (!data.fen || data.updatedBy === uid) return;
          try {
            const synced = new Chess(data.fen);
            chessRef.current = synced;
            setArenaFen(synced.fen());
            setArenaLastMove(data.lastMove || null);
            setArenaSelectedSq(null);
            setArenaLegalMoves([]);
            if (synced.isGameOver()) {
              setPremove(null);
              if (synced.isCheckmate()) {
                const winner = synced.turn() === 'w' ? 'Black' : 'White';
                setGameOver({ title: 'Checkmate!', desc: `${winner} wins the match.` });
              } else if (synced.isStalemate()) {
                setGameOver({ title: 'Stalemate', desc: 'Game drawn by stalemate.' });
              } else {
                setGameOver({ title: 'Draw', desc: 'Game ended in a draw.' });
              }
            } else if (
              synced.turn() === cfg.onlineColor &&
              premoveRef.current &&
              profileRef.current.premoves
            ) {
              window.setTimeout(() => tryExecutePremoveRef.current(), 40);
            }
          } catch {
            // ignore bad FEN
          }
        };
        onValue(mRef, handleMatchVal);
        onlineMatchUnsubRef.current = () => off(mRef, 'value', handleMatchVal);

        const chatQ = query(ref(db, `matches/${cfg.onlineMatchId}/chat`), limitToLast(50));
        const seenChat = new Set<string>();
        const handleChatChild = (snap: {
          key: string | null;
          val: () => Omit<ChatMessage, 'id'> | null;
        }) => {
          const msg = snap.val();
          const key = snap.key || `${Date.now()}`;
          if (!msg || seenChat.has(key)) return;
          seenChat.add(key);
          setChatMessages((prev) => [...prev, { id: key, ...msg }]);
        };
        onChildAdded(chatQ, handleChatChild);
        onlineChatUnsubRef.current = () => off(chatQ, 'child_added', handleChatChild);
      }

      if (cfg.mode === 'bot' && freshChess.turn() !== cfg.playerSide) {
        scheduleBotTurn(cfg.botLevel, cfg.playerSide);
      }
    },
    [clearArenaTimers, detachOnlineListeners, scheduleBotTurn],
  );

  // Arena clock ticking
  useEffect(() => {
    if (activeTab !== 'arena' || arenaConfig.timeSec === 0 || gameOver) return;
    const id = window.setInterval(() => {
      const c = chessRef.current;
      if (c.isGameOver()) return;
      if (c.turn() === 'w') {
        setWhiteTime((prev) => {
          if (prev <= 1) {
            if (arenaConfig.tournamentRef) {
              recordTournamentResult(
                arenaConfig.tournamentRef.tournamentId,
                arenaConfig.tournamentRef.matchId,
                'black',
              );
            } else if (arenaConfig.mode === 'bot') {
              applyBotElo(arenaConfig.playerSide === 'b' ? 'win' : 'loss', arenaConfig.botLevel);
            }
            setGameOver({ title: 'Time Expired', desc: 'Black wins on time.' });
            return 0;
          }
          return prev - 1;
        });
      } else {
        setBlackTime((prev) => {
          if (prev <= 1) {
            if (arenaConfig.tournamentRef) {
              recordTournamentResult(
                arenaConfig.tournamentRef.tournamentId,
                arenaConfig.tournamentRef.matchId,
                'white',
              );
            } else if (arenaConfig.mode === 'bot') {
              applyBotElo(arenaConfig.playerSide === 'w' ? 'win' : 'loss', arenaConfig.botLevel);
            }
            setGameOver({ title: 'Time Expired', desc: 'White wins on time.' });
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeTab, arenaConfig, gameOver, applyBotElo, recordTournamentResult]);

  const sendMpSignal = useCallback(async (targetUid: string, payload: Record<string, unknown>) => {
    const sess = fbRef.current;
    if (!sess) return;
    await push(ref(sess.db, `signals/${targetUid}`), {
      ...payload,
      senderId: sess.uid,
      senderName: profileRef.current.username,
      sentAt: Date.now(),
    });
  }, []);

  const updateMyPresence = useCallback(async (extra: Record<string, unknown> = {}) => {
    const sess = fbRef.current;
    if (!sess) return;
    await update(ref(sess.db, `presence/${sess.uid}`), {
      username: profileRef.current.username,
      avatar: profileRef.current.avatar,
      homeroom: profileRef.current.homeroom || '',
      roomCode: roomCodeRef.current || '',
      lookingForMatch: Boolean(searchingRef.current),
      inGame: activeTabRef.current === 'arena',
      lastSeen: serverTimestamp(),
      ...extra,
    });
  }, []);

  const createOnlineMatch = useCallback(
    async (opponentUid: string, opponentName: string, roomCode?: string) => {
      const sess = fbRef.current;
      if (!sess) return;
      const matchRef = push(ref(sess.db, 'matches'));
      const matchId = matchRef.key;
      if (!matchId) return;
      await set(matchRef, {
        fen: new Chess().fen(),
        whiteUid: sess.uid,
        blackUid: opponentUid,
        whiteName: profileRef.current.username,
        blackName: opponentName,
        status: 'playing',
        ...(roomCode ? { roomCode } : {}),
        createdAt: serverTimestamp(),
      });
      await sendMpSignal(opponentUid, {
        type: roomCode ? 'START_PARTY_MATCH' : 'START_ONLINE_MATCH',
        ...(roomCode ? { roomCode } : {}),
        matchId,
        color: 'b',
        opponentName: profileRef.current.username,
      });
      launchArena({
        mode: 'online',
        botLevel: selectedBot,
        playerSide: 'w',
        onlineColor: 'w',
        onlineMatchId: matchId,
        timeSec: 300,
        pillText: 'ONLINE MATCH',
        topName: opponentName,
        topAvatar: '♟',
        topSub: 'Online Opponent',
      });
    },
    [launchArena, selectedBot, sendMpSignal],
  );

  // Initialize Firebase RTDB presence, live matches, and signals
  useEffect(() => {
    let active = true;
    const cleanups: (() => void)[] = [];

    getFirebaseSession().then(async (session) => {
      if (!active || !session) return;
      const { db, uid } = session;
      fbRef.current = { db, uid };
      setFbReady(true);

      const myPresenceRef = ref(db, `presence/${uid}`);
      try {
        await set(myPresenceRef, {
          username: profileRef.current.username,
          avatar: profileRef.current.avatar,
          homeroom: profileRef.current.homeroom || '',
          roomCode: '',
          lookingForMatch: false,
          inGame: false,
          lastSeen: serverTimestamp(),
        });
        onDisconnect(myPresenceRef).remove();
      } catch {
        // ignore write errors
      }

      const presRef = ref(db, 'presence');
      const handlePres = (snap: { val: () => Record<string, { lastSeen?: number }> | null }) => {
        const now = Date.now();
        const all = snap.val() || {};
        const count = Object.values(all).filter(
          (p) => p && (!p.lastSeen || now - p.lastSeen < 20000),
        ).length;
        setOnlineCount(count);
      };
      onValue(presRef, handlePres);
      cleanups.push(() => off(presRef, 'value', handlePres));

      const matchesQ = query(ref(db, 'matches'), limitToLast(15));
      const handleMatches = (snap: { val: () => Record<string, LiveMatchRecord> | null }) => {
        setLiveMatchesMap(snap.val() || {});
      };
      onValue(matchesQ, handleMatches);
      cleanups.push(() => off(matchesQ, 'value', handleMatches));

      const sigRef = ref(db, `signals/${uid}`);
      const handleSignal = async (snap: {
        val: () => Record<string, unknown> | null;
        ref: ReturnType<typeof ref>;
      }) => {
        const msg = snap.val();
        remove(snap.ref).catch(() => undefined);
        if (!msg || typeof msg.senderId !== 'string' || msg.senderId === uid) return;

        if (msg.type === 'RANDOM_INVITE') {
          if (activeTabRef.current === 'arena' || pendingInviteRef.current) {
            await sendMpSignal(msg.senderId, {
              type: 'INVITE_RESPONSE',
              inviteId: msg.inviteId,
              accepted: false,
              responderName: profileRef.current.username,
            });
            return;
          }
          const fromName = String(msg.fromName || msg.senderName || 'Player');
          setPendingInvite({
            inviteId: String(msg.inviteId || ''),
            fromSessionId: msg.senderId,
            fromName,
            fromAvatar: String(msg.fromAvatar || '♞'),
          });
          toast(`Match request from ${fromName}.`, 'info');
          return;
        }

        if (msg.type === 'INVITE_RESPONSE') {
          if (msg.inviteId !== outgoingInviteIdRef.current) return;
          if (searchTimerRef.current) window.clearTimeout(searchTimerRef.current);
          setSearchingRandom(false);
          outgoingInviteIdRef.current = null;
          updateMyPresence({ lookingForMatch: false }).catch(() => undefined);
          if (msg.accepted) {
            const name = String(msg.responderName || 'Opponent');
            setSearchStatus({
              message: `${name} accepted. Starting match...`,
              colorClass: 'text-[#6ee7b7]',
            });
            createOnlineMatch(msg.senderId, name);
          } else {
            setSearchStatus({
              message: 'No opponent accepted. Try again in a moment.',
              colorClass: 'text-rose-400',
            });
          }
          return;
        }

        if (msg.type === 'START_ONLINE_MATCH' || msg.type === 'START_PARTY_MATCH') {
          if (msg.type === 'START_PARTY_MATCH' && msg.roomCode !== roomCodeRef.current) return;
          const color: PieceColor = msg.color === 'b' ? 'b' : 'w';
          launchArena({
            mode: 'online',
            botLevel: 'medium',
            playerSide: color,
            onlineColor: color,
            onlineMatchId: String(msg.matchId || ''),
            timeSec: 300,
            pillText: 'ONLINE MATCH',
            topName: String(msg.opponentName || 'Club Member'),
            topAvatar: '♟',
            topSub: 'Online Opponent',
          });
        }
      };
      onChildAdded(sigRef, handleSignal);
      cleanups.push(() => off(sigRef, 'child_added', handleSignal));

      const heartbeat = window.setInterval(() => {
        updateMyPresence().catch(() => undefined);
      }, 5000);
      cleanups.push(() => window.clearInterval(heartbeat));
    });

    return () => {
      active = false;
      cleanups.forEach((fn) => fn());
    };
  }, [createOnlineMatch, launchArena, sendMpSignal, toast, updateMyPresence]);

  // Pull & merge latest email-keyed progress once Firebase connects for returning signed-in players
  useEffect(() => {
    if (!fbReady || !fbRef.current || !profile.loggedIn || profile.isAdmin || !profile.email) return;
    const acctKey = getAccountKey(profile);
    if (startupSyncedKeyRef.current === acctKey) return;
    startupSyncedKeyRef.current = acctKey;

    const fbKey = sanitizeFirebaseKey(profile.email || profile.username);
    get(ref(fbRef.current.db, `playerProfiles/${fbKey}`))
      .then((snap) => {
        const remote = snap.val();
        if (!remote || typeof remote !== 'object') {
          pushCloudAccount(
            profile,
            solvedIdsRef.current,
            storyCompletedIdsRef.current,
            realmStateRef.current,
            achievementMetaRef.current,
          );
          return;
        }
        const mergedSolved = [
          ...new Set([
            ...solvedIdsRef.current,
            ...(Array.isArray(remote.solvedIds)
              ? remote.solvedIds.map(Number).filter((n: number) => n >= 1 && n <= 50)
              : []),
          ]),
        ];
        const mergedStory = [
          ...new Set([
            ...storyCompletedIdsRef.current,
            ...(Array.isArray(remote.storyCompletedIds)
              ? remote.storyCompletedIds.map(Number).filter((n: number) => n >= 1 && n <= 60)
              : []),
          ]),
        ];
        const mergedRealm = remote.realmState
          ? mergeRealmStates(realmStateRef.current, sanitizeRealmState(remote.realmState))
          : realmStateRef.current;
        const mergedMeta = remote.achievementMeta
          ? mergeAchievementMeta(achievementMetaRef.current, sanitizeAchievementMeta(remote.achievementMeta))
          : achievementMetaRef.current;

        const synced: PlayerProfile = {
          ...profile,
          elo: typeof remote.elo === 'number' ? Math.max(profile.elo, remote.elo) : profile.elo,
          homeroom: typeof remote.homeroom === 'string' && remote.homeroom ? remote.homeroom : profile.homeroom,
          avatar: typeof remote.avatar === 'string' && remote.avatar ? remote.avatar : profile.avatar,
          theme: typeof remote.theme === 'string' && remote.theme ? remote.theme : profile.theme,
          pieceStyle: typeof remote.pieceStyle === 'string' && remote.pieceStyle ? remote.pieceStyle : profile.pieceStyle,
          legalDots: typeof remote.legalDots === 'boolean' ? remote.legalDots : profile.legalDots,
          soundFx: typeof remote.soundFx === 'boolean' ? remote.soundFx : profile.soundFx,
          premoves: typeof remote.premoves === 'boolean' ? remote.premoves : profile.premoves,
        };
        const syncedKey = getAccountKey(synced);
        setProfile(synced);
        persistProfile(synced);
        applyBoardThemeToDocument(synced.theme);
        setSolvedIds(mergedSolved);
        saveSolvedPuzzles(synced, mergedSolved);
        setStoryCompletedIds(mergedStory);
        saveStoryProgress(synced, mergedStory);
        setRealmState(mergedRealm);
        saveRealmState(mergedRealm, syncedKey);
        setAchievementMeta(mergedMeta);
        saveAchievementMeta(mergedMeta, syncedKey);
        setLeaderboard(syncUserToLeaderboard(synced));
      })
      .catch(() => undefined);
  }, [fbReady, profile, pushCloudAccount]);

  useEffect(() => {
    if (fbReady) updateMyPresence().catch(() => undefined);
    const acctKey = getAccountKey(profile);
    if (activeTab === 'learn' && !achievementMeta.visitedLearn) {
      const next = { ...achievementMeta, visitedLearn: true };
      setAchievementMeta(next);
      saveAchievementMeta(next, acctKey);
      pushCloudAccount(profile, solvedIdsRef.current, storyCompletedIdsRef.current, realmStateRef.current, next);
    } else if (activeTab === 'watch' && !achievementMeta.watchedGame) {
      const next = { ...achievementMeta, watchedGame: true };
      setAchievementMeta(next);
      saveAchievementMeta(next, acctKey);
      pushCloudAccount(profile, solvedIdsRef.current, storyCompletedIdsRef.current, realmStateRef.current, next);
    }
  }, [activeTab, achievementMeta, fbReady, profile, pushCloudAccount, updateMyPresence]);

  const roomUnsubRef = useRef<(() => void) | null>(null);
  const watchPartyRoom = useCallback(
    (code: string) => {
      roomUnsubRef.current?.();
      const sess = fbRef.current;
      if (!sess) return;
      const rRef = ref(sess.db, `rooms/${code}`);
      const handleRoom = (snap: {
        val: () => { hostUid?: string; members?: Record<string, RoomMember> } | null;
      }) => {
        const room = snap.val();
        if (!room) {
          setCurrentRoomCode('');
          setRoomMembers({});
          setRoomHostUid('');
          toast('The private room has closed.', 'info');
          return;
        }
        setRoomMembers(room.members || {});
        setRoomHostUid(room.hostUid || '');
      };
      onValue(rRef, handleRoom);
      roomUnsubRef.current = () => off(rRef, 'value', handleRoom);
    },
    [toast],
  );

  // Move handling in Arena
  const applyArenaMove = useCallback(
    (from: string, to: string, promotion: 'q' | 'r' | 'b' | 'n' = 'q') => {
      const c = chessRef.current;
      let move: Move | null = null;
      try {
        move = c.move({ from, to, promotion });
      } catch {
        return;
      }
      if (!move) return;

      setArenaFen(c.fen());
      setArenaMoves(c.history());
      setArenaSelectedSq(null);
      setArenaLegalMoves([]);
      setArenaLastMove({ from: move.from, to: move.to });
      if (arenaConfig.mode === 'local') {
        setArenaOrientation(c.turn());
      }
      playSoundTone(profile.soundFx, Boolean(move.captured));

      if (arenaConfig.mode === 'online' && arenaConfig.onlineMatchId && fbRef.current) {
        update(ref(fbRef.current.db, `matches/${arenaConfig.onlineMatchId}`), {
          fen: c.fen(),
          lastMove: { from: move.from, to: move.to },
          updatedBy: fbRef.current.uid,
          updatedAt: serverTimestamp(),
        }).catch(() => toast('Move could not sync. Check your connection.', 'error'));
      }

      if (c.isGameOver()) {
        clearArenaTimers();
        if (c.isCheckmate()) {
          const winnerSide = c.turn() === 'w' ? 'black' : 'white';
          if (arenaConfig.tournamentRef) {
            recordTournamentResult(
              arenaConfig.tournamentRef.tournamentId,
              arenaConfig.tournamentRef.matchId,
              winnerSide,
            );
          } else if (arenaConfig.mode === 'bot') {
            const won =
              (winnerSide === 'white' && arenaConfig.playerSide === 'w') ||
              (winnerSide === 'black' && arenaConfig.playerSide === 'b');
            applyBotElo(won ? 'win' : 'loss', arenaConfig.botLevel);
          }
          setGameOver({
            title: 'Checkmate!',
            desc: `${winnerSide === 'white' ? 'White' : 'Black'} wins the match.`,
          });
        } else if (c.isStalemate()) {
          if (arenaConfig.tournamentRef) {
            recordTournamentResult(
              arenaConfig.tournamentRef.tournamentId,
              arenaConfig.tournamentRef.matchId,
              'draw',
            );
          } else if (arenaConfig.mode === 'bot') {
            applyBotElo('draw', arenaConfig.botLevel);
          }
          setGameOver({ title: 'Stalemate', desc: 'Game drawn by stalemate.' });
        } else {
          if (arenaConfig.tournamentRef) {
            recordTournamentResult(
              arenaConfig.tournamentRef.tournamentId,
              arenaConfig.tournamentRef.matchId,
              'draw',
            );
          } else if (arenaConfig.mode === 'bot') {
            applyBotElo('draw', arenaConfig.botLevel);
          }
          setGameOver({ title: 'Draw', desc: 'Game ended in a draw.' });
        }
        return;
      }

      if (arenaConfig.mode === 'bot' && c.turn() !== arenaConfig.playerSide) {
        scheduleBotTurn(arenaConfig.botLevel, arenaConfig.playerSide);
      }
    },
    [
      applyBotElo,
      arenaConfig,
      clearArenaTimers,
      profile.soundFx,
      recordTournamentResult,
      scheduleBotTurn,
      toast,
    ],
  );

  tryExecutePremoveRef.current = () => {
    const pm = premoveRef.current;
    setPremove(null);
    if (!pm || !profileRef.current.premoves) return;
    const c = chessRef.current;
    if (c.isGameOver()) return;
    const myColor =
      arenaConfig.mode === 'online' ? arenaConfig.onlineColor : arenaConfig.playerSide;
    if (!myColor || c.turn() !== myColor) return;
    const legal = c.moves({
      square: pm.from as Parameters<typeof c.moves>[0]['square'],
      verbose: true,
    });
    const match = legal.find((m) => m.to === pm.to);
    if (!match) return;
    applyArenaMove(pm.from, pm.to, 'q');
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && premoveRef.current) {
        setPremove(null);
        setArenaSelectedSq(null);
        setArenaLegalMoves([]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleArenaSquareClick = (sq: string) => {
    const c = chessRef.current;
    if (c.isGameOver() || gameOver) return;

    const myColor: PieceColor | null | undefined =
      arenaConfig.mode === 'online'
        ? arenaConfig.onlineColor
        : arenaConfig.mode === 'bot'
        ? arenaConfig.playerSide
        : null;
    const isMyTurn = !myColor || c.turn() === myColor;

    if (!isMyTurn && myColor && (arenaConfig.mode === 'bot' || arenaConfig.mode === 'online')) {
      if (!profile.premoves) return;
      if (arenaSelectedSq) {
        if (arenaSelectedSq === sq) {
          setArenaSelectedSq(null);
          setPremove(null);
          return;
        }
        const clickedPiece = c.get(sq as Parameters<typeof c.get>[0]);
        if (clickedPiece && clickedPiece.color === myColor) {
          setArenaSelectedSq(sq);
          setPremove(null);
          return;
        }
        setPremove({ from: arenaSelectedSq, to: sq });
        setArenaSelectedSq(null);
        setArenaLegalMoves([]);
        return;
      }
      const piece = c.get(sq as Parameters<typeof c.get>[0]);
      if (piece && piece.color === myColor) {
        setArenaSelectedSq(sq);
        setArenaLegalMoves([]);
      } else {
        setPremove(null);
        setArenaSelectedSq(null);
      }
      return;
    }

    const chosen = arenaLegalMoves.find((m) => m.to === sq);
    if (chosen) {
      setPremove(null);
      if (chosen.flags.includes('p')) {
        setPendingPromo({ from: chosen.from, to: chosen.to });
        return;
      }
      applyArenaMove(chosen.from, chosen.to, 'q');
      return;
    }

    const piece = c.get(sq as Parameters<typeof c.get>[0]);
    if (piece && piece.color === c.turn()) {
      setArenaSelectedSq(sq);
      setArenaLegalMoves(
        c.moves({ square: sq as Parameters<typeof c.moves>[0]['square'], verbose: true }),
      );
    } else {
      setArenaSelectedSq(null);
      setArenaLegalMoves([]);
    }
  };

  const watchableGames = useMemo<WatchableGame[]>(() => {
    const list: WatchableGame[] = [];
    Object.entries(liveMatchesMap).forEach(([id, m]) => {
      if (m && m.fen) {
        list.push({
          id: `fb_${id}`,
          title: `${m.whiteName || 'White'} vs ${m.blackName || 'Black'}`,
          whiteName: m.whiteName || 'White',
          blackName: m.blackName || 'Black',
          fen: m.fen,
          status: m.status === 'playing' ? 'LIVE ONLINE' : 'FINISHED',
          moves: [],
        });
      }
    });
    if (arenaMoves.length > 0) {
      const bottom = profile.username;
      list.push({
        id: 'local_arena',
        title: `${bottom} vs ${arenaConfig.topName}`,
        whiteName: arenaConfig.playerSide === 'w' ? bottom : arenaConfig.topName,
        blackName: arenaConfig.playerSide === 'w' ? arenaConfig.topName : bottom,
        fen: arenaFen,
        status: gameOver ? 'FINISHED' : 'LIVE ARENA',
        moves: arenaMoves,
      });
    }
    return list;
  }, [liveMatchesMap, arenaMoves, arenaConfig, arenaFen, gameOver, profile.username]);

  // Matchmaking & room handlers
  const handleFindRandom = async () => {
    if (isPlayerBanned(profile.username, bannedPlayers)) {
      toast('Banned players cannot join online matchmaking.', 'error');
      return;
    }
    const sess = fbRef.current;
    if (!sess) {
      setSearchStatus({
        message: 'Online service connecting or unavailable. Try Bot Play or Local 2-Player.',
        colorClass: 'text-slate-400',
      });
      return;
    }
    if (searchingRandom) return;

    const snap = await get(ref(sess.db, 'presence'));
    const all = (snap.val() || {}) as Record<string, { inGame?: boolean; lastSeen?: number }>;
    const candidates = Object.entries(all).filter(
      ([uid, p]) =>
        uid !== sess.uid && p && !p.inGame && (!p.lastSeen || Date.now() - p.lastSeen < 20000),
    );

    setSearchingRandom(true);
    await updateMyPresence({ lookingForMatch: true });

    if (!candidates.length) {
      setSearchStatus({
        message: 'Searching the lobby for another available player...',
        colorClass: 'text-[#e6cd8d]',
      });
      searchTimerRef.current = window.setTimeout(() => {
        setSearchingRandom(false);
        updateMyPresence({ lookingForMatch: false }).catch(() => undefined);
        setSearchStatus({
          message: 'No opponent accepted. Try again in a moment.',
          colorClass: 'text-rose-400',
        });
      }, 12000);
      return;
    }

    const [targetUid] = candidates[Math.floor(Math.random() * candidates.length)];
    const inviteId = `inv_${Math.random().toString(36).slice(2, 10)}`;
    outgoingInviteIdRef.current = inviteId;
    setSearchStatus({
      message: 'Match request sent — waiting for the other player...',
      colorClass: 'text-[#e6cd8d]',
    });
    await sendMpSignal(targetUid, {
      type: 'RANDOM_INVITE',
      inviteId,
      fromName: profile.username,
      fromAvatar: profile.avatar,
    });
    searchTimerRef.current = window.setTimeout(() => {
      if (searchingRef.current) {
        setSearchingRandom(false);
        outgoingInviteIdRef.current = null;
        updateMyPresence({ lookingForMatch: false }).catch(() => undefined);
        setSearchStatus({
          message: 'No opponent accepted. Try again in a moment.',
          colorClass: 'text-rose-400',
        });
      }
    }, 20000);
  };

  const handleCancelRandom = async () => {
    if (searchTimerRef.current) window.clearTimeout(searchTimerRef.current);
    setSearchingRandom(false);
    outgoingInviteIdRef.current = null;
    await updateMyPresence({ lookingForMatch: false });
    setSearchStatus({ message: 'Match search cancelled.', colorClass: 'text-slate-400' });
  };

  const handleRespondInvite = async (accepted: boolean) => {
    const inv = pendingInvite;
    setPendingInvite(null);
    if (!inv) return;
    await sendMpSignal(inv.fromSessionId, {
      type: 'INVITE_RESPONSE',
      inviteId: inv.inviteId,
      accepted,
      responderName: profile.username,
    });
    toast(
      accepted ? 'Match accepted. Connecting to opponent...' : 'Match declined.',
      accepted ? 'success' : 'info',
    );
  };

  const handleCreatePartyRoom = async (rawCode: string) => {
    const sess = fbRef.current;
    if (!sess) {
      toast('Online service is unavailable right now.', 'error');
      return;
    }
    let code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (isInappropriateText(code)) {
      toast('Please choose an appropriate room code.', 'error');
      return;
    }
    if (!code) code = `GOLD${Math.floor(1000 + Math.random() * 9000)}`;
    if (code.length < 4) {
      toast('Room codes must be at least 4 characters.', 'error');
      return;
    }
    const rRef = ref(sess.db, `rooms/${code}`);
    const existing = await get(rRef);
    if (existing.exists()) {
      toast('That room code is already in use. Choose another.', 'error');
      return;
    }
    setCurrentRoomCode(code);
    await set(rRef, {
      hostUid: sess.uid,
      createdAt: serverTimestamp(),
      members: {
        [sess.uid]: {
          username: profile.username,
          avatar: profile.avatar,
          joinedAt: serverTimestamp(),
        },
      },
    });
    watchPartyRoom(code);
    await updateMyPresence({ roomCode: code });
    toast(`Private room ${code} created. Share the code with your opponent.`, 'success');
  };

  const handleJoinPartyRoom = async (rawCode: string) => {
    const sess = fbRef.current;
    if (!sess) {
      toast('Online service is unavailable right now.', 'error');
      return;
    }
    const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!code) {
      toast('Enter a room code to join.', 'error');
      return;
    }
    if (isInappropriateText(code)) {
      toast('Please choose an appropriate room code.', 'error');
      return;
    }
    const rRef = ref(sess.db, `rooms/${code}`);
    const snap = await get(rRef);
    if (!snap.exists()) {
      toast('Room not found. Check the code with your friend.', 'error');
      return;
    }
    const members = (snap.val()?.members || {}) as Record<string, RoomMember>;
    if (!members[sess.uid] && Object.keys(members).length >= 2) {
      toast('That room already has two players.', 'error');
      return;
    }
    setCurrentRoomCode(code);
    await set(ref(sess.db, `rooms/${code}/members/${sess.uid}`), {
      username: profile.username,
      avatar: profile.avatar,
      joinedAt: serverTimestamp(),
    });
    watchPartyRoom(code);
    await updateMyPresence({ roomCode: code });
    toast(`Joined private room ${code}.`, 'success');
  };

  const handleLeavePartyRoom = async () => {
    const sess = fbRef.current;
    if (!sess || !currentRoomCode) return;
    const code = currentRoomCode;
    await remove(ref(sess.db, `rooms/${code}/members/${sess.uid}`));
    const snap = await get(ref(sess.db, `rooms/${code}/members`));
    if (!snap.exists()) await remove(ref(sess.db, `rooms/${code}`));
    roomUnsubRef.current?.();
    roomUnsubRef.current = null;
    setCurrentRoomCode('');
    setRoomMembers({});
    setRoomHostUid('');
    await updateMyPresence({ roomCode: '' });
    toast('Left private room.', 'info');
  };

  const handleStartPartyMatch = async () => {
    const sess = fbRef.current;
    if (!sess || !currentRoomCode) return;
    const snap = await get(ref(sess.db, `rooms/${currentRoomCode}/members`));
    const members = (snap.val() || {}) as Record<string, RoomMember>;
    const ids = Object.keys(members);
    if (ids.length !== 2 || !ids.includes(sess.uid)) {
      toast('A private match needs exactly two players in the room.', 'error');
      return;
    }
    const oppUid = ids.find((id) => id !== sess.uid)!;
    const oppName = members[oppUid]?.username || 'Opponent';
    await createOnlineMatch(oppUid, oppName, currentRoomCode);
  };

  // Club Tournament organizer handlers
  const handleCreateClubTournament = (input: {
    name: string;
    format: TournamentFormat;
    startTime: string;
    timeControlSec: number;
  }) => {
    if (isInappropriateText(input.name)) {
      toast('Please choose an appropriate tournament name.', 'error');
      return;
    }
    const created: ClubTournament = {
      id: `ct_${Date.now()}`,
      code: generateTournamentCode(),
      name: input.name,
      host: profile.username,
      format: input.format,
      startTime: input.startTime,
      timeControlSec: input.timeControlSec,
      players: [profile.username],
      invited: [],
      matches: [],
      status: 'scheduled',
      createdAt: Date.now(),
    };
    const next = [created, ...clubTournaments];
    persistClubTournaments(next);
    syncCloudTournament(created);
    toast(`Tournament "${created.name}" created (Code: ${created.code}).`, 'success');
  };

  const handleJoinTournamentByCode = async (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) {
      toast('Enter an invite code first.', 'error');
      return;
    }
    const localIdx = clubTournaments.findIndex((t) => t.code.toUpperCase() === code);
    if (localIdx >= 0) {
      const target = clubTournaments[localIdx];
      if (!target.players.includes(profile.username)) {
        const updated = { ...target, players: [...target.players, profile.username] };
        const next = clubTournaments.map((t, i) => (i === localIdx ? updated : t));
        persistClubTournaments(next);
        syncCloudTournament(updated);
      }
      toast(`Joined "${target.name}".`, 'success');
      return;
    }
    if (fbRef.current) {
      try {
        const snap = await get(ref(fbRef.current.db, `clubTournaments/${sanitizeFirebaseKey(code)}`));
        const remote = snap.val() as ClubTournament | null;
        if (remote && remote.code) {
          const players = Array.isArray(remote.players) ? remote.players : [];
          const updated: ClubTournament = {
            ...remote,
            players: players.includes(profile.username)
              ? players
              : [...players, profile.username],
            invited: Array.isArray(remote.invited) ? remote.invited : [],
            matches: Array.isArray(remote.matches) ? remote.matches : [],
          };
          const next = [updated, ...clubTournaments];
          persistClubTournaments(next);
          syncCloudTournament(updated);
          toast(`Joined "${updated.name}".`, 'success');
          return;
        }
      } catch {
        // ignore read errors
      }
    }
    toast('Tournament code not found.', 'error');
  };

  const handleInviteToClubTournament = (tId: string, rawName: string) => {
    const clean = rawName.trim();
    if (!clean) {
      toast('Enter a player name.', 'error');
      return;
    }
    if (isInappropriateText(clean)) {
      toast('Please enter an appropriate player name.', 'error');
      return;
    }
    const next = clubTournaments.map((t) => {
      if (t.id !== tId) return t;
      if (t.players.some((p) => p.toLowerCase() === clean.toLowerCase())) return t;
      const updated: ClubTournament = {
        ...t,
        players: [...t.players, clean],
        invited: t.invited.includes(clean) ? t.invited : [...t.invited, clean],
      };
      syncCloudTournament(updated);
      return updated;
    });
    persistClubTournaments(next);
    toast(`Added ${clean} to the tournament.`, 'success');
  };

  const handleRemoveFromClubTournament = (tId: string, playerName: string) => {
    const next = clubTournaments.map((t) => {
      if (t.id !== tId) return t;
      const updated: ClubTournament = {
        ...t,
        players: t.players.filter((p) => p !== playerName),
      };
      syncCloudTournament(updated);
      return updated;
    });
    persistClubTournaments(next);
  };

  const handleStartClubTournament = (tId: string) => {
    const target = clubTournaments.find((t) => t.id === tId);
    if (!target) return;
    if (target.players.length < 2) {
      toast('Add at least 2 players before generating pairings.', 'error');
      return;
    }
    const matches = buildTournamentMatches(target.players, target.format);
    const updated: ClubTournament = { ...target, matches, status: 'active' };
    const next = clubTournaments.map((t) => (t.id === tId ? updated : t));
    persistClubTournaments(next);
    syncCloudTournament(updated);
    toast(`Pairings generated for "${target.name}".`, 'success');
  };

  const handlePlayTournamentMatch = (tId: string, matchId: string) => {
    const t = clubTournaments.find((item) => item.id === tId);
    const m = t?.matches.find((item) => item.id === matchId);
    if (!t || !m || m.black === 'BYE') return;
    launchArena({
      mode: 'local',
      botLevel: selectedBot,
      playerSide: 'w',
      timeSec: t.timeControlSec,
      pillText: `${t.code} · R${m.round}`,
      topName: `${m.black} (Black)`,
      topAvatar: '♚',
      topSub: t.name,
      bottomName: `${m.white} (White)`,
      bottomAvatar: '♔',
      bottomSub: t.name,
      tournamentRef: { tournamentId: t.id, matchId: m.id },
    });
  };

  const handleDeleteClubTournament = (tId: string) => {
    const target = clubTournaments.find((t) => t.id === tId);
    const next = clubTournaments.filter((t) => t.id !== tId);
    persistClubTournaments(next);
    if (target && fbRef.current) {
      remove(ref(fbRef.current.db, `clubTournaments/${sanitizeFirebaseKey(target.code)}`)).catch(
        () => undefined,
      );
    }
    toast('Tournament deleted.', 'info');
  };

  const handleStartBotMatch = (side: 'w' | 'b' | 'random', timeSec: number) => {
    const resolvedSide: PieceColor = side === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : side;
    const meta = BOT_META[selectedBot];
    launchArena({
      mode: 'bot',
      botLevel: selectedBot,
      playerSide: resolvedSide,
      timeSec,
      pillText: `VS ${meta.label.toUpperCase()}`,
      topName: meta.label,
      topAvatar:
        selectedBot === 'easy'
          ? '🤖'
          : selectedBot === 'medium'
          ? '⚔️'
          : selectedBot === 'hard'
          ? '🛡️'
          : '👑',
      topSub: meta.sub,
    });
  };

  const handleStartLocalMatch = () => {
    launchArena({
      mode: 'local',
      botLevel: selectedBot,
      playerSide: 'w',
      timeSec: 0,
      pillText: 'LOCAL 2-PLAYER',
      topName: 'Player 2 (Black)',
      topAvatar: '♚',
      topSub: 'Playing on this device',
    });
  };

  const handleSendChat = async (text: string) => {
    if (text.length > 120) {
      toast('Messages must be 120 characters or fewer.', 'error');
      return;
    }
    if (isInappropriateText(text)) {
      toast('Please keep chat respectful.', 'error');
      return;
    }
    if (arenaConfig.mode !== 'online' || !arenaConfig.onlineMatchId || !fbRef.current) return;
    try {
      await push(ref(fbRef.current.db, `matches/${arenaConfig.onlineMatchId}/chat`), {
        uid: fbRef.current.uid,
        username: profile.username.slice(0, 24),
        text,
        createdAt: serverTimestamp(),
      });
    } catch {
      toast('Message could not be sent. Check your connection.', 'error');
    }
  };

  // Account & Profile handlers (keyed by email so puzzles, Story Mode, and achievements sync everywhere)
  const handleAuth = async (
    mode: 'login' | 'signup',
    rawName: string,
    rawEmail: string,
    rawPassword: string,
  ): Promise<boolean> => {
    const nameInput = rawName.trim();
    const emailInput = rawEmail.trim().toLowerCase();
    const passInput = rawPassword.trim();
    const identifier = emailInput || nameInput.toLowerCase();

    if (mode === 'signup') {
      if (!nameInput || !emailInput || !passInput) {
        toast('Please enter your username, email, and password.', 'error');
        return false;
      }
      if (!emailInput.includes('@') || !emailInput.includes('.')) {
        toast('Please enter a valid email address.', 'error');
        return false;
      }
    } else {
      if (!identifier || !passInput) {
        toast('Please enter your email and password.', 'error');
        return false;
      }
    }

    if (nameInput && isInappropriateText(nameInput)) {
      toast('Please choose an appropriate display name.', 'error');
      return false;
    }
    if (isPlayerBanned(identifier, bannedPlayers) || (nameInput && isPlayerBanned(nameInput, bannedPlayers))) {
      toast('This account has been banned by Staff.', 'error');
      return false;
    }

    // Preserve Admin sign-in by email or admin name
    if (
      (identifier === 'austin anish' ||
        identifier === 'austinanish2013@gmail.com' ||
        nameInput.toLowerCase() === 'austin anish') &&
      passInput === ADMIN_PIN
    ) {
      const next: PlayerProfile = {
        ...profile,
        username: 'Austin Anish',
        email: 'austinanish2013@gmail.com',
        homeroom: 'Admin',
        avatar: '👑',
        isAdmin: true,
        loggedIn: true,
      };
      const nextKey = getAccountKey(next);
      setProfile(next);
      persistProfile(next);
      setSolvedIds(loadSolvedPuzzles(next));
      setStoryCompletedIds(loadStoryProgress(next));
      setRealmState(loadRealmState(nextKey));
      setAchievementMeta(loadAchievementMeta(nextKey));
      setLeaderboard(syncUserToLeaderboard(next));
      setActiveTab('lobby');
      toast('Admin signed in', 'success');
      return true;
    }

    const passHash = await hashPassword(passInput);
    const accounts = readLocalAccounts();

    if (mode === 'signup') {
      if (isAdminUserName(nameInput)) {
        toast('That name is reserved.', 'error');
        return false;
      }
      if (
        accounts.some(
          (a) =>
            a.email.toLowerCase() === emailInput ||
            a.username.toLowerCase() === nameInput.toLowerCase(),
        )
      ) {
        toast('That account already exists. Try Log In with your email.', 'error');
        return false;
      }
      if (fbRef.current) {
        try {
          const checkSnap = await get(
            ref(fbRef.current.db, `playerProfiles/${sanitizeFirebaseKey(emailInput)}`),
          );
          if (checkSnap.exists()) {
            toast('An account with this email already exists. Try Log In.', 'error');
            return false;
          }
        } catch {
          // Continue with local signup if offline
        }
      }
      accounts.push({
        username: nameInput,
        email: emailInput,
        password: passInput,
        isAdmin: false,
        elo: 1200,
      });
      writeLocalAccounts(accounts);
      const next: PlayerProfile = {
        ...profile,
        username: nameInput,
        email: emailInput,
        isAdmin: false,
        elo: 1200,
        loggedIn: true,
      };
      const nextKey = getAccountKey(next);
      const nextSolved = loadSolvedPuzzles(next);
      const nextStory = loadStoryProgress(next);
      const nextRealm = loadRealmState(nextKey);
      const nextMeta = loadAchievementMeta(nextKey);
      startupSyncedKeyRef.current = nextKey;
      setProfile(next);
      persistProfile(next);
      setSolvedIds(nextSolved);
      setStoryCompletedIds(nextStory);
      setRealmState(nextRealm);
      setAchievementMeta(nextMeta);
      pushCloudAccount(next, nextSolved, nextStory, nextRealm, nextMeta, passHash);
      setLeaderboard(syncUserToLeaderboard(next));
      toast(`Welcome, ${nameInput}! Puzzles, Story Mode & achievements are linked to ${emailInput}.`, 'success');
      return true;
    }

    // Log In flow: match local account first, then fall back to Firebase RTDB lookup by email for cross-device recovery
    const localMatch = accounts.find(
      (a) =>
        a.email.toLowerCase() === identifier ||
        a.username.toLowerCase() === identifier,
    );

    if (localMatch && localMatch.password !== passInput) {
      toast('Incorrect password for this email.', 'error');
      return false;
    }

    if (!localMatch) {
      if (!fbRef.current) {
        toast('Account not found on this device. Connect online to sync by email.', 'error');
        return false;
      }
      try {
        const key = sanitizeFirebaseKey(identifier);
        const snap = await get(ref(fbRef.current.db, `playerProfiles/${key}`));
        const remote = snap.val();
        if (!remote || typeof remote !== 'object') {
          toast('No account found for that email. Try Sign Up first.', 'error');
          return false;
        }
        if (remote.passwordHash && remote.passwordHash !== passHash) {
          toast('Incorrect password for this email.', 'error');
          return false;
        }
        const remoteEmail = (typeof remote.email === 'string' && remote.email ? remote.email : identifier).toLowerCase();
        const remoteUsername = typeof remote.username === 'string' && remote.username ? remote.username : remoteEmail.split('@')[0];
        if (isPlayerBanned(remoteUsername, bannedPlayers) || isPlayerBanned(remoteEmail, bannedPlayers)) {
          toast('This account has been banned by Staff.', 'error');
          return false;
        }
        const remoteElo = typeof remote.elo === 'number' ? remote.elo : 1200;
        const recovered: PlayerProfile = {
          ...profile,
          username: remoteUsername,
          email: remoteEmail,
          homeroom: typeof remote.homeroom === 'string' ? remote.homeroom : '',
          avatar: typeof remote.avatar === 'string' ? remote.avatar : profile.avatar,
          theme: typeof remote.theme === 'string' ? remote.theme : profile.theme,
          pieceStyle: typeof remote.pieceStyle === 'string' ? remote.pieceStyle : profile.pieceStyle,
          legalDots: typeof remote.legalDots === 'boolean' ? remote.legalDots : profile.legalDots,
          soundFx: typeof remote.soundFx === 'boolean' ? remote.soundFx : profile.soundFx,
          premoves: typeof remote.premoves === 'boolean' ? remote.premoves : profile.premoves,
          isAdmin: false,
          elo: remoteElo,
          loggedIn: true,
        };
        const recoveredKey = getAccountKey(recovered);
        const recoveredSolved: number[] = Array.isArray(remote.solvedIds)
          ? Array.from(
              new Set<number>(
                remote.solvedIds.map(Number).filter((n: number) => n >= 1 && n <= 50),
              ),
            )
          : loadSolvedPuzzles(recovered);
        const recoveredStory: number[] = Array.isArray(remote.storyCompletedIds)
          ? Array.from(
              new Set<number>(
                remote.storyCompletedIds.map(Number).filter((n: number) => n >= 1 && n <= 60),
              ),
            )
          : loadStoryProgress(recovered);
        const recoveredRealm = remote.realmState
          ? sanitizeRealmState(remote.realmState)
          : loadRealmState(recoveredKey);
        const recoveredMeta = remote.achievementMeta
          ? sanitizeAchievementMeta(remote.achievementMeta)
          : loadAchievementMeta(recoveredKey);

        // Cache locally so offline sign-ins keep working on this browser
        accounts.push({
          username: remoteUsername,
          email: remoteEmail,
          password: passInput,
          isAdmin: false,
          elo: remoteElo,
        });
        writeLocalAccounts(accounts);

        startupSyncedKeyRef.current = recoveredKey;
        setProfile(recovered);
        persistProfile(recovered);
        applyBoardThemeToDocument(recovered.theme);
        setSolvedIds(recoveredSolved);
        saveSolvedPuzzles(recovered, recoveredSolved);
        setStoryCompletedIds(recoveredStory);
        saveStoryProgress(recovered, recoveredStory);
        setRealmState(recoveredRealm);
        saveRealmState(recoveredRealm, recoveredKey);
        setAchievementMeta(recoveredMeta);
        saveAchievementMeta(recoveredMeta, recoveredKey);
        setLeaderboard(syncUserToLeaderboard(recovered));
        if (!remote.passwordHash) {
          pushCloudAccount(recovered, recoveredSolved, recoveredStory, recoveredRealm, recoveredMeta, passHash);
        }
        toast(`Welcome back, ${remoteUsername}! Restored puzzles, Story Mode & achievements.`, 'success');
        return true;
      } catch {
        toast('Could not reach cloud save. Please check your connection and try again.', 'error');
        return false;
      }
    }

    if (isPlayerBanned(localMatch.username, bannedPlayers) || isPlayerBanned(localMatch.email, bannedPlayers)) {
      toast('This account has been banned by Staff.', 'error');
      return false;
    }

    const next: PlayerProfile = {
      ...profile,
      username: localMatch.username,
      email: localMatch.email.toLowerCase(),
      isAdmin: Boolean(localMatch.isAdmin),
      elo: typeof localMatch.elo === 'number' ? localMatch.elo : 1200,
      loggedIn: true,
    };
    const nextKey = getAccountKey(next);
    const localSolved = loadSolvedPuzzles(next);
    const localStory = loadStoryProgress(next);
    const localRealm = loadRealmState(nextKey);
    const localMeta = loadAchievementMeta(nextKey);
    startupSyncedKeyRef.current = nextKey;
    setProfile(next);
    persistProfile(next);
    setSolvedIds(localSolved);
    setStoryCompletedIds(localStory);
    setRealmState(localRealm);
    setAchievementMeta(localMeta);
    setLeaderboard(syncUserToLeaderboard(next));

    if (fbRef.current && !next.isAdmin) {
      const key = sanitizeFirebaseKey(next.email || next.username);
      get(ref(fbRef.current.db, `playerProfiles/${key}`))
        .then((snap) => {
          const remote = snap.val();
          if (!remote) {
            pushCloudAccount(next, localSolved, localStory, localRealm, localMeta, passHash);
            return;
          }
          const mergedSolved = [
            ...new Set([
              ...localSolved,
              ...(Array.isArray(remote.solvedIds)
                ? remote.solvedIds.map(Number).filter((n: number) => n >= 1 && n <= 50)
                : []),
            ]),
          ];
          const mergedStory = [
            ...new Set([
              ...localStory,
              ...(Array.isArray(remote.storyCompletedIds)
                ? remote.storyCompletedIds.map(Number).filter((n: number) => n >= 1 && n <= 60)
                : []),
            ]),
          ];
          const mergedRealm = remote.realmState
            ? mergeRealmStates(localRealm, sanitizeRealmState(remote.realmState))
            : localRealm;
          const mergedMeta = remote.achievementMeta
            ? mergeAchievementMeta(localMeta, sanitizeAchievementMeta(remote.achievementMeta))
            : localMeta;
          const cloudElo = typeof remote.elo === 'number' ? Math.max(next.elo, remote.elo) : next.elo;
          const synced: PlayerProfile = {
            ...next,
            elo: cloudElo,
            homeroom: typeof remote.homeroom === 'string' && remote.homeroom ? remote.homeroom : next.homeroom,
            avatar: typeof remote.avatar === 'string' && remote.avatar ? remote.avatar : next.avatar,
            theme: typeof remote.theme === 'string' && remote.theme ? remote.theme : next.theme,
            pieceStyle: typeof remote.pieceStyle === 'string' && remote.pieceStyle ? remote.pieceStyle : next.pieceStyle,
            legalDots: typeof remote.legalDots === 'boolean' ? remote.legalDots : next.legalDots,
            soundFx: typeof remote.soundFx === 'boolean' ? remote.soundFx : next.soundFx,
            premoves: typeof remote.premoves === 'boolean' ? remote.premoves : next.premoves,
          };
          const syncedKey = getAccountKey(synced);
          setProfile(synced);
          persistProfile(synced);
          applyBoardThemeToDocument(synced.theme);
          setSolvedIds(mergedSolved);
          saveSolvedPuzzles(synced, mergedSolved);
          setStoryCompletedIds(mergedStory);
          saveStoryProgress(synced, mergedStory);
          setRealmState(mergedRealm);
          saveRealmState(mergedRealm, syncedKey);
          setAchievementMeta(mergedMeta);
          saveAchievementMeta(mergedMeta, syncedKey);
          setLeaderboard(syncUserToLeaderboard(synced));
          pushCloudAccount(
            synced,
            mergedSolved,
            mergedStory,
            mergedRealm,
            mergedMeta,
            remote.passwordHash ? undefined : passHash,
          );
        })
        .catch(() => undefined);
    }

    toast(`Signed in as ${localMatch.username} (${next.elo} Elo).`, 'success');
    return true;
  };

  const handleLogout = () => {
    startupSyncedKeyRef.current = null;
    const next: PlayerProfile = {
      ...profile,
      loggedIn: false,
      isAdmin: false,
      username: 'GuestPlayer',
      email: '',
      homeroom: '',
      avatar: '♞',
      elo: 1200,
    };
    const guestKey = getAccountKey(next);
    setProfile(next);
    persistProfile(next);
    setSolvedIds(loadSolvedPuzzles(next));
    setStoryCompletedIds(loadStoryProgress(next));
    setRealmState(loadRealmState(guestKey));
    setAchievementMeta(loadAchievementMeta(guestKey));
    toast('Signed out. Your puzzles, Story Mode & achievements stay linked to your email.', 'info');
  };

  const handleSaveProfile = (updates: {
    username: string;
    homeroom: string;
    avatar: string;
    theme: string;
    pieceStyle: string;
    legalDots: boolean;
    soundFx: boolean;
    premoves: boolean;
  }): boolean => {
    const rawName = updates.username.trim();
    const rawRoom = updates.homeroom.trim();
    if (isInappropriateText(rawName) || isInappropriateText(rawRoom)) {
      toast('Please choose respectful text only.', 'error');
      return false;
    }
    if (isPlayerBanned(rawName, bannedPlayers)) {
      toast('This name is currently banned by Staff.', 'error');
      return false;
    }
    if (isAdminUserName(rawName) && !profile.isAdmin) {
      toast('That name is reserved.', 'error');
      return false;
    }
    const next: PlayerProfile = {
      ...profile,
      username: rawName || 'GuestPlayer',
      homeroom: rawRoom,
      avatar: updates.avatar || '♞',
      theme: updates.theme || 'emerald-gold',
      pieceStyle: updates.pieceStyle || 'pstyle-1',
      legalDots: updates.legalDots,
      soundFx: updates.soundFx,
      premoves: updates.premoves,
    };
    setProfile(next);
    setPreviewPieceStyle(null);
    persistProfile(next);
    pushCloudAccount(next, solvedIdsRef.current);
    applyBoardThemeToDocument(next.theme);
    setSolvedIds(loadSolvedPuzzles(next));
    setStoryCompletedIds(loadStoryProgress(next));
    setLeaderboard(syncUserToLeaderboard(next));
    toast('Preferences saved.', 'success');
    return true;
  };

  const navItems: {
    id: TabId;
    label: string;
    icon: typeof LayoutDashboard;
    accent?: string;
  }[] = [
    { id: 'lobby', label: 'Lobby', icon: LayoutDashboard },
    { id: 'story', label: 'Story Mode', icon: ScrollText, accent: 'text-[#e6cd8d]' },
    { id: 'play', label: 'Play', icon: Gamepad2 },
    { id: 'learn', label: 'Learn Chess', icon: GraduationCap },
    { id: 'puzzles', label: '50 Puzzles', icon: Puzzle },
    { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
    { id: 'watch', label: 'Watch Game', icon: Eye },
    {
      id: 'staff',
      label: 'Staff Area',
      icon: staffUnlocked ? Unlock : ShieldAlert,
      accent: staffUnlocked ? 'text-[#6ee7b7]' : 'text-[#7cb8eb]',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#090c0f] text-slate-100">
      {showSplash && (
        <IntroSplash
          onEnter={() => {
            setShowSplash(false);
            setActiveTab('lobby');
          }}
          onCustomize={() => {
            setShowSplash(false);
            setActiveTab('lobby');
            setProfileModalOpen(true);
          }}
        />
      )}

      {/* Clean Single-Row Top Bar */}
      <header className="sticky top-0 z-40 bg-[#090c0f]/95 backdrop-blur-md border-b border-[#24303d]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setShowSplash(true)}
            className="font-royal text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2.5"
          >
            <img
              src="/assets/aistudio/Online_Chess_Chrome_Emblem_ec7161d0.png"
              alt="Online Chess logo"
              className="w-10 h-10 object-contain mix-blend-screen shrink-0"
            />
            <span className="flex items-center gap-1.5">
              <span>Online</span>
              <span className="text-[#c9a45c]">Chess</span>
            </span>
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400">
            {(['lobby', 'story', 'play', 'puzzles', 'learn'] as TabId[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 border-b ${
                  activeTab === tab
                    ? 'text-[#e6cd8d] border-[#c9a45c]'
                    : 'border-transparent hover:text-white'
                }`}
              >
                {tab === 'lobby'
                  ? 'Lobby'
                  : tab === 'story'
                  ? 'Story'
                  : tab === 'play'
                  ? 'Play'
                  : tab === 'puzzles'
                  ? 'Puzzles'
                  : 'Learn'}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={() => setProfileModalOpen(true)}
              className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-[#11161c] hover:bg-[#182029] border border-[#24303d] transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="text-base leading-none">{profile.avatar}</span>
              <span className="text-xs font-semibold text-white max-w-[120px] truncate hidden sm:inline">
                {profile.loggedIn ? profile.username : 'Sign In'}
              </span>
              {profile.loggedIn && (
                <span className="font-mono tabular-nums text-xs text-[#c9a45c] hidden sm:inline">
                  {profile.isAdmin ? 'Admin' : `${profile.elo}`}
                </span>
              )}
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Sidebar + Content Layout */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-7">
        <div className="grid grid-cols-1 lg:grid-cols-[236px_minmax(0,1fr)] gap-7 items-start">
          {/* Sidebar */}
          <aside className="lg:sticky lg:top-20 rounded-3xl border border-[#24303d] bg-[#11161c] p-4 flex flex-col gap-3">
            <div className="hidden lg:block pb-3 border-b border-[#24303d]">
              <div className="font-royal font-bold text-[#e6cd8d] text-sm">Online Chess Club</div>
              <div className="text-xs text-slate-400 mt-0.5">Classic Chess</div>
            </div>

            <nav
              aria-label="Sidebar navigation"
              className="grid grid-cols-2 sm:grid-cols-3 lg:flex lg:flex-col gap-1"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition flex items-center gap-2.5 whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-[#1c6b4a]/30 text-[#e6cd8d] border border-[#c9a45c]/45'
                        : 'text-slate-300 border border-transparent hover:bg-[#182029] hover:text-white'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${item.accent || 'text-[#c9a45c]'}`} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="hidden lg:block mt-3 pt-4 border-t border-[#24303d] space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Online</span>
                <span className="font-mono tabular-nums font-semibold text-[#6ee7b7]">
                  {onlineCount}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Rating</span>
                <span className="font-mono tabular-nums font-semibold text-[#e6cd8d]">
                  {profile.isAdmin ? 'Admin' : `${profile.elo}`}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Kingdom</span>
                <span className="font-mono tabular-nums font-semibold text-[#e6cd8d]">
                  {realmState.realmLevel > 1 ? `Lv.${realmState.realmLevel} · ` : ''}
                  {realmState.conqueredWars.length} / 60
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Puzzles</span>
                <span className="font-mono tabular-nums font-semibold text-[#7cb8eb]">
                  {solvedIds.length} / 50
                </span>
              </div>
            </div>
          </aside>

          {/* Active Section */}
          <div className="min-w-0">
            {activeTab === 'lobby' && (
              <LobbyView
                profile={profile}
                solvedCount={solvedIds.length}
                realmState={realmState}
                achievementMeta={achievementMeta}
                liveGames={watchableGames}
                onSwitchTab={setActiveTab}
                onOpenProfile={() => setProfileModalOpen(true)}
                onToast={toast}
              />
            )}

            {activeTab === 'story' && (
              <StoryView
                key={getAccountKey(profile)}
                accountKey={getAccountKey(profile)}
                completedIds={storyCompletedIds}
                isAdmin={Boolean(profile.isAdmin)}
                pieceStyleId={effectivePieceStyle}
                showLegalDots={profile.legalDots}
                soundFx={profile.soundFx}
                onCompleteMission={(missionId) => {
                  setStoryCompletedIds((prev) => {
                    if (prev.includes(missionId)) return prev;
                    const next = [...prev, missionId];
                    saveStoryProgress(profile, next);
                    pushCloudAccount(profile, solvedIdsRef.current, next, realmStateRef.current, achievementMetaRef.current);
                    return next;
                  });
                }}
                onRealmProgressChange={(next) => {
                  setRealmState(next);
                }}
                onRealmSave={(next) => {
                  setRealmState(next);
                  pushCloudAccount(profile, solvedIdsRef.current, storyCompletedIdsRef.current, next, achievementMetaRef.current);
                }}
                onToast={toast}
              />
            )}

            {activeTab === 'play' && (
              <PlayView
                onlineCount={onlineCount}
                searchingRandom={searchingRandom}
                searchStatus={searchStatus}
                pendingInvite={pendingInvite}
                currentRoomCode={currentRoomCode}
                roomMembers={roomMembers}
                roomHostUid={roomHostUid}
                myUid={fbRef.current?.uid || null}
                firebaseReady={fbReady}
                selectedBot={selectedBot}
                myUsername={profile.username}
                clubTournaments={clubTournaments}
                onSelectBot={setSelectedBot}
                onFindRandom={handleFindRandom}
                onCancelRandom={handleCancelRandom}
                onRespondInvite={handleRespondInvite}
                onCreatePartyRoom={handleCreatePartyRoom}
                onJoinPartyRoom={handleJoinPartyRoom}
                onLeavePartyRoom={handleLeavePartyRoom}
                onStartPartyMatch={handleStartPartyMatch}
                onStartBotMatch={handleStartBotMatch}
                onStartLocalMatch={handleStartLocalMatch}
                onCreateClubTournament={handleCreateClubTournament}
                onJoinTournamentByCode={handleJoinTournamentByCode}
                onInviteToClubTournament={handleInviteToClubTournament}
                onRemoveFromClubTournament={handleRemoveFromClubTournament}
                onStartClubTournament={handleStartClubTournament}
                onRecordTournamentResult={recordTournamentResult}
                onPlayTournamentMatch={handlePlayTournamentMatch}
                onDeleteClubTournament={handleDeleteClubTournament}
                onToast={toast}
              />
            )}

            {activeTab === 'arena' && (
              <MoveHistoryContext.Provider value={arenaMoves}>
                <ArenaView
                  config={arenaConfig}
                  fen={arenaFen}
                  orientation={arenaOrientation}
                  selectedSq={arenaSelectedSq}
                  legalMoves={arenaLegalMoves}
                  lastMove={arenaLastMove}
                  premove={premove}
                  premovesEnabled={profile.premoves}
                  whiteTime={whiteTime}
                  blackTime={blackTime}
                  unlimited={arenaConfig.timeSec === 0}
                  gameOver={gameOver}
                  pendingPromo={pendingPromo}
                  pieceStyleId={effectivePieceStyle}
                  showLegalDots={profile.legalDots}
                  bottomName={arenaConfig.bottomName || profile.username}
                  bottomAvatar={arenaConfig.bottomAvatar || profile.avatar}
                  bottomSub={
                    arenaConfig.bottomSub ||
                    (profile.isAdmin
                      ? 'Admin'
                      : profile.homeroom
                      ? profile.homeroom
                      : 'Club Member')
                  }
                  chatMessages={chatMessages}
                  onSquareClick={handleArenaSquareClick}
                  onCancelPremove={() => {
                    setPremove(null);
                    setArenaSelectedSq(null);
                  }}
                  onTogglePremoves={() => {
                    setProfile((prev) => {
                      const next = { ...prev, premoves: !prev.premoves };
                      persistProfile(next);
                      pushCloudAccount(next, solvedIdsRef.current);
                      if (!next.premoves) setPremove(null);
                      toast(next.premoves ? 'Premoves enabled.' : 'Premoves disabled.', 'info');
                      return next;
                    });
                  }}
                  onFinishPromotion={(pt) => {
                    if (pendingPromo) {
                      const p = pendingPromo;
                      setPendingPromo(null);
                      applyArenaMove(p.from, p.to, pt);
                    }
                  }}
                  onFlipBoard={() => setArenaOrientation((o) => (o === 'w' ? 'b' : 'w'))}
                  onUndo={() => {
                    if (arenaConfig.mode === 'online') {
                      toast('Undo is disabled in online matches.', 'info');
                      return;
                    }
                    clearArenaTimers();
                    const c = chessRef.current;
                    c.undo();
                    if (arenaConfig.mode === 'bot') c.undo();
                    setArenaFen(c.fen());
                    setArenaMoves(c.history());
                    setArenaSelectedSq(null);
                    setArenaLegalMoves([]);
                    setArenaLastMove(null);
                    if (
                      arenaConfig.mode === 'bot' &&
                      !c.isGameOver() &&
                      c.turn() !== arenaConfig.playerSide
                    ) {
                      scheduleBotTurn(arenaConfig.botLevel, arenaConfig.playerSide);
                    }
                  }}
                  onResign={() => {
                    if (gameOver) return;
                    clearArenaTimers();
                    if (arenaConfig.mode === 'online' && arenaConfig.onlineMatchId && fbRef.current) {
                      update(ref(fbRef.current.db, `matches/${arenaConfig.onlineMatchId}`), {
                        status: 'resigned',
                        resignedBy: fbRef.current.uid,
                      }).catch(() => undefined);
                      const winner = arenaConfig.onlineColor === 'w' ? 'Black' : 'White';
                      setGameOver({ title: 'Game Resigned', desc: `${winner} wins by resignation.` });
                      return;
                    }
                    const loserSide = chessRef.current.turn();
                    const winnerSide = loserSide === 'w' ? 'black' : 'white';
                    if (arenaConfig.tournamentRef) {
                      recordTournamentResult(
                        arenaConfig.tournamentRef.tournamentId,
                        arenaConfig.tournamentRef.matchId,
                        winnerSide,
                      );
                    } else if (arenaConfig.mode === 'bot') {
                      applyBotElo('loss', arenaConfig.botLevel);
                    }
                    setGameOver({
                      title: 'Game Resigned',
                      desc: `${winnerSide === 'white' ? 'White' : 'Black'} wins by resignation.`,
                    });
                  }}
                  onRestart={() => {
                    if (arenaConfig.mode === 'local') handleStartLocalMatch();
                    else handleStartBotMatch(arenaConfig.playerSide, arenaConfig.timeSec);
                  }}
                  onBack={() => {
                    clearArenaTimers();
                    setActiveTab('play');
                  }}
                  onOpenProfile={() => setProfileModalOpen(true)}
                  onSendChat={handleSendChat}
                  onDeclareTournamentResult={(result) => {
                    if (!arenaConfig.tournamentRef) return;
                    clearArenaTimers();
                    recordTournamentResult(
                      arenaConfig.tournamentRef.tournamentId,
                      arenaConfig.tournamentRef.matchId,
                      result,
                    );
                    setGameOver({
                      title: 'Result Recorded',
                      desc:
                        result === 'draw'
                          ? 'Match recorded as a draw.'
                          : `${result === 'white' ? 'White' : 'Black'} wins.`,
                    });
                  }}
                />
              </MoveHistoryContext.Provider>
            )}

            {activeTab === 'learn' && <LearnView pieceStyleId={effectivePieceStyle} />}

            {activeTab === 'puzzles' && (
              <PuzzlesView
                solvedIds={solvedIds}
                pieceStyleId={effectivePieceStyle}
                showLegalDots={profile.legalDots}
                soundFx={profile.soundFx}
                onMarkSolved={(id) => {
                  setSolvedIds((prev) => {
                    if (prev.includes(id)) return prev;
                    const next = [...prev, id];
                    saveSolvedPuzzles(profile, next);
                    pushCloudAccount(profile, next);
                    return next;
                  });
                }}
                onToast={toast}
              />
            )}

            {activeTab === 'leaderboard' && (
              <LeaderboardView entries={leaderboard} profile={profile} />
            )}

            {activeTab === 'watch' && (
              <WatchView
                games={watchableGames}
                selectedGameId={selectedWatchId}
                pieceStyleId={effectivePieceStyle}
                onSelectGame={setSelectedWatchId}
                onGoToPlay={() => setActiveTab('play')}
              />
            )}

            {activeTab === 'staff' && (
              <StaffView
                unlocked={staffUnlocked}
                tournaments={tournaments}
                leaderboard={leaderboard}
                bannedPlayers={bannedPlayers}
                activeGames={watchableGames}
                onUnlock={(pass) => {
                  if (pass.trim() === STAFF_PASSWORD) {
                    setStaffUnlocked(true);
                    toast('Staff Area unlocked.', 'success');
                    return true;
                  }
                  toast('Invalid staff password.', 'error');
                  return false;
                }}
                onLock={() => {
                  setStaffUnlocked(false);
                  toast('Staff Area locked.', 'info');
                }}
                onCreateTournament={(name, format) => {
                  const clean = name.trim();
                  if (!clean) {
                    toast('Enter a tournament name first.', 'error');
                    return;
                  }
                  const next = [
                    { id: `t_${Date.now()}`, name: clean, format, invited: [] },
                    ...tournaments,
                  ];
                  setTournaments(next);
                  writeTournaments(next);
                  toast(`Tournament "${clean}" created.`, 'success');
                }}
                onInvitePlayer={(tId, playerName) => {
                  const clean = playerName.trim();
                  if (!tId || !clean) {
                    toast('Select a tournament and enter a player name.', 'error');
                    return;
                  }
                  const next = tournaments.map((t) =>
                    t.id === tId && !t.invited.includes(clean)
                      ? { ...t, invited: [...t.invited, clean] }
                      : t,
                  );
                  setTournaments(next);
                  writeTournaments(next);
                  toast(`Invited ${clean}.`, 'success');
                }}
                onDeleteTournament={(tId) => {
                  const next = tournaments.filter((t) => t.id !== tId);
                  setTournaments(next);
                  writeTournaments(next);
                }}
                onSetElo={(playerName, elo) => {
                  const clean = playerName.trim();
                  if (!clean || Number.isNaN(elo)) {
                    toast('Enter both a player name and Elo number.', 'error');
                    return;
                  }
                  if (isAdminUserName(clean)) {
                    toast('Admin is not listed on the player leaderboard.', 'info');
                    return;
                  }
                  const list = readLeaderboardData();
                  const idx = list.findIndex((p) => p.name.toLowerCase() === clean.toLowerCase());
                  if (idx >= 0) list[idx].elo = elo;
                  else list.push({ name: clean, homeroom: 'Club Member', elo });
                  writeLeaderboardData(list);
                  setLeaderboard(list);
                  if (profile.username.toLowerCase() === clean.toLowerCase()) {
                    const nextProfile = { ...profile, elo };
                    setProfile(nextProfile);
                    persistProfile(nextProfile);
                  }
                  toast(`Updated ${clean} to ${elo} Elo.`, 'success');
                }}
                onToggleBan={(playerName) => {
                  const clean = playerName.trim();
                  if (!clean) {
                    toast('Enter a name to ban or unban.', 'error');
                    return;
                  }
                  const exists = bannedPlayers.some((b) => b.toLowerCase() === clean.toLowerCase());
                  const next = exists
                    ? bannedPlayers.filter((b) => b.toLowerCase() !== clean.toLowerCase())
                    : [...bannedPlayers, clean];
                  setBannedPlayers(next);
                  writeBannedPlayers(next);
                  toast(exists ? `Unbanned ${clean}.` : `Banned ${clean}.`, exists ? 'success' : 'info');
                }}
                onWatchGame={(gameId) => {
                  setSelectedWatchId(gameId);
                  setActiveTab('watch');
                }}
              />
            )}
          </div>
        </div>
      </main>

      <footer className="bg-[#090c0f] border-t border-[#24303d] py-5 px-4 text-center text-xs text-slate-400">
        <span className="font-royal font-semibold text-[#e6cd8d] text-sm">Online Chess</span>
        <span className="mx-2 text-slate-600">·</span>
        <span>Classic Online Chess Club</span>
      </footer>

      <ProfileModal
        open={profileModalOpen}
        profile={profile}
        savedAccountsCount={readLocalAccounts().length}
        onClose={() => {
          setProfileModalOpen(false);
          setPreviewPieceStyle(null);
          applyBoardThemeToDocument(profile.theme);
        }}
        onAuth={handleAuth}
        onLogout={handleLogout}
        onSaveProfile={handleSaveProfile}
        onPreviewTheme={(themeId) => applyBoardThemeToDocument(themeId)}
        onPreviewPieceStyle={(styleId) => setPreviewPieceStyle(styleId)}
        onAdminSolveAllPuzzles={() => {
          const all = Array.from({ length: 50 }, (_, i) => i + 1);
          setSolvedIds(all);
          saveSolvedPuzzles(profile, all);
          toast('All 50 puzzles marked solved!', 'success');
        }}
        onAdminResetData={() => {
          clearAllLocalAppData();
          setProfile({ ...DEFAULT_PROFILE });
          setSolvedIds([]);
          setStoryCompletedIds([]);
          setRealmState(getDefaultRealmState());
          setAchievementMeta({ ...DEFAULT_ACHIEVEMENT_META });
          setLeaderboard([]);
          setTournaments([]);
          setClubTournaments([]);
          setBannedPlayers([]);
          toast('Saved local accounts and preferences reset.', 'info');
        }}
      />

      <OfflineIndicator />

      {/* Toast Notifications */}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-xl border px-4 py-3 shadow-xl text-sm font-semibold animate-panel ${
              t.type === 'success'
                ? 'bg-[#13261e] border-[#34d399]/50 text-emerald-100'
                : t.type === 'error'
                ? 'bg-rose-950 border-rose-500/50 text-rose-100'
                : 'bg-[#11161c] border-[#275782] text-slate-100'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}
