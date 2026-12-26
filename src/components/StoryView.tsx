import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Box,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Coins,
  Compass,
  Crown,
  Dumbbell,
  Flame,
  Gamepad2,
  Grid,
  Heart,
  Home,
  Layers,
  Lightbulb,
  Lock,
  Map as MapIcon,
  Play,
  RotateCcw,
  ScrollText,
  Search,
  ShieldAlert,
  Sparkles,
  Swords,
  Unlock,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import {
  ALL_REALM_WARS,
  HERO_NAMES,
  HERO_PERSONALITIES,
  KING_COLORS,
  STORY_ASSETS,
  TOTAL_REALM_WARS,
  getHeroTrainingPuzzles,
  loadRealmState,
  saveRealmState,
  type CampaignBeat,
  type HeroPieceRole,
  type KingColorId,
  type RealmSaveState,
  type StoryWarNode,
} from '../data/storyCampaign';
import {
  playCaptureImpact,
  playCheckHorn,
  playMoveThud,
  playSwitchWhoosh,
  playVictoryFanfare,
} from '../utils/storyAudio';
import {
  CASTLE_EPISODES,
  EPISODE_ORDER,
  HERO_IDLE_BUBBLES,
  HERO_LIVING_SPOTS,
  getEpisodeForWar,
  type CastleEpisodeId,
} from '../data/castleStories';
import {
  CASTLE_ZONES,
  CAVES_DATA,
  HERO_HISTORIES,
  HOMECOMING_STORIES,
  MAX_REALMS,
  REALMS_5,
  REALM_TOWNS_12,
  TOWN_HOUSES_DATA,
  TOWN_PROBLEMS,
  computeTownTier,
  getRealmDef,
  type CastleZoneId,
  type CaveDef,
  type MiniGameId,
  type RealmTownDef,
  type RivalKingdomDef,
} from '../data/kingdomWorld';
import { CastleCouncil3D } from './CastleCouncil3D';
import { CastleMiniGames } from './CastleMiniGames';
import { CastlePuzzleRoom, type WallPuzzleId } from './CastlePuzzleRoom';
import { ChessBoardView } from './ChessBoardView';
import { DragonWorld3D } from './DragonWorld3D';
import { HouseInteriorModal } from './HouseInteriorModal';
import {
  Story3DScene,
  type CameraFocusMode,
  type Story3DSceneHandle,
} from './Story3DScene';

type ScreenMode =
  | 'map'
  | 'castle'
  | 'dragon'
  | 'homecoming'
  | 'lesson'
  | 'training'
  | 'travel'
  | 'battle'
  | 'victory'
  | 'defeat';
type BattlePhase = 'intro' | 'briefing' | 'play' | 'animating';

interface StoryViewProps {
  completedIds: number[];
  isAdmin: boolean;
  accountKey?: string;
  pieceStyleId: string;
  showLegalDots: boolean;
  soundFx: boolean;
  onCompleteMission: (warNumber: number) => void;
  onRealmProgressChange?: (state: RealmSaveState) => void;
  onRealmSave?: (state: RealmSaveState) => void;
  onToast: (message: string, type?: 'info' | 'success' | 'error') => void;
}

const MALE_VOICE_RE =
  /david|mark|george|daniel|james|thomas|arthur|alex|fred|aaron|guy|ryan|matthew|andrew|paul|richard|oliver|william|edward/i;
const FEMALE_VOICE_RE =
  /zira|samantha|victoria|karen|moira|tessa|fiona|susan|hazel|linda|aria|jenny|ava|emma|allison|kate|serena|sonia|libby/i;

const HERO_ORDER: HeroPieceRole[] = ['k', 'q', 'r', 'b', 'n', 'p'];
const MAX_WAR_TRIES = 10;

function getWarByNumber(num: number): StoryWarNode {
  return ALL_REALM_WARS[Math.max(0, Math.min(ALL_REALM_WARS.length - 1, num - 1))];
}

function getModeLabel(mode: StoryWarNode['mode']): string {
  if (mode === 'guided') return 'Guided War';
  if (mode === 'apprentice') return 'Apprentice War';
  if (mode === 'master') return 'Master Siege';
  return 'Commander War';
}

const TRAVEL_BANTER: { role: HeroPieceRole; text: (from: string, to: string, region: string) => string }[] = [
  {
    role: 'n',
    text: (_f, to) => `Race ya to ${to}! Last one there has to polish Bastion’s stone boots!`,
  },
  {
    role: 'p',
    text: (_f, to) => `Are we at ${to} yet? My little pawn legs are doing triple-time!`,
  },
  {
    role: 'r',
    text: (_f, _t, region) => `Stay in formation through ${region}. Watch the high ground for archers.`,
  },
  {
    role: 'b',
    text: (f, to) => `Roads look clear from ${f} to ${to} — I see a winning diagonal ahead!`,
  },
  {
    role: 'q',
    text: (_f, to) => `Eyes sharp, everyone. Remember the tactic from the Castle once we reach ${to}!`,
  },
  {
    role: 'k',
    text: (_f, to) => `March proudly, my friends! Today our kingdom grows stronger at ${to}!`,
  },
];

function awardHeroXp(
  state: RealmSaveState,
  role: HeroPieceRole,
  amount = 1,
): { nextState: RealmSaveState; leveledUp: boolean; newLevel: number } {
  const prevXp = state.heroXp[role] || 0;
  const prevLv = state.heroLevels[role] || 1;
  const nextXp = prevXp + amount;
  // Level up every 2 XP solved puzzles for super rewarding progression!
  const newLevel = Math.min(20, Math.floor(nextXp / 2) + 1);
  return {
    nextState: {
      ...state,
      heroXp: { ...state.heroXp, [role]: nextXp },
      heroLevels: { ...state.heroLevels, [role]: Math.max(prevLv, newLevel) },
    },
    leveledUp: newLevel > prevLv,
    newLevel: Math.max(prevLv, newLevel),
  };
}

export function StoryView({
  isAdmin,
  accountKey,
  pieceStyleId,
  soundFx,
  onCompleteMission,
  onRealmProgressChange,
  onRealmSave,
  onToast,
}: StoryViewProps) {
  const battleSceneRef = useRef<Story3DSceneHandle | null>(null);
  const lessonSceneRef = useRef<Story3DSceneHandle | null>(null);
  const trainSceneRef = useRef<Story3DSceneHandle | null>(null);
  const chessRef = useRef<Chess>(new Chess(ALL_REALM_WARS[0].fen));
  const lessonChessRef = useRef<Chess>(new Chess(ALL_REALM_WARS[0].lesson.demoFen));
  const trainChessRef = useRef<Chess>(new Chess());

  const [realmState, setRealmState] = useState<RealmSaveState>(() => loadRealmState(accountKey));
  const [screen, setScreen] = useState<ScreenMode>('map');
  const [selectedWarNum, setSelectedWarNum] = useState<number>(() => {
    const saved = loadRealmState(accountKey);
    for (let i = 1; i <= TOTAL_REALM_WARS; i++) {
      if (!saved.conqueredWars.includes(i)) return i;
    }
    return TOTAL_REALM_WARS;
  });

  // 3D Living 4-Story Castle, 12 Towns & Dragon Continent state
  const [castleBeatIdx, setCastleBeatIdx] = useState(0);
  const [castleMode, setCastleMode] = useState<'living' | 'council'>('living');
  const [controlledHero, setControlledHero] = useState<HeroPieceRole>('k');
  const [activeSpeaker, setActiveSpeaker] = useState<HeroPieceRole>('k');
  const [castleZoneLabel, setCastleZoneLabel] = useState<string>('Floor 1 · Grand Throne Hall');
  const [focusZoneRequest, setFocusZoneRequest] = useState<{ id: CastleZoneId; nonce: number } | null>(null);
  const [activeMiniGame, setActiveMiniGame] = useState<MiniGameId | null>(null);
  const [selectedTownProblemId, setSelectedTownProblemId] = useState<string | null>(null);
  const [adminTownTierOverride, setAdminTownTierOverride] = useState<number | null>(null);
  const [activeTownId, setActiveTownId] = useState<number>(1);
  const [historyHero, setHistoryHero] = useState<HeroPieceRole | null>(null);
  const [houseModalId, setHouseModalId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [puzzleRoomOpen, setPuzzleRoomOpen] = useState(false);
  const [puzzleRoomStartId, setPuzzleRoomStartId] = useState<WallPuzzleId>('dial');
  const [homecomingBeatIdx, setHomecomingBeatIdx] = useState(0);
  const [homecomingRealmNum, setHomecomingRealmNum] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [dragonLandmarkLabel, setDragonLandmarkLabel] = useState<string>('Oakhaven Village');
  const [selectedWorldTown, setSelectedWorldTown] = useState<RealmTownDef | null>(null);
  const [selectedWorldRival, setSelectedWorldRival] = useState<RivalKingdomDef | null>(null);
  const [selectedWorldCave, setSelectedWorldCave] = useState<CaveDef | null>(null);
  const [activeCaveModal, setActiveCaveModal] = useState<CaveDef | null>(null);
  const [caveOutcome, setCaveOutcome] = useState<{ text: string; ok: boolean } | null>(null);
  const [episodeId, setEpisodeId] = useState<CastleEpisodeId>('calm');
  const [foundClues, setFoundClues] = useState<string[]>([]);
  const [tensionHeard, setTensionHeard] = useState<HeroPieceRole[]>([]);
  const [rescueDone, setRescueDone] = useState<string[]>([]);
  const [cameraResetNonce, setCameraResetNonce] = useState(0);
  const [customCastleSpeech, setCustomCastleSpeech] = useState<{
    role: HeroPieceRole;
    text: string;
    tag?: string;
  } | null>(null);

  // Interactive 3D/2D Tactic Lesson state
  const [viewDim, setViewDim] = useState<'3d' | '2d'>('3d');
  const [demoPlayed, setDemoPlayed] = useState(false);
  const [lessonFen, setLessonFen] = useState(ALL_REALM_WARS[0].lesson.demoFen);
  const [lessonSelSq, setLessonSelSq] = useState<string | null>(null);
  const [lessonLegalTargets, setLessonLegalTargets] = useState<string[]>([]);
  const [lessonSolved, setLessonSolved] = useState(false);
  const [lessonMsg, setLessonMsg] = useState<string | null>(null);
  const [lessonNonce, setLessonNonce] = useState(0);

  // Optional Hero Training Puzzle state (click any piece to make it stronger!)
  const [trainHero, setTrainHero] = useState<HeroPieceRole>('n');
  const [trainPuzIdx, setTrainPuzIdx] = useState(0);
  const [trainFen, setTrainFen] = useState('');
  const [trainSelSq, setTrainSelSq] = useState<string | null>(null);
  const [trainLegalTargets, setTrainLegalTargets] = useState<string[]>([]);
  const [trainSolved, setTrainSolved] = useState(false);
  const [trainMsg, setTrainMsg] = useState<string | null>(null);
  const [trainHintShown, setTrainHintShown] = useState(false);
  const [trainNonce, setTrainNonce] = useState(0);

  // Battle state + 10-try rule
  const [battlePhase, setBattlePhase] = useState<BattlePhase>('intro');
  const [replayNonce, setReplayNonce] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [beatIdx, setBeatIdx] = useState(0);
  const [fen, setFen] = useState<string>(ALL_REALM_WARS[0].fen);
  const [selectedSq, setSelectedSq] = useState<string | null>(null);
  const [legalTargets, setLegalTargets] = useState<string[]>([]);
  const [triesLeft, setTriesLeft] = useState<number>(MAX_WAR_TRIES);
  const [lostLandName, setLostLandName] = useState<string | null>(null);
  const [bannerLine, setBannerLine] = useState<{
    speaker: string;
    role: HeroPieceRole;
    text: string;
    emotional?: boolean;
  } | null>(null);
  const [hintStage, setHintStage] = useState<0 | 1 | 2>(0);
  const [wrongMsg, setWrongMsg] = useState<string | null>(null);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);

  // Army travel / march cutscene state
  const [travelProgress, setTravelProgress] = useState(0);
  const [travelFromPos, setTravelFromPos] = useState<{ x: number; y: number; name: string }>({
    x: 11,
    y: 66,
    name: 'Royal Citadel',
  });
  const [travelQuotes, setTravelQuotes] = useState<
    { role: HeroPieceRole; text: string }[]
  >([]);
  const travelRafRef = useRef<number | null>(null);
  const travelArriveTimerRef = useRef<number | null>(null);

  const war = useMemo(() => getWarByNumber(selectedWarNum), [selectedWarNum]);
  const act = war.campaignAct;
  const guidedStep = act ? act.steps[stepIdx] || act.steps[0] : null;
  const colorTheme = useMemo(
    () => KING_COLORS.find((c) => c.id === realmState.kingColorId) || KING_COLORS[0],
    [realmState.kingColorId],
  );

  const trainPuzzles = useMemo(() => getHeroTrainingPuzzles(trainHero), [trainHero]);
  const activeTrainPuzzle = trainPuzzles[trainPuzIdx % Math.max(1, trainPuzzles.length)];

  const nextUnlockedWarNum = useMemo(() => {
    for (let i = 1; i <= TOTAL_REALM_WARS; i++) {
      if (!realmState.conqueredWars.includes(i)) return i;
    }
    return TOTAL_REALM_WARS;
  }, [realmState.conqueredWars]);

  const allConquered = realmState.conqueredWars.length >= TOTAL_REALM_WARS;

  const isWarUnlocked = useCallback(
    (warNum: number) => {
      if (isAdmin || warNum <= 1) return true;
      return realmState.conqueredWars.includes(warNum - 1);
    },
    [isAdmin, realmState.conqueredWars],
  );

  useEffect(() => {
    onRealmProgressChange?.(realmState);
  }, [realmState, onRealmProgressChange]);

  const persistRealm = useCallback(
    (next: RealmSaveState) => {
      setRealmState(next);
      saveRealmState(next, accountKey);
      onRealmProgressChange?.(next);
      onRealmSave?.(next);
    },
    [accountKey, onRealmProgressChange, onRealmSave],
  );

  const currentRealm = useMemo(
    () => getRealmDef(realmState.realmLevel),
    [realmState.realmLevel],
  );

  const activeTown = useMemo(
    () => REALM_TOWNS_12.find((t) => t.id === activeTownId) || REALM_TOWNS_12[0],
    [activeTownId],
  );

  // Realms 1–2 have NO dragon yet — the Dragon Cave opens strictly at Realm 3!
  const dragonUnlocked = isAdmin || currentRealm.hasDragon;

  const handleReplayFromRealm1 = useCallback(() => {
    persistRealm({
      ...realmState,
      realmLevel: 1,
      conqueredWars: [],
    });
    setSelectedWarNum(1);
    setScreen('map');
    playVictoryFanfare(soundFx);
    onToast('Back to Realm 1! Heroes, gold, town upgrades & achievements are saved!', 'success');
  }, [onToast, persistRealm, realmState, soundFx]);

  const handleOpenHistory = useCallback(
    (role: HeroPieceRole) => {
      setHistoryHero(role);
      setDrawerOpen(false);
      playSwitchWhoosh(soundFx);
      const readList = realmState.historiesRead || [];
      if (!readList.includes(role)) {
        persistRealm({
          ...realmState,
          historiesRead: [...readList, role],
        });
      }
    },
    [persistRealm, realmState, soundFx],
  );

  const handleLaunchDragon = useCallback(() => {
    if (!dragonUnlocked) {
      onToast('Reach Realm 3 to open the Dragon Cave and ride your Royal Dragon!', 'info');
      return;
    }
    if (!realmState.flewDragon) {
      persistRealm({ ...realmState, flewDragon: true });
    }
    setDrawerOpen(false);
    setSelectedWorldTown(activeTown);
    setSelectedWorldRival(null);
    setSelectedWorldCave(null);
    setDragonLandmarkLabel(activeTown.name);
    setScreen('dragon');
    playSwitchWhoosh(soundFx);
  }, [activeTown, dragonUnlocked, onToast, persistRealm, realmState, soundFx]);

  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const speak = useCallback(
    (text: string, role: HeroPieceRole = 'k') => {
      if (!voiceEnabled) return;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      const gender = HERO_NAMES[role]?.gender || 'male';
      const re = gender === 'female' ? FEMALE_VOICE_RE : MALE_VOICE_RE;
      const pick =
        voices.find((v) => v.lang.toLowerCase().startsWith('en') && re.test(v.name)) ||
        voices.find((v) => v.lang.toLowerCase().startsWith('en'));
      if (pick) utter.voice = pick;
      utter.rate = 0.98;
      utter.pitch = gender === 'female' ? 1.05 : 0.94;
      window.speechSynthesis.speak(utter);
    },
    [voiceEnabled],
  );

  useEffect(() => () => stopSpeech(), [stopSpeech]);

  const selectKingColor = (id: KingColorId) => {
    const colorsUsed = realmState.colorsUsed.includes(id)
      ? realmState.colorsUsed
      : [...realmState.colorsUsed, id];
    persistRealm({ ...realmState, kingColorId: id, colorsUsed });
    const label = KING_COLORS.find((c) => c.id === id)?.label || id;
    onToast(`Kingdom banner set to ${label}.`, 'success');
  };

  // Enter 3D Castle Council Hall
  const openCastle = useCallback(
    (warNum: number) => {
      if (!isWarUnlocked(warNum)) {
        onToast(`Conquer War ${warNum - 1} first to unlock this land.`, 'info');
        return;
      }
      const nextWar = getWarByNumber(warNum);
      const nextEp = getEpisodeForWar(warNum, realmState.conqueredWars.length);
      const ep = CASTLE_EPISODES[nextEp];
      const alreadyResolved =
        nextEp === 'calm' || realmState.resolvedEpisodes.includes(`w${warNum}_${nextEp}`);
      setSelectedWarNum(warNum);
      setCastleBeatIdx(0);
      setCastleMode('living');
      setEpisodeId(nextEp);
      setFoundClues([]);
      setTensionHeard([]);
      setRescueDone([]);
      setControlledHero(ep.introSpeaker);
      setActiveSpeaker(ep.introSpeaker);
      setCustomCastleSpeech({
        role: ep.introSpeaker,
        text: alreadyResolved ? HERO_IDLE_BUBBLES[ep.introSpeaker][0] : ep.introBubble,
        tag: alreadyResolved ? HERO_LIVING_SPOTS[ep.introSpeaker].activity : ep.shortTag,
      });
      setDockCollapsed(false);
      setScreen('castle');
      playSwitchWhoosh(soundFx);
      persistRealm({
        ...realmState,
        castleVisits: (realmState.castleVisits || 0) + 1,
      });
      speak(alreadyResolved ? nextWar.landName : ep.introBubble, ep.introSpeaker);
    },
    [isWarUnlocked, onToast, persistRealm, realmState, soundFx, speak],
  );

  // Open Interactive 3D/2D Tactic Lesson & Practice Drill before War
  const openLesson = useCallback(
    (warNum?: number) => {
      const targetWar = getWarByNumber(warNum ?? selectedWarNum);
      setSelectedWarNum(targetWar.warNumber);
      lessonChessRef.current = new Chess(targetWar.lesson.demoFen);
      setLessonFen(targetWar.lesson.demoFen);
      setLessonSelSq(null);
      setLessonLegalTargets([]);
      setDemoPlayed(false);
      setLessonSolved(false);
      setLessonMsg(null);
      setLessonNonce((n) => n + 1);
      setDockCollapsed(false);
      setScreen('lesson');
      playSwitchWhoosh(soundFx);
      if (viewDim === '3d' && !realmState.used3DLesson) {
        persistRealm({ ...realmState, used3DLesson: true });
      }
    },
    [persistRealm, realmState, selectedWarNum, soundFx, viewDim],
  );

  // Open Optional Piece Training Puzzle Arena
  const loadTrainPuzzle = useCallback(
    (role: HeroPieceRole, idx: number) => {
      const list = getHeroTrainingPuzzles(role);
      const puz = list[idx % Math.max(1, list.length)];
      if (!puz) return;
      setTrainHero(role);
      setTrainPuzIdx(idx % list.length);
      trainChessRef.current = new Chess(puz.fen);
      setTrainFen(puz.fen);
      setTrainSelSq(null);
      setTrainLegalTargets([]);
      setTrainSolved(false);
      setTrainMsg(null);
      setTrainHintShown(false);
      setTrainNonce((n) => n + 1);
      setDockCollapsed(false);
      setScreen('training');
      playSwitchWhoosh(soundFx);
    },
    [soundFx],
  );

  const episodeKey = `w${war.warNumber}_${episodeId}`;
  const isEpisodeResolved =
    episodeId === 'calm' || realmState.resolvedEpisodes.includes(episodeKey);
  const canStartWarCouncil = isAdmin || isEpisodeResolved;

  const markEpisodeResolved = useCallback(
    (epId: CastleEpisodeId) => {
      const ep = CASTLE_EPISODES[epId];
      const key = `w${war.warNumber}_${epId}`;
      const nextResolved = realmState.resolvedEpisodes.includes(key)
        ? realmState.resolvedEpisodes
        : [...realmState.resolvedEpisodes, key];
      persistRealm({ ...realmState, resolvedEpisodes: nextResolved });
      setActiveSpeaker(ep.clearSpeaker);
      setCustomCastleSpeech({
        role: ep.clearSpeaker,
        text: ep.clearBubble,
        tag: 'Cleared!',
      });
      playVictoryFanfare(soundFx);
      speak(ep.clearBubble, ep.clearSpeaker);
      onToast(`${ep.title} cleared! War Council unlocked!`, 'success');
    },
    [onToast, persistRealm, realmState, soundFx, speak, war.warNumber],
  );

  const handleHeroClickInCastle = useCallback(
    (role: HeroPieceRole) => {
      setControlledHero(role);
      setActiveSpeaker(role);
      const ep = CASTLE_EPISODES[episodeId];

      // Tension episode: clicking Gallant or Bastion reveals their argument!
      if (
        episodeId === 'tension' &&
        !isEpisodeResolved &&
        castleMode === 'living' &&
        (role === 'n' || role === 'r')
      ) {
        const quote = ep.tensionQuotes?.[role] || HERO_IDLE_BUBBLES[role][0];
        setTensionHeard((prev) => (prev.includes(role) ? prev : [...prev, role]));
        setCustomCastleSpeech({ role, text: quote, tag: 'Dispute' });
        speak(quote, role);
        return;
      }

      if (castleMode === 'living' && episodeId === 'rescue' && !isEpisodeResolved && role === 'q') {
        setCustomCastleSpeech({ role: 'q', text: ep.introBubble, tag: 'Trapped!' });
        speak(ep.introBubble, 'q');
        return;
      }

      const lines = HERO_IDLE_BUBBLES[role];
      const line =
        castleMode === 'council'
          ? HERO_PERSONALITIES[role].castleLines[
              Math.floor(Math.random() * HERO_PERSONALITIES[role].castleLines.length)
            ]
          : lines[Math.floor(Math.random() * lines.length)];
      setCustomCastleSpeech({
        role,
        text: line,
        tag: HERO_LIVING_SPOTS[role].activity,
      });
      speak(line, role);
    },
    [castleMode, episodeId, isEpisodeResolved, speak],
  );

  // Keyboard shortcuts 1–6 for instant GTA-style hero switching inside the 3D Castle!
  useEffect(() => {
    if (screen !== 'castle') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < HERO_ORDER.length && ['1', '2', '3', '4', '5', '6'].includes(e.key)) {
        handleHeroClickInCastle(HERO_ORDER[idx]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleHeroClickInCastle, screen]);

  const handleClueClick = useCallback(
    (clueId: string) => {
      const clue = CASTLE_EPISODES.detective.clues?.find((c) => c.id === clueId);
      if (!clue || foundClues.includes(clueId)) return;
      const next = [...foundClues, clueId];
      setFoundClues(next);
      setActiveSpeaker(clue.speaker);
      setCustomCastleSpeech({
        role: clue.speaker,
        text:
          next.length >= 3
            ? `${clue.bubble} Spy spotted behind the west gatehouse!`
            : clue.bubble,
        tag: `Clue ${next.length}/3`,
      });
      playCheckHorn(soundFx);
      speak(clue.bubble, clue.speaker);
    },
    [foundClues, soundFx, speak],
  );

  const handleSpyClick = useCallback(() => {
    if (isEpisodeResolved) return;
    markEpisodeResolved(episodeId);
  }, [episodeId, isEpisodeResolved, markEpisodeResolved]);

  const handleSpyReachedTable = useCallback(() => {
    setActiveSpeaker('r');
    setCustomCastleSpeech({
      role: 'r',
      text: 'Too close! Click the cloaked spy before it grabs the map!',
      tag: 'Hurry!',
    });
    playCaptureImpact(soundFx);
  }, [soundFx]);

  const handleTensionChoice = useCallback(
    (choiceId: string) => {
      const choice = CASTLE_EPISODES.tension.tensionChoices?.find((c) => c.id === choiceId);
      if (!choice) return;
      if (choice.correct) {
        markEpisodeResolved('tension');
      } else {
        setActiveSpeaker(choice.speaker);
        setCustomCastleSpeech({ role: choice.speaker, text: choice.bubble, tag: 'Still mad!' });
        playMoveThud(soundFx);
        speak(choice.bubble, choice.speaker);
      }
    },
    [markEpisodeResolved, soundFx, speak],
  );

  const handleRescueObjectiveClick = useCallback(
    (objId: string) => {
      const obj = CASTLE_EPISODES.rescue.rescueObjectives?.find((o) => o.id === objId);
      if (!obj || rescueDone.includes(objId)) return;
      setControlledHero(obj.requiredHero);
      setActiveSpeaker(obj.requiredHero);
      const next = [...rescueDone, objId];
      setRescueDone(next);
      setCustomCastleSpeech({
        role: obj.requiredHero,
        text: obj.bubble,
        tag: `Step ${next.length}/3`,
      });
      playCaptureImpact(soundFx);
      speak(obj.bubble, obj.requiredHero);
      if (next.length >= 3) {
        setTimeout(() => markEpisodeResolved('rescue'), 650);
      }
    },
    [markEpisodeResolved, rescueDone, soundFx, speak],
  );

  const handleJumpEpisode = useCallback(
    (epId: CastleEpisodeId) => {
      const ep = CASTLE_EPISODES[epId];
      setCastleMode('living');
      setEpisodeId(epId);
      setFoundClues([]);
      setTensionHeard([]);
      setRescueDone([]);
      setControlledHero(ep.introSpeaker);
      setActiveSpeaker(ep.introSpeaker);
      setCustomCastleSpeech({ role: ep.introSpeaker, text: ep.introBubble, tag: ep.shortTag });
      // Allow re-playing the episode even if previously resolved!
      const key = `w${war.warNumber}_${epId}`;
      if (realmState.resolvedEpisodes.includes(key)) {
        persistRealm({
          ...realmState,
          resolvedEpisodes: realmState.resolvedEpisodes.filter((k) => k !== key),
        });
      }
      playSwitchWhoosh(soundFx);
      speak(ep.introBubble, ep.introSpeaker);
    },
    [persistRealm, realmState, soundFx, speak, war.warNumber],
  );

  const handleTeamUpCouncil = useCallback(() => {
    if (!canStartWarCouncil) {
      onToast(`Finish "${CASTLE_EPISODES[episodeId].title}" first to unite the squad!`, 'info');
      return;
    }
    setCastleMode('council');
    setCastleBeatIdx(0);
    const b0 = war.cabinBeats[0];
    setActiveSpeaker(b0.speakerRole);
    setCustomCastleSpeech({ role: b0.speakerRole, text: b0.line, tag: 'Council' });
    playCheckHorn(soundFx);
    speak(b0.line, b0.speakerRole);
  }, [canStartWarCouncil, episodeId, onToast, soundFx, speak, war.cabinBeats]);

  const handleExpandNextLevel = () => {
    const curRealm = Math.max(1, Math.min(MAX_REALMS, realmState.realmLevel)) as 1 | 2 | 3 | 4 | 5;
    setHomecomingRealmNum(curRealm);
    setHomecomingBeatIdx(0);
    setScreen('homecoming');
    playSwitchWhoosh(soundFx);
  };

  const handleFinishHomecoming = () => {
    const seen = realmState.homecomingsSeen || [];
    const nextSeen = seen.includes(homecomingRealmNum) ? seen : [...seen, homecomingRealmNum];
    if (homecomingRealmNum < MAX_REALMS) {
      const nextLevel = homecomingRealmNum + 1;
      const nextDef = getRealmDef(nextLevel);
      persistRealm({
        ...realmState,
        realmLevel: nextLevel,
        conqueredWars: [],
        homecomingsSeen: nextSeen,
      });
      setSelectedWarNum(1);
      setScreen('map');
      playVictoryFanfare(soundFx);
      onToast(`Realm ${nextLevel} unlocked: ${nextDef.name}!`, 'success');
    } else {
      persistRealm({ ...realmState, homecomingsSeen: nextSeen });
      setScreen('map');
      playVictoryFanfare(soundFx);
      onToast('Grand Victory! All 5 Realms united in peace!', 'success');
    }
  };

  const focusForBeat = useCallback((beat: CampaignBeat) => {
    if (beat.speakerRole === 'k') {
      battleSceneRef.current?.focusCamera('king', beat.focusSquare);
    } else {
      battleSceneRef.current?.focusCamera('hero', beat.focusSquare);
    }
  }, []);

  const launchBattle = useCallback(
    (warNum: number, skipIntro = false) => {
      const nextWar = getWarByNumber(warNum);
      setSelectedWarNum(warNum);
      setReplayNonce((n) => n + 1);
      setStepIdx(0);
      setBeatIdx(0);
      setSelectedSq(null);
      setLegalTargets([]);
      setBannerLine(null);
      setHintStage(0);
      setWrongMsg(null);
      setTriesLeft(MAX_WAR_TRIES);
      setLostLandName(null);
      setDockCollapsed(false);

      chessRef.current = new Chess(nextWar.fen);
      setFen(nextWar.fen);
      setScreen('battle');
      playSwitchWhoosh(soundFx);

      if (nextWar.mode === 'guided' && nextWar.campaignAct) {
        if (skipIntro) {
          setBattlePhase('briefing');
          const b = nextWar.campaignAct.steps[0].briefing[0];
          if (b) {
            window.setTimeout(() => focusForBeat(b), 120);
            speak(b.line, b.speakerRole);
          }
        } else {
          setBattlePhase('intro');
          const b = nextWar.campaignAct.introBeats[0];
          if (b) {
            window.setTimeout(() => focusForBeat(b), 120);
            speak(b.line, b.speakerRole);
          }
        }
      } else {
        setBattlePhase('play');
        window.setTimeout(() => battleSceneRef.current?.focusCamera('overview'), 140);
      }
    },
    [focusForBeat, soundFx, speak],
  );

  const cancelTravelTimers = useCallback(() => {
    if (travelRafRef.current !== null) {
      cancelAnimationFrame(travelRafRef.current);
      travelRafRef.current = null;
    }
    if (travelArriveTimerRef.current !== null) {
      window.clearTimeout(travelArriveTimerRef.current);
      travelArriveTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => cancelTravelTimers(), [cancelTravelTimers]);

  const startMarchToWar = useCallback(
    (warNum: number) => {
      cancelTravelTimers();
      const dest = getWarByNumber(warNum);
      const prev = warNum > 1 ? getWarByNumber(warNum - 1) : null;
      const fromPos = prev
        ? { x: prev.xPct, y: prev.yPct, name: prev.landName }
        : { x: 9, y: 69, name: 'Royal Citadel' };

      setSelectedWarNum(warNum);
      setTravelFromPos(fromPos);
      setTravelProgress(0);

      // Pick two distinct road-trip banter quotes from our living heroes
      const firstPick = TRAVEL_BANTER[(warNum * 2) % TRAVEL_BANTER.length];
      const secondPick = TRAVEL_BANTER[(warNum * 2 + 3) % TRAVEL_BANTER.length];
      const q1 = {
        role: firstPick.role,
        text: firstPick.text(fromPos.name, dest.landName, dest.regionName),
      };
      const q2 = {
        role: secondPick.role,
        text: secondPick.text(fromPos.name, dest.landName, dest.regionName),
      };
      setTravelQuotes([q1, q2]);
      setScreen('travel');
      playSwitchWhoosh(soundFx);
      speak(q1.text, q1.role);

      const durationMs = 3400;
      const startTime = performance.now();
      let secondSpoken = false;

      const step = (now: number) => {
        const raw = Math.min(1, (now - startTime) / durationMs);
        // Smooth ease-in-out curve for realistic marching feel
        const eased = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;
        setTravelProgress(eased);

        if (raw >= 0.48 && !secondSpoken) {
          secondSpoken = true;
          speak(q2.text, q2.role);
        }

        if (raw < 1) {
          travelRafRef.current = requestAnimationFrame(step);
        } else {
          travelRafRef.current = null;
          playCheckHorn(soundFx);
          travelArriveTimerRef.current = window.setTimeout(() => {
            travelArriveTimerRef.current = null;
            launchBattle(warNum, false);
          }, 420);
        }
      };

      travelRafRef.current = requestAnimationFrame(step);
    },
    [cancelTravelTimers, launchBattle, soundFx, speak],
  );

  const markWarConquered = useCallback(
    (warNum: number) => {
      let nextState = realmState;
      if (!realmState.conqueredWars.includes(warNum)) {
        nextState = {
          ...realmState,
          conqueredWars: [...realmState.conqueredWars, warNum].sort((a, b) => a - b),
          gold: realmState.gold + 45,
          stone: realmState.stone + 25,
          food: realmState.food + 20,
        };
      }
      persistRealm(nextState);
      onCompleteMission(warNum);
    },
    [onCompleteMission, persistRealm, realmState],
  );

  // Trigger War Loss after 10 wrong tries! Lose 1 land ONLY if player holds > 1 land.
  const triggerWarDefeat = useCallback(() => {
    const cur = realmState.conqueredWars;
    let updatedConquered = [...cur];
    let removedName: string | null = null;
    if (cur.length > 1) {
      const lastWarNum = cur[cur.length - 1];
      updatedConquered = cur.slice(0, -1);
      removedName = getWarByNumber(lastWarNum).landName;
    }
    persistRealm({
      ...realmState,
      conqueredWars: updatedConquered,
      warsLost: (realmState.warsLost || 0) + 1,
    });
    setLostLandName(removedName);
    playCheckHorn(soundFx);
    setScreen('defeat');
    const msg = removedName
      ? `We ran out of tries and lost ${removedName}. Regroup at the castle — we’ll win it back!`
      : 'We ran out of tries, but our last homeland still stands! Train in the castle and strike again!';
    speak(msg, 'k');
  }, [persistRealm, realmState, soundFx, speak]);

  // Guided War Beat Advance
  const advanceBattleBeat = () => {
    if (!act || !guidedStep) return;
    setWrongMsg(null);
    if (battlePhase === 'intro') {
      if (beatIdx < act.introBeats.length - 1) {
        const nextIdx = beatIdx + 1;
        setBeatIdx(nextIdx);
        playSwitchWhoosh(soundFx);
        const beat = act.introBeats[nextIdx];
        focusForBeat(beat);
        speak(beat.line, beat.speakerRole);
      } else {
        setBeatIdx(0);
        setBattlePhase('briefing');
        playSwitchWhoosh(soundFx);
        const beat = guidedStep.briefing[0];
        if (beat) {
          focusForBeat(beat);
          speak(beat.line, beat.speakerRole);
        }
      }
      return;
    }

    if (battlePhase === 'briefing') {
      if (beatIdx < guidedStep.briefing.length - 1) {
        const nextIdx = beatIdx + 1;
        setBeatIdx(nextIdx);
        playSwitchWhoosh(soundFx);
        const beat = guidedStep.briefing[nextIdx];
        focusForBeat(beat);
        speak(beat.line, beat.speakerRole);
      } else {
        setBattlePhase('play');
        setHintStage(0);
        playSwitchWhoosh(soundFx);
        battleSceneRef.current?.focusCamera('hero', guidedStep.from);
      }
    }
  };

  // Guided Move Execution (Wars 1–4) with emotional sacrifice farewells!
  const executeGuidedMove = useCallback(async () => {
    if (!act || !guidedStep || battlePhase !== 'play') return;
    setBattlePhase('animating');
    setWrongMsg(null);
    setHintStage(0);

    const c = chessRef.current;
    const isKnight = guidedStep.activeRole === 'n';
    const isCapture = Boolean(
      guidedStep.isCaptureExpected || c.get(guidedStep.to as Parameters<typeof c.get>[0]),
    );
    const promoteTo = guidedStep.promotion as HeroPieceRole | undefined;

    const applied = c.move({
      from: guidedStep.from,
      to: guidedStep.to,
      promotion: guidedStep.promotion || 'q',
    });
    if (!applied) {
      setBattlePhase('play');
      return;
    }

    if (isCapture) window.setTimeout(() => playCaptureImpact(soundFx), isKnight ? 410 : 350);
    else window.setTimeout(() => playMoveThud(soundFx), isKnight ? 430 : 370);

    await battleSceneRef.current?.animateMove(guidedStep.from, guidedStep.to, {
      isCapture,
      isKnight,
      promoteTo,
      isMate: Boolean(guidedStep.isMateExpected || c.isCheckmate()),
    });

    setFen(c.fen());
    if (guidedStep.isMateExpected || c.isCheckmate()) {
      playVictoryFanfare(soundFx);
      setBannerLine({
        speaker: HERO_NAMES[guidedStep.activeRole].name,
        role: guidedStep.activeRole,
        text: guidedStep.afterMoveLine,
      });
      speak(guidedStep.afterMoveLine, guidedStep.activeRole);
      markWarConquered(war.warNumber);
      battleSceneRef.current?.focusCamera('victory');
      window.setTimeout(() => setScreen('victory'), 650);
      return;
    }

    if (guidedStep.isCheckExpected || c.isCheck()) playCheckHorn(soundFx);
    setBannerLine({
      speaker: HERO_NAMES[guidedStep.activeRole].name,
      role: guidedStep.activeRole,
      text: guidedStep.afterMoveLine,
    });
    speak(guidedStep.afterMoveLine, guidedStep.activeRole);

    await new Promise((r) => window.setTimeout(r, 1150));

    if (guidedStep.enemyReply) {
      const er = guidedStep.enemyReply;
      const ePiece = c.get(er.from as Parameters<typeof c.get>[0]);
      const eVictim = c.get(er.to as Parameters<typeof c.get>[0]);
      const eApplied = c.move({ from: er.from, to: er.to });
      if (eApplied) {
        if (eVictim && eVictim.color === 'w') {
          // Emotional sacrifice farewell from our brave fallen hero!
          const victimRole = eVictim.type as HeroPieceRole;
          const lines = HERO_PERSONALITIES[victimRole].sacrificeLines;
          const farewell = lines[Math.floor(Math.random() * lines.length)];
          setBannerLine({
            speaker: `${HERO_NAMES[victimRole].name}’s Brave Sacrifice`,
            role: victimRole,
            text: farewell,
            emotional: true,
          });
          speak(farewell, victimRole);
        } else {
          setBannerLine({ speaker: 'Battlefield', role: 'k', text: er.speakerLine });
        }

        battleSceneRef.current?.focusCamera('enemy', er.from);
        if (eVictim) window.setTimeout(() => playCaptureImpact(soundFx), 350);
        else window.setTimeout(() => playMoveThud(soundFx), 360);
        await battleSceneRef.current?.animateMove(er.from, er.to, {
          isCapture: Boolean(eVictim),
          isKnight: ePiece?.type === 'n',
          isEnemy: true,
        });
        setFen(c.fen());
        await new Promise((r) => window.setTimeout(r, eVictim ? 1650 : 900));
      }
    }

    const nextIdx = stepIdx + 1;
    if (nextIdx < act.steps.length) {
      const nextStep = act.steps[nextIdx];
      setStepIdx(nextIdx);
      setBeatIdx(0);
      setBannerLine(null);
      setBattlePhase('briefing');
      playSwitchWhoosh(soundFx);
      const firstBrief = nextStep.briefing[0];
      if (firstBrief) {
        focusForBeat(firstBrief);
        speak(firstBrief.line, firstBrief.speakerRole);
      }
    }
  }, [act, battlePhase, focusForBeat, guidedStep, markWarConquered, soundFx, speak, stepIdx, war.warNumber]);

  // Independent 3D Move Execution (Wars 5–60) with 10-try enforcement!
  const executeFreeMove = useCallback(
    async (fromSq: string, toSq: string) => {
      if (battlePhase !== 'play') return;
      const c = chessRef.current;
      const legal = c.moves({
        square: fromSq as Parameters<typeof c.moves>[0]['square'],
        verbose: true,
      });
      const candidate = legal.find((m) => m.to === toSq);
      if (!candidate) return;

      const isBest =
        fromSq.toLowerCase() === (war.bestFrom || '').toLowerCase() &&
        toSq.toLowerCase() === (war.bestTo || '').toLowerCase();

      if (!isBest) {
        const remaining = triesLeft - 1;
        setTriesLeft(remaining);
        setSelectedSq(null);
        setLegalTargets([]);
        if (remaining <= 0) {
          triggerWarDefeat();
          return;
        }
        const quip =
          remaining <= 2
            ? `Careful, Commander! Only ${remaining} ${remaining === 1 ? 'try' : 'tries'} left before we lose this battle!`
            : `Not the winning strike — ${remaining} tries left! Check forcing checks & captures.`;
        setWrongMsg(quip);
        playMoveThud(soundFx);
        return;
      }

      setBattlePhase('animating');
      setSelectedSq(null);
      setLegalTargets([]);
      setWrongMsg(null);
      setHintStage(0);

      const applied = c.move({
        from: fromSq,
        to: toSq,
        promotion: candidate.flags.includes('p') ? 'q' : undefined,
      });
      if (!applied) {
        setBattlePhase('play');
        return;
      }

      const isCapture = Boolean(applied.captured);
      const isKnight = applied.piece === 'n';
      const isMate = c.isCheckmate();
      const promoteTo = applied.promotion as HeroPieceRole | undefined;

      if (isCapture) window.setTimeout(() => playCaptureImpact(soundFx), isKnight ? 410 : 350);
      else window.setTimeout(() => playMoveThud(soundFx), isKnight ? 430 : 370);

      battleSceneRef.current?.focusCamera('hero', fromSq);
      await battleSceneRef.current?.animateMove(fromSq, toSq, {
        isCapture,
        isKnight,
        promoteTo,
        isMate,
      });

      setFen(c.fen());
      playVictoryFanfare(soundFx);
      const heroRole = applied.piece as HeroPieceRole;
      const cheers = HERO_PERSONALITIES[heroRole].victoryLines;
      setBannerLine({
        speaker: HERO_NAMES[heroRole].name,
        role: heroRole,
        text: isMate ? cheers[0] : `${war.landName} falls to your command!`,
      });
      speak(war.explain, heroRole);
      markWarConquered(war.warNumber);
      battleSceneRef.current?.focusCamera('victory');
      window.setTimeout(() => setScreen('victory'), 700);
    },
    [battlePhase, markWarConquered, soundFx, speak, triesLeft, triggerWarDefeat, war],
  );

  const handleBattle3DSquareClick = useCallback(
    (sq: string) => {
      if (screen !== 'battle' || battlePhase !== 'play') return;

      if (war.mode === 'guided' && guidedStep) {
        if (sq === guidedStep.to) {
          executeGuidedMove();
        } else if (sq === guidedStep.from) {
          playSwitchWhoosh(soundFx);
          battleSceneRef.current?.focusCamera('hero', guidedStep.from);
          setWrongMsg(`Ready! Click ${guidedStep.to.toUpperCase()} to strike.`);
        } else {
          setWrongMsg(
            `Click the glowing emerald beacon on ${guidedStep.to.toUpperCase()} to send ${HERO_NAMES[guidedStep.activeRole].name}.`,
          );
        }
        return;
      }

      const c = chessRef.current;
      if (selectedSq && legalTargets.includes(sq)) {
        executeFreeMove(selectedSq, sq);
        return;
      }
      if (selectedSq === sq) {
        setSelectedSq(null);
        setLegalTargets([]);
        return;
      }
      const clickedPiece = c.get(sq as Parameters<typeof c.get>[0]);
      if (clickedPiece && clickedPiece.color === war.playerSide) {
        const moves = c.moves({
          square: sq as Parameters<typeof c.moves>[0]['square'],
          verbose: true,
        });
        setSelectedSq(sq);
        setLegalTargets([...new Set(moves.map((m) => m.to))]);
        setWrongMsg(null);
        playSwitchWhoosh(soundFx);
        battleSceneRef.current?.focusCamera('hero', sq);
      } else if (selectedSq) {
        setSelectedSq(null);
        setLegalTargets([]);
      } else {
        setWrongMsg(`Select one of your ${war.playerSide === 'b' ? 'dark' : 'commanded'} pieces to move.`);
      }
    },
    [battlePhase, executeFreeMove, executeGuidedMove, guidedStep, legalTargets, screen, selectedSq, soundFx, war.mode, war.playerSide],
  );

  // Interactive Lesson Drill square click (works identically in BOTH 3D and 2D!)
  const handleLessonSquareClick = useCallback(
    async (sq: string) => {
      if (lessonSolved) return;
      const c = lessonChessRef.current;
      if (lessonSelSq && lessonLegalTargets.includes(sq)) {
        if (sq === war.lesson.demoTo && lessonSelSq === war.lesson.demoFrom) {
          const m = c.move({ from: lessonSelSq, to: sq, promotion: 'q' });
          if (m) {
            setLessonSelSq(null);
            setLessonLegalTargets([]);
            setLessonSolved(true);
            setDemoPlayed(true);
            if (viewDim === '3d') {
              playCaptureImpact(soundFx);
              await lessonSceneRef.current?.animateMove(m.from, m.to, {
                isCapture: Boolean(m.captured),
                isKnight: m.piece === 'n',
                isMate: c.isCheckmate(),
              });
            } else {
              playVictoryFanfare(soundFx);
            }
            setLessonFen(c.fen());
            const { nextState, leveledUp, newLevel } = awardHeroXp(
              { ...realmState, tacticDrillsSolved: (realmState.tacticDrillsSolved || 0) + 1 },
              war.lesson.teacherRole,
              1,
            );
            persistRealm(nextState);
            const tName = HERO_NAMES[war.lesson.teacherRole].name;
            setLessonMsg(
              leveledUp
                ? `Awesome! ${tName} leveled up to Lv.${newLevel}! You’re ready to march into War ${war.warNumber}!`
                : `Nailed it! +1 XP to ${tName}. Now use this exact idea in War ${war.warNumber}!`,
            );
            onToast(`Tactic mastered! +1 XP for ${tName}.`, 'success');
          }
          return;
        }
        setLessonMsg(
          `Close! Look at the highlighted squares ${war.lesson.demoFrom.toUpperCase()} → ${war.lesson.demoTo.toUpperCase()} to learn this tactic.`,
        );
        setLessonSelSq(null);
        setLessonLegalTargets([]);
        return;
      }

      const piece = c.get(sq as Parameters<typeof c.get>[0]);
      if (piece && piece.color === c.turn()) {
        const moves = c.moves({
          square: sq as Parameters<typeof c.moves>[0]['square'],
          verbose: true,
        });
        setLessonSelSq(sq);
        setLessonLegalTargets([...new Set(moves.map((m) => m.to))]);
        setLessonMsg(null);
      } else {
        setLessonSelSq(null);
        setLessonLegalTargets([]);
      }
    },
    [lessonLegalTargets, lessonSelSq, lessonSolved, onToast, persistRealm, realmState, soundFx, viewDim, war.lesson, war.warNumber],
  );

  // Optional Hero Training Puzzle square click (works in BOTH 3D and 2D!)
  const handleTrainSquareClick = useCallback(
    async (sq: string) => {
      if (trainSolved || !activeTrainPuzzle) return;
      const c = trainChessRef.current;
      if (trainSelSq && trainLegalTargets.includes(sq)) {
        if (
          trainSelSq.toLowerCase() === activeTrainPuzzle.bestFrom.toLowerCase() &&
          sq.toLowerCase() === activeTrainPuzzle.bestTo.toLowerCase()
        ) {
          const m = c.move({
            from: trainSelSq,
            to: sq,
            promotion: activeTrainPuzzle.promotion || 'q',
          });
          if (m) {
            setTrainSelSq(null);
            setTrainLegalTargets([]);
            setTrainSolved(true);
            if (viewDim === '3d') {
              if (m.captured) playCaptureImpact(soundFx);
              else playMoveThud(soundFx);
              await trainSceneRef.current?.animateMove(m.from, m.to, {
                isCapture: Boolean(m.captured),
                isKnight: m.piece === 'n',
                promoteTo: m.promotion as HeroPieceRole | undefined,
                isMate: c.isCheckmate(),
              });
            }
            playVictoryFanfare(soundFx);
            setTrainFen(c.fen());
            const { nextState, leveledUp, newLevel } = awardHeroXp(realmState, trainHero, 1);
            persistRealm(nextState);
            const hero = HERO_NAMES[trainHero];
            const cheer = HERO_PERSONALITIES[trainHero].victoryLines[0];
            setTrainMsg(
              leveledUp
                ? `${hero.name} LEVELED UP to Lv.${newLevel}! “${cheer}”`
                : `+1 Power XP for ${hero.name}! “${cheer}”`,
            );
            onToast(
              leveledUp
                ? `${hero.name} reached Level ${newLevel}!`
                : `${hero.name} grew stronger (+1 XP)!`,
              'success',
            );
          }
          return;
        }
        setTrainMsg(`Not quite! Try another move — or tap Hint for ${HERO_NAMES[trainHero].name}.`);
        setTrainSelSq(null);
        setTrainLegalTargets([]);
        return;
      }

      const piece = c.get(sq as Parameters<typeof c.get>[0]);
      if (piece && piece.color === c.turn()) {
        const moves = c.moves({
          square: sq as Parameters<typeof c.moves>[0]['square'],
          verbose: true,
        });
        setTrainSelSq(sq);
        setTrainLegalTargets([...new Set(moves.map((m) => m.to))]);
        setTrainMsg(null);
      } else {
        setTrainSelSq(null);
        setTrainLegalTargets([]);
      }
    },
    [activeTrainPuzzle, onToast, persistRealm, realmState, soundFx, trainHero, trainLegalTargets, trainSelSq, trainSolved, viewDim],
  );

  const toggleViewDim = (next: '3d' | '2d') => {
    setViewDim(next);
    if (next === '3d' && !realmState.used3DLesson) {
      persistRealm({ ...realmState, used3DLesson: true });
    }
  };

  const renderColorSwatches = () => (
    <div
      className="flex items-center gap-1.5 rounded-2xl bg-[#090c0f]/92 border border-[#24303d] px-3 py-1.5"
      title="Choose your kingdom army color"
    >
      <span className="text-[11px] font-medium text-slate-400 mr-1 hidden sm:inline">Army</span>
      {KING_COLORS.map((c) => {
        const selected = c.id === realmState.kingColorId;
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => selectKingColor(c.id)}
            aria-label={`Set army color to ${c.label}`}
            title={c.label}
            className={`w-5 h-5 rounded-full border-2 transition cursor-pointer ${
              selected ? 'border-[#e6cd8d] scale-110' : 'border-[#334155] hover:border-slate-300'
            }`}
            style={{ backgroundColor: c.swatch }}
          />
        );
      })}
    </div>
  );

  const renderDimToggle = () => (
    <div className="flex items-center rounded-2xl bg-[#090c0f]/92 border border-[#24303d] p-0.5 text-xs font-semibold">
      <button
        type="button"
        onClick={() => toggleViewDim('3d')}
        className={`px-3 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer transition ${
          viewDim === '3d' ? 'bg-[#1c6b4a] text-white' : 'text-slate-400 hover:text-white'
        }`}
      >
        <Box className="w-3.5 h-3.5" />
        <span>3D</span>
      </button>
      <button
        type="button"
        onClick={() => toggleViewDim('2d')}
        className={`px-3 py-1.5 rounded-xl flex items-center gap-1 cursor-pointer transition ${
          viewDim === '2d' ? 'bg-[#1c6b4a] text-white' : 'text-slate-400 hover:text-white'
        }`}
      >
        <Grid className="w-3.5 h-3.5" />
        <span>2D</span>
      </button>
    </div>
  );

  const renderVoiceBtn = () => (
    <button
      type="button"
      onClick={() =>
        setVoiceEnabled((v) => {
          if (v) stopSpeech();
          return !v;
        })
      }
      className={`px-3 py-2 rounded-2xl border text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
        voiceEnabled
          ? 'bg-[#1c6b4a] border-[#34d399]/50 text-white'
          : 'bg-[#090c0f]/92 border-[#24303d] text-slate-300 hover:text-white'
      }`}
    >
      {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
      <span className="hidden sm:inline">{voiceEnabled ? 'Voice On' : 'Voice'}</span>
    </button>
  );

  const conqueredCount = realmState.conqueredWars.length;
  const nextWarAfterVictory =
    war.warNumber < TOTAL_REALM_WARS ? getWarByNumber(war.warNumber + 1) : null;

  // =========================================================================
  // SCREEN 1: PAINTED REALM EXPANSION MAP (60 Territories)
  // =========================================================================
  if (screen === 'map') {
    return (
      <div className="relative w-full h-[calc(100vh-136px)] min-h-[600px] rounded-3xl overflow-hidden border border-[#24303d] bg-[#090c0f] shadow-2xl">
        <img
          src={STORY_ASSETS.realmMap}
          alt={`${currentRealm.name} map showing 60 territories`}
          className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none transition-all duration-500"
          style={{ filter: currentRealm.mapFilter }}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: currentRealm.mapOverlay }}
        />

        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {ALL_REALM_WARS.slice(0, -1).map((node, idx) => {
            const nxt = ALL_REALM_WARS[idx + 1];
            const bothConquered =
              realmState.conqueredWars.includes(node.warNumber) &&
              realmState.conqueredWars.includes(nxt.warNumber);
            const leadingToNext =
              realmState.conqueredWars.includes(node.warNumber) &&
              nxt.warNumber === nextUnlockedWarNum;
            if (!bothConquered && !leadingToNext) return null;
            return (
              <line
                key={node.warNumber}
                x1={node.xPct}
                y1={node.yPct}
                x2={nxt.xPct}
                y2={nxt.yPct}
                stroke={bothConquered ? colorTheme.accentHex : '#e6cd8d'}
                strokeWidth={bothConquered ? '0.45' : '0.32'}
                strokeDasharray={leadingToNext ? '1.2 0.9' : undefined}
                strokeOpacity={bothConquered ? 0.9 : 0.7}
              />
            );
          })}
        </svg>

        <div className="absolute inset-0">
          {ALL_REALM_WARS.map((node) => {
            const done = realmState.conqueredWars.includes(node.warNumber);
            const unlocked = isWarUnlocked(node.warNumber);
            const isNext = !allConquered && node.warNumber === nextUnlockedWarNum;
            const isSelected = node.warNumber === selectedWarNum;
            return (
              <button
                key={node.warNumber}
                type="button"
                onClick={() => {
                  setSelectedWarNum(node.warNumber);
                  playSwitchWhoosh(soundFx);
                }}
                title={`War ${node.warNumber}: ${node.landName} (${node.regionName})`}
                className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer transition-transform hover:scale-125 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e6cd8d] rounded-full"
                style={{
                  left: `${node.xPct}%`,
                  top: `${node.yPct}%`,
                  zIndex: isSelected || isNext ? 15 : done ? 10 : 5,
                }}
              >
                {isNext ? (
                  <span
                    className={`w-7 h-7 rounded-full border-2 flex items-center justify-center shadow-lg ${
                      isSelected ? 'scale-125' : ''
                    }`}
                    style={{ backgroundColor: '#0d1218', borderColor: '#e6cd8d' }}
                  >
                    <Crown className="w-3.5 h-3.5 text-[#e6cd8d]" />
                  </span>
                ) : done ? (
                  <span
                    className={`w-4.5 h-4.5 rounded-full border-2 block shadow ${
                      isSelected ? 'scale-125 ring-2 ring-white/80' : ''
                    }`}
                    style={{ backgroundColor: colorTheme.swatch, borderColor: colorTheme.accentHex }}
                  />
                ) : (
                  <span
                    className={`w-3.5 h-3.5 rounded-full border block ${
                      unlocked
                        ? 'bg-[#1c6b4a]/90 border-[#6ee7b7]'
                        : 'bg-[#0d1218]/80 border-[#475569]'
                    } ${isSelected ? 'scale-135 ring-2 ring-[#e6cd8d]' : ''}`}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Top Bar */}
        <div className="pointer-events-none absolute top-4 left-4 right-4 flex flex-wrap items-start justify-between gap-3 z-20">
          <div className="pointer-events-auto rounded-2xl bg-[#090c0f]/92 border border-[#24303d] px-4 py-2.5 flex items-center gap-3">
            <MapIcon className="w-4 h-4 text-[#e6cd8d] shrink-0" />
            <div>
              <div className="text-[11px] font-medium leading-none" style={{ color: currentRealm.accentHex }}>
                Realm {currentRealm.id} / {MAX_REALMS} · {currentRealm.name}
              </div>
              <div className="font-royal text-base sm:text-lg font-bold text-white leading-tight mt-0.5 tabular-nums">
                {conqueredCount} / {TOTAL_REALM_WARS} Lands · Oakhaven
              </div>
            </div>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            {renderColorSwatches()}
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  const all60 = Array.from({ length: TOTAL_REALM_WARS }, (_, i) => i + 1);
                  persistRealm({ ...realmState, conqueredWars: all60 });
                  onToast('Admin: All 60 wars unlocked!', 'success');
                }}
                className="px-3 py-2 rounded-2xl bg-[#3b1c2e]/95 hover:bg-[#52243f] border border-[#f59e0b]/60 text-xs font-bold text-[#fde68a] flex items-center gap-1.5 cursor-pointer"
              >
                <Unlock className="w-3.5 h-3.5" />
                <span>Unlock All 60</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => loadTrainPuzzle('n', 0)}
              className="px-3.5 py-2 rounded-2xl bg-[#090c0f]/92 hover:bg-[#182029] border border-[#c9a45c]/50 text-xs font-semibold text-[#e6cd8d] flex items-center gap-1.5 cursor-pointer"
            >
              <Dumbbell className="w-3.5 h-3.5" />
              <span>Train Pieces</span>
            </button>
            {renderVoiceBtn()}
          </div>
        </div>

        {/* Bottom Dock */}
        <div className="absolute left-1/2 -translate-x-1/2 bottom-4 w-[min(920px,94%)] z-20">
          <div className="rounded-3xl bg-[#0d1218]/94 border border-[#24303d] shadow-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                <span className="text-[#e6cd8d] font-bold">
                  War {war.warNumber} / {TOTAL_REALM_WARS}
                </span>
                <span className="text-slate-600">·</span>
                <span className="text-slate-300">{war.regionName}</span>
                <span className="text-slate-600">·</span>
                <span className="text-[#6ee7b7]">{getModeLabel(war.mode)}</span>
                {war.mode !== 'guided' && (
                  <span className="text-amber-300">· 10 Tries Rule</span>
                )}
              </div>
              <div className="font-royal text-lg sm:text-xl font-bold text-white leading-tight truncate">
                {war.landName} — {war.title}
              </div>
              <div className="text-xs text-slate-400">
                Castle Tactic: <span className="text-[#f3e3b4] font-medium">{war.lesson.name}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {allConquered && currentRealm.id === MAX_REALMS && (
                <button
                  type="button"
                  onClick={handleReplayFromRealm1}
                  className="px-4 py-2.5 rounded-xl bg-[#275782] hover:bg-[#2f6899] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Replay Realm 1</span>
                </button>
              )}
              {allConquered && (
                <button
                  type="button"
                  onClick={handleExpandNextLevel}
                  className="px-5 py-2.5 rounded-xl bg-[#c9a45c] hover:bg-[#e6cd8d] text-[#090c0f] text-sm font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{currentRealm.id < MAX_REALMS ? 'Return Home' : 'Grand Finale'}</span>
                </button>
              )}
              {isWarUnlocked(war.warNumber) ? (
                <button
                  type="button"
                  onClick={() => openCastle(war.warNumber)}
                  className="px-5 py-2.5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Crown className="w-4 h-4 text-[#e6cd8d]" />
                  <span>Enter 3D Castle</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => openCastle(nextUnlockedWarNum)}
                  className="px-5 py-2.5 rounded-xl bg-[#182029] hover:bg-[#24303d] border border-[#24303d] text-slate-200 text-sm font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Lock className="w-4 h-4 text-[#c9a45c]" />
                  <span>Go to War {nextUnlockedWarNum}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // SCREEN 2: LIVING 4-STORY ROYAL CASTLE (Tidy HUD + 12 Towns + Histories!)
  // =========================================================================
  if (screen === 'castle') {
    const ep = CASTLE_EPISODES[episodeId];
    const bubbleRole: HeroPieceRole = customCastleSpeech?.role || activeSpeaker;
    const bubbleText =
      customCastleSpeech?.text ||
      (castleMode === 'council' ? war.cabinBeats[castleBeatIdx]?.line : HERO_IDLE_BUBBLES[bubbleRole][0]);
    const bubbleTag =
      customCastleSpeech?.tag ||
      (castleMode === 'council' ? 'War Council' : HERO_LIVING_SPOTS[bubbleRole].activity);
    const townTier = computeTownTier(
      realmState.conqueredWars.length,
      realmState.fixedTownProblems.length,
      isAdmin ? adminTownTierOverride : null,
    );
    const selectedProblem = selectedTownProblemId
      ? TOWN_PROBLEMS.find((tp) => tp.id === selectedTownProblemId) || null
      : null;
    const historyEntry = historyHero ? HERO_HISTORIES[historyHero] : null;
    const activeHouse = houseModalId
      ? TOWN_HOUSES_DATA.find((h) => h.id === houseModalId) || null
      : null;

    const handleJumpZone = (zId: CastleZoneId) => {
      setCastleMode('living');
      setSelectedTownProblemId(null);
      setDrawerOpen(false);
      setFocusZoneRequest((prev) => ({ id: zId, nonce: (prev?.nonce || 0) + 1 }));
    };

    const handleAwardResources = (delta: {
      gold: number;
      stone: number;
      food: number;
      miniGameWon?: boolean;
    }) => {
      persistRealm({
        ...realmState,
        gold: realmState.gold + delta.gold,
        stone: realmState.stone + delta.stone,
        food: realmState.food + delta.food,
        miniGamesWon: realmState.miniGamesWon + (delta.miniGameWon ? 1 : 0),
      });
    };

    const handleFixTownProblem = (probId: string) => {
      const prob = TOWN_PROBLEMS.find((tp) => tp.id === probId);
      if (!prob || realmState.fixedTownProblems.includes(probId)) return;
      if (
        !isAdmin &&
        (realmState.gold < prob.goldCost ||
          realmState.stone < prob.stoneCost ||
          realmState.food < prob.foodCost)
      ) {
        onToast('Need more resources! Win a war or play a castle mini-game.', 'info');
        return;
      }
      persistRealm({
        ...realmState,
        gold: Math.max(0, realmState.gold - (isAdmin ? 0 : prob.goldCost) + prob.rewardGold),
        stone: Math.max(0, realmState.stone - (isAdmin ? 0 : prob.stoneCost)),
        food: Math.max(0, realmState.food - (isAdmin ? 0 : prob.foodCost)),
        fixedTownProblems: [...realmState.fixedTownProblems, probId],
      });
      setSelectedTownProblemId(null);
      setActiveSpeaker('k');
      setCustomCastleSpeech({ role: 'k', text: prob.fixedLine, tag: 'Town Fixed!' });
      playVictoryFanfare(soundFx);
      onToast(`${prob.title} fixed! +${prob.rewardGold} Gold & wealthier town!`, 'success');
    };

    const floorGroups: { label: string; zones: typeof CASTLE_ZONES }[] = [
      { label: 'Floor 1 · Ground', zones: CASTLE_ZONES.filter((z) => z.floor === 1) },
      { label: 'Floor 2 · Study & Puzzles', zones: CASTLE_ZONES.filter((z) => z.floor === 2) },
      { label: 'Floor 3 & 4 · Upper Keep', zones: CASTLE_ZONES.filter((z) => z.floor === 3 || z.floor === 4) },
      { label: 'Outside & Town', zones: CASTLE_ZONES.filter((z) => z.floor === 0) },
    ];

    return (
      <div className="relative w-full h-[calc(100vh-136px)] min-h-[620px] rounded-3xl overflow-hidden border border-[#24303d] bg-[#090c0f] shadow-2xl">
        <CastleCouncil3D
          colorTheme={colorTheme}
          controlledHero={controlledHero}
          activeSpeaker={bubbleRole}
          speakerBubbleText={bubbleText}
          speakerBubbleTag={bubbleTag}
          heroLevels={realmState.heroLevels}
          castleMode={castleMode}
          episodeId={episodeId}
          episodeResolved={isEpisodeResolved}
          foundClues={foundClues}
          rescueDone={rescueDone}
          townTier={townTier}
          activeTown={activeTown}
          dragonUnlocked={dragonUnlocked}
          goldAmount={realmState.gold}
          fixedTownProblems={realmState.fixedTownProblems}
          focusZoneRequest={focusZoneRequest}
          cameraResetNonce={cameraResetNonce}
          onHeroClick={handleHeroClickInCastle}
          onClueClick={handleClueClick}
          onSpyClick={handleSpyClick}
          onRescueObjectiveClick={handleRescueObjectiveClick}
          onStationClick={(gameId) => setActiveMiniGame(gameId)}
          onPuzzlePaintingClick={(role) => {
            const roleMap: Record<HeroPieceRole, WallPuzzleId> = {
              k: 'dial',
              q: 'tapestry',
              r: 'scale',
              b: 'lanterns',
              n: 'knight_mini',
              p: 'banners',
            };
            setPuzzleRoomStartId(roleMap[role] || 'dial');
            setPuzzleRoomOpen(true);
            playSwitchWhoosh(soundFx);
          }}
          onHistoryPortraitClick={handleOpenHistory}
          onDragonClick={handleLaunchDragon}
          onHouseClick={(hid) => {
            setHouseModalId(hid);
            playSwitchWhoosh(soundFx);
          }}
          onTownProblemClick={(pid) => setSelectedTownProblemId(pid)}
          onSwitchWhoosh={() => playSwitchWhoosh(soundFx)}
          onZoneLabelChange={setCastleZoneLabel}
          onSpyReachedTable={handleSpyReachedTable}
        />

        {/* Single Tidy Top Bar */}
        <div className="pointer-events-none absolute top-3.5 left-3.5 right-3.5 flex items-start justify-between gap-2 z-20">
          <div className="pointer-events-auto rounded-2xl bg-[#090c0f]/92 border border-[#24303d] px-3.5 py-2 flex items-center gap-2.5 min-w-0">
            {castleMode === 'council' ? (
              <Crown className="w-4 h-4 text-[#e6cd8d] shrink-0" />
            ) : episodeId === 'detective' ? (
              <Search className="w-4 h-4 text-amber-300 shrink-0" />
            ) : (
              <Compass className="w-4 h-4 text-[#6ee7b7] shrink-0" />
            )}
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-[#e6cd8d] leading-none flex items-center gap-1.5 truncate">
                <span>{castleMode === 'council' ? `War Council · ${war.landName}` : castleZoneLabel}</span>
                <span className="text-[#6ee7b7] font-mono hidden sm:inline">
                  · {activeTown.name}
                </span>
              </div>
              <div className="text-[11px] text-slate-300 leading-tight mt-0.5 flex items-center gap-2.5 font-mono">
                <span className="text-amber-300">🪙 {realmState.gold}</span>
                <span>🪨 {realmState.stone}</span>
                <span className="text-emerald-300">🌾 {realmState.food}</span>
                <span className="text-slate-400 font-sans hidden md:inline">
                  Tier {townTier.tier} {townTier.name}
                </span>
              </div>
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen((o) => !o)}
              className={`px-3 py-2 rounded-2xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition ${
                drawerOpen
                  ? 'bg-[#1c6b4a] border-[#6ee7b7] text-white'
                  : 'bg-[#090c0f]/92 hover:bg-[#182029] border-[#24303d] text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-[#e6cd8d]" />
              <span>Explore</span>
            </button>
            <button
              type="button"
              onClick={handleLaunchDragon}
              className={`px-3 py-2 rounded-2xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition ${
                dragonUnlocked
                  ? 'bg-[#3b2114]/95 hover:bg-[#522e1b] border-amber-400/70 text-[#fde68a]'
                  : 'bg-[#090c0f]/92 border-[#24303d] text-slate-400 hover:text-slate-200'
              }`}
              title={dragonUnlocked ? 'Enter the Dragon Cave & fly across the 3D World!' : 'Dragon Cave opens in Realm 3'}
            >
              {dragonUnlocked ? (
                <Flame className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Lock className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">{dragonUnlocked ? 'Dragon' : 'Realm 3'}</span>
            </button>
            <button
              type="button"
              onClick={() => setScreen('map')}
              className="px-3 py-2 rounded-2xl bg-[#090c0f]/92 hover:bg-[#182029] border border-[#24303d] text-xs font-semibold text-slate-200 cursor-pointer"
            >
              Wars
            </button>
          </div>
        </div>

        {/* Clean Collapsible Explore Drawer (Floors F1–F4, 12 Towns, Mini-Games, Settings & Admin) */}
        {drawerOpen && (
          <div className="absolute top-[66px] right-3.5 w-[min(340px,92%)] max-h-[calc(100%-175px)] overflow-y-auto z-30 rounded-2xl bg-[#0d1218]/96 border border-[#24303d] shadow-2xl p-3.5 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="font-royal text-sm font-bold text-[#e6cd8d]">
                Castle, Towns & Games
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer p-1"
                aria-label="Close explore menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 4-Story Castle Floor Travel */}
            <div className="space-y-2">
              {floorGroups.map((g) => (
                <div key={g.label} className="space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {g.label}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {g.zones.map((z) => (
                      <button
                        key={z.id}
                        type="button"
                        onClick={() => handleJumpZone(z.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition ${
                          z.kind === 'town'
                            ? 'bg-[#1c6b4a]/70 hover:bg-[#1c6b4a] text-[#fde68a]'
                            : z.floor === 4
                            ? 'bg-[#452414] hover:bg-[#5f311b] text-amber-200 border border-amber-500/30'
                            : 'bg-[#141b24] hover:bg-[#24303d] text-slate-200'
                        }`}
                      >
                        {z.kind === 'town' && <Home className="w-3 h-3 inline mr-1 -mt-0.5" />}
                        {z.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Castle Mini-Games & Progress Map */}
            <div className="pt-2 border-t border-[#24303d] space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Mini-Games & Map
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => { setDrawerOpen(false); setActiveMiniGame('vault'); }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#275782] hover:bg-[#2f6899] text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Gamepad2 className="w-3 h-3" />
                  <span>Vault Lockpick</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setDrawerOpen(false); setActiveMiniGame('memory'); }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#4c1d95] hover:bg-[#5b21b6] text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <BookOpen className="w-3 h-3" />
                  <span>Scroll Memory</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setDrawerOpen(false); setActiveMiniGame('dummy'); }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0369a1] hover:bg-[#0284c7] text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Swords className="w-3 h-3" />
                  <span>Reflex Dummy</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setDrawerOpen(false); setActiveMiniGame('kingdom_map'); }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#182029] hover:bg-[#24303d] border border-[#c9a45c]/50 text-[#e6cd8d] text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <MapIcon className="w-3 h-3" />
                  <span>Kingdom Map</span>
                </button>
              </div>
            </div>

            {/* Oakhaven Houses & Interiors (Click to visit inside!) */}
            <div className="pt-2 border-t border-[#24303d] space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <span>Oakhaven Houses & Chess Tips</span>
                <span className="text-[#6ee7b7] font-mono">T{townTier.tier}/5</span>
              </div>
              <div className="grid grid-cols-1 gap-1 max-h-[168px] overflow-y-auto pr-0.5">
                {TOWN_HOUSES_DATA.map((h) => {
                  const built = isAdmin || townTier.tier >= h.minTier;
                  return (
                    <button
                      key={h.id}
                      type="button"
                      disabled={!built}
                      onClick={() => {
                        setDrawerOpen(false);
                        setHouseModalId(h.id);
                        playSwitchWhoosh(soundFx);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg text-left text-[11px] flex items-center justify-between gap-2 transition border ${
                        built
                          ? 'bg-[#141b24] hover:bg-[#24303d] border-transparent text-slate-200 cursor-pointer'
                          : 'bg-[#0f141a] border-transparent text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <span className="truncate font-semibold">{h.name}</span>
                      <span className="text-[10px] font-mono shrink-0 text-[#e6cd8d]">
                        {built ? 'Enter' : `Tier ${h.minTier}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Wall Puzzle Gallery Shortcut */}
            <div className="pt-2 border-t border-[#24303d]">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setPuzzleRoomStartId('dial');
                  setPuzzleRoomOpen(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[#271f3b] hover:bg-[#372c54] border border-purple-400/40 text-purple-100 text-xs font-semibold flex items-center justify-between cursor-pointer"
              >
                <span>🖼 Wall Puzzle Room (Mixed)</span>
                <span className="font-mono text-[10px] text-[#fde68a]">
                  {(realmState.nonChessSolved || []).length}/6
                </span>
              </button>
            </div>

            {/* Settings Row */}
            <div className="pt-2 border-t border-[#24303d] flex flex-wrap items-center justify-between gap-2">
              {renderColorSwatches()}
              <div className="flex items-center gap-1.5">
                {renderVoiceBtn()}
                <button
                  type="button"
                  onClick={() => { setCameraResetNonce((n) => n + 1); setDrawerOpen(false); }}
                  className="px-2.5 py-2 rounded-2xl bg-[#090c0f]/92 hover:bg-[#182029] border border-[#24303d] text-xs font-semibold text-slate-200 cursor-pointer"
                >
                  View
                </button>
              </div>
            </div>

            {/* Admin Controls (ONLY visible when isAdmin === true) */}
            {isAdmin && (
              <div className="pt-2 border-t border-amber-500/30 space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#fde68a] flex items-center gap-1">
                  <Unlock className="w-3 h-3" />
                  <span>Admin Tools (Unlocked)</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {EPISODE_ORDER.map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => { handleJumpEpisode(id); setDrawerOpen(false); }}
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                        episodeId === id && castleMode === 'living'
                          ? 'bg-[#f59e0b] text-[#090c0f]'
                          : 'bg-[#3b1c2e] text-slate-200 hover:bg-[#52243f]'
                      }`}
                    >
                      {CASTLE_EPISODES[id].shortTag}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {[1, 2, 3, 4, 5].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setAdminTownTierOverride(t)}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                        townTier.tier === t
                          ? 'bg-[#6ee7b7] text-[#090c0f]'
                          : 'bg-[#3b1c2e] text-slate-200 hover:bg-[#52243f]'
                      }`}
                    >
                      T{t}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleAwardResources({ gold: 300, stone: 150, food: 120 })}
                    className="px-2 py-0.5 rounded bg-[#c9a45c] text-[#090c0f] text-[10px] font-bold cursor-pointer"
                  >
                    +Res
                  </button>
                  {!isEpisodeResolved && (
                    <button
                      type="button"
                      onClick={() => { markEpisodeResolved(episodeId); setDrawerOpen(false); }}
                      className="px-2 py-0.5 rounded bg-[#1c6b4a] text-white text-[10px] font-semibold cursor-pointer"
                    >
                      Skip Gate
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1 pt-1">
                  <span className="text-[9px] text-amber-200 font-semibold mr-0.5">Realm:</span>
                  {REALMS_5.map((rlm) => (
                    <button
                      key={rlm.id}
                      type="button"
                      onClick={() => {
                        persistRealm({ ...realmState, realmLevel: rlm.id });
                        onToast(`Admin: Switched to Realm ${rlm.id} (${rlm.name}).`, 'success');
                      }}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                        realmState.realmLevel === rlm.id
                          ? 'bg-[#fde68a] text-[#090c0f]'
                          : 'bg-[#3b1c2e] text-slate-200 hover:bg-[#52243f]'
                      }`}
                    >
                      R{rlm.id}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      setDrawerOpen(false);
                      handleExpandNextLevel();
                    }}
                    className="px-2 py-0.5 rounded bg-[#7c3aed] text-white text-[10px] font-bold cursor-pointer"
                  >
                    Homecoming
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Hero History Plaque Modal (Floor 3 Portrait OR History Button!) */}
        {historyEntry && historyHero && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/55 p-4">
            <div
              className="w-full max-w-[470px] rounded-3xl bg-[#0d1218] border-2 shadow-2xl p-5 space-y-3.5"
              style={{ borderColor: historyEntry.accentHex }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-2xl bg-[#18222c] border flex items-center justify-center text-3xl shrink-0"
                    style={{ borderColor: historyEntry.accentHex, color: historyEntry.accentHex }}
                  >
                    {HERO_NAMES[historyHero].glyph}
                  </div>
                  <div>
                    <div className="font-royal text-lg font-bold text-white leading-tight">
                      {HERO_NAMES[historyHero].name}
                    </div>
                    <div className="text-[11px] font-mono text-[#e6cd8d]">
                      {historyEntry.joinedWhen}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setHistoryHero(null)}
                  className="text-slate-400 hover:text-white cursor-pointer p-1"
                  aria-label="Close hero history"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2.5 text-xs leading-relaxed">
                <div className="rounded-xl bg-[#141b24] border border-[#24303d] p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#e6cd8d] mb-0.5">
                    How They Joined
                  </div>
                  <p className="text-slate-200">{historyEntry.originStory}</p>
                </div>
                <div className="rounded-xl bg-[#141b24] border border-[#24303d] p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#6ee7b7] mb-0.5">
                    Friendships
                  </div>
                  <p className="text-slate-200">{historyEntry.friendship}</p>
                </div>
                <div className="rounded-xl bg-[#141b24] border border-[#24303d] p-3">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-rose-300 mb-0.5">
                    Personal Struggle
                  </div>
                  <p className="text-slate-200">{historyEntry.struggle}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#24303d]">
                <span className="text-[11px] font-mono text-slate-400">
                  Histories Read: {(realmState.historiesRead || []).length}/6
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const r = historyHero;
                      setHistoryHero(null);
                      loadTrainPuzzle(r, 0);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Dumbbell className="w-3.5 h-3.5" />
                    <span>Train {HERO_NAMES[historyHero].title}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setHistoryHero(null)}
                    className="px-3 py-2 rounded-xl bg-[#182029] hover:bg-[#24303d] border border-[#24303d] text-slate-200 text-xs font-semibold cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Selected Town Problem Fix Card! */}
        {selectedProblem && (
          <div className="absolute left-1/2 -translate-x-1/2 bottom-[98px] z-30 w-[min(460px,92%)] rounded-2xl bg-[#0d1218]/96 border border-amber-400/70 shadow-2xl p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wrench className="w-4 h-4 text-amber-300 shrink-0" />
                <div>
                  <div className="font-royal text-sm font-bold text-white leading-tight">
                    {selectedProblem.title}
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">
                    {selectedProblem.villagerLine}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTownProblemId(null)}
                className="text-xs text-slate-400 hover:text-white cursor-pointer px-1.5"
              >
                ✕
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#24303d] text-[11px] font-mono">
              <div className="flex items-center gap-2.5 text-slate-300">
                <span>Cost:</span>
                {selectedProblem.goldCost > 0 && <span className="text-amber-300">🪙{selectedProblem.goldCost}</span>}
                {selectedProblem.stoneCost > 0 && <span>🪨{selectedProblem.stoneCost}</span>}
                {selectedProblem.foodCost > 0 && <span className="text-emerald-300">🌾{selectedProblem.foodCost}</span>}
              </div>
              <button
                type="button"
                onClick={() => handleFixTownProblem(selectedProblem.id)}
                className="px-3.5 py-1.5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Coins className="w-3.5 h-3.5 text-[#e6cd8d]" />
                <span>Fix (+{selectedProblem.rewardGold}🪙)</span>
              </button>
            </div>
          </div>
        )}

        {/* Active In-Castle Mini-Game / Kingdom Map Modal */}
        {activeMiniGame && (
          <CastleMiniGames
            activeGame={activeMiniGame}
            realmState={realmState}
            townTier={townTier}
            onClose={() => setActiveMiniGame(null)}
            onAwardResources={handleAwardResources}
            onJumpZone={handleJumpZone}
            onOpenTrain={(r) => loadTrainPuzzle(r, 0)}
          />
        )}

        {/* Floor 2 Mixed Wall-Painting Puzzle Room (Mostly Non-Chess + Little Chess!) */}
        {puzzleRoomOpen && (
          <CastlePuzzleRoom
            initialPuzzleId={puzzleRoomStartId}
            solvedIds={realmState.nonChessSolved || []}
            onSolve={(pid, reward, title) => {
              const prev = realmState.nonChessSolved || [];
              const first = !prev.includes(pid);
              persistRealm({
                ...realmState,
                nonChessSolved: first ? [...prev, pid] : prev,
                gold: realmState.gold + (first ? reward.gold : 15),
                stone: realmState.stone + (first ? reward.stone : 5),
                food: realmState.food + (first ? reward.food : 5),
                miniGamesWon: realmState.miniGamesWon + (first ? 1 : 0),
              });
              playVictoryFanfare(soundFx);
              onToast(first ? `Solved ${title}! +${reward.gold} Gold` : `Replayed ${title}! +15 Gold`, 'success');
            }}
            onOpenChessTraining={() => {
              setPuzzleRoomOpen(false);
              loadTrainPuzzle(controlledHero, 0);
            }}
            onClose={() => setPuzzleRoomOpen(false)}
          />
        )}

        {/* Cozy Oakhaven House Interior Modal (with Real Spectacular Chess Logo Poster & Chess Tip!) */}
        {activeHouse && (
          <HouseInteriorModal
            house={activeHouse}
            townTierName={townTier.name}
            onPracticeChess={() => {
              setHouseModalId(null);
              openLesson(war.warNumber);
            }}
            onClose={() => setHouseModalId(null)}
          />
        )}

        {/* Active Story Action Choices (Tension Peace Choice OR Rescue Objective Buttons!) */}
        {castleMode === 'living' && !isEpisodeResolved && episodeId === 'tension' && tensionHeard.length >= 2 && (
          <div className="absolute left-1/2 -translate-x-1/2 bottom-[106px] z-20 flex flex-wrap items-center justify-center gap-2 rounded-2xl bg-[#0d1218]/94 border border-amber-400/60 px-3.5 py-2.5 shadow-xl">
            <span className="text-xs font-bold text-amber-300 mr-1">Settle the fight:</span>
            {ep.tensionChoices?.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => handleTensionChoice(ch.id)}
                className="px-3 py-1.5 rounded-xl bg-[#182029] hover:bg-[#1c6b4a] border border-[#c9a45c]/50 text-xs font-semibold text-white cursor-pointer"
              >
                {ch.label}
              </button>
            ))}
          </div>
        )}

        {castleMode === 'living' && !isEpisodeResolved && episodeId === 'rescue' && (
          <div className="absolute left-1/2 -translate-x-1/2 bottom-[106px] z-20 flex flex-wrap items-center justify-center gap-2 rounded-2xl bg-[#0d1218]/94 border border-purple-400/60 px-3.5 py-2.5 shadow-xl">
            {ep.rescueObjectives?.map((obj) => {
              const done = rescueDone.includes(obj.id);
              return (
                <button
                  key={obj.id}
                  type="button"
                  disabled={done}
                  onClick={() => handleRescueObjectiveClick(obj.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                    done
                      ? 'bg-[#1c6b4a]/40 border-[#6ee7b7]/50 text-[#6ee7b7] cursor-default'
                      : 'bg-[#182029] hover:bg-[#2a1f3d] border-purple-400/60 text-white'
                  }`}
                >
                  {done ? `✓ ${obj.label}` : `${HERO_NAMES[obj.requiredHero].glyph} ${obj.label}`}
                </button>
              );
            })}
          </div>
        )}

        {/* Slim Collapsible Bottom Dock — Keeps the Entire 4-Story 3D Castle Wide Open! */}
        <div
          className={`absolute left-1/2 -translate-x-1/2 bottom-3 w-[min(960px,95%)] z-20 transition-transform duration-300 ${
            dockCollapsed ? 'translate-y-[calc(100%-24px)]' : 'translate-y-0'
          }`}
        >
          <div className="flex justify-center mb-1">
            <button
              type="button"
              onClick={() => setDockCollapsed((c) => !c)}
              className="px-3 py-0.5 rounded-full bg-[#090c0f]/92 border border-[#24303d] text-[10px] font-semibold text-slate-300 hover:text-[#e6cd8d] flex items-center gap-1 cursor-pointer"
            >
              {dockCollapsed ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              <span>{dockCollapsed ? 'Controls' : 'Hide'}</span>
            </button>
          </div>

          <div className="rounded-2xl bg-[#0d1218]/94 border border-[#24303d] shadow-2xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
            {/* 6 GTA-Style Hero Switch Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              {HERO_ORDER.map((r, i) => {
                const active = controlledHero === r;
                const lv = realmState.heroLevels[r] || 1;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleHeroClickInCastle(r)}
                    title={`Switch to ${HERO_NAMES[r].name} (${i + 1}) · ${HERO_LIVING_SPOTS[r].activity}`}
                    className={`px-2.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1 cursor-pointer transition ${
                      active
                        ? 'bg-[#1c6b4a]/45 border-[#6ee7b7] text-[#e6cd8d]'
                        : 'bg-[#141b24] border-[#24303d] text-slate-300 hover:border-[#c9a45c]'
                    }`}
                  >
                    <span className="text-[10px] font-mono text-slate-500">{i + 1}</span>
                    <span className="text-base leading-none">{HERO_NAMES[r].glyph}</span>
                    <span className="hidden md:inline text-[11px]">{lv > 1 ? `Lv.${lv}` : HERO_NAMES[r].title}</span>
                  </button>
                );
              })}
            </div>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleOpenHistory(controlledHero)}
                className="px-2.5 py-1.5 rounded-xl bg-[#182029] hover:bg-[#24303d] border border-[#24303d] text-slate-200 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                title={`Read ${HERO_NAMES[controlledHero].name}’s History & Friendships`}
              >
                <ScrollText className="w-3.5 h-3.5 text-[#c9a45c]" />
                <span className="hidden sm:inline">Story</span>
              </button>
              <button
                type="button"
                onClick={() => openLesson(war.warNumber)}
                className="px-2.5 py-1.5 rounded-xl bg-[#275782] hover:bg-[#2f6899] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                title="Learn actual chess tactics in 3D or 2D"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#fde68a]" />
                <span className="hidden sm:inline">Chess</span>
              </button>
              <button
                type="button"
                onClick={() => loadTrainPuzzle(controlledHero, 0)}
                className="px-3 py-1.5 rounded-xl bg-[#182029] hover:bg-[#24303d] border border-[#c9a45c]/50 text-[#e6cd8d] text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Dumbbell className="w-3.5 h-3.5" />
                <span>Train</span>
              </button>

              {castleMode === 'living' ? (
                <button
                  type="button"
                  onClick={handleTeamUpCouncil}
                  className={`px-4 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    canStartWarCouncil
                      ? 'bg-[#1c6b4a] hover:bg-[#24835b] text-white'
                      : 'bg-[#1f2937] border border-[#475569] text-slate-400'
                  }`}
                >
                  {canStartWarCouncil ? (
                    <Crown className="w-3.5 h-3.5 text-[#e6cd8d]" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-amber-300" />
                  )}
                  <span>{canStartWarCouncil ? 'War Council' : 'Story Locked'}</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setCastleMode('living');
                      setActiveSpeaker(controlledHero);
                      setCustomCastleSpeech({
                        role: controlledHero,
                        text: HERO_IDLE_BUBBLES[controlledHero][0],
                        tag: HERO_LIVING_SPOTS[controlledHero].activity,
                      });
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#182029] hover:bg-[#24303d] border border-[#24303d] text-xs font-semibold text-slate-200 cursor-pointer"
                  >
                    Explore
                  </button>
                  {castleBeatIdx < war.cabinBeats.length - 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = castleBeatIdx + 1;
                        setCastleBeatIdx(next);
                        setActiveSpeaker(war.cabinBeats[next].speakerRole);
                        setCustomCastleSpeech({
                          role: war.cabinBeats[next].speakerRole,
                          text: war.cabinBeats[next].line,
                          tag: 'Council',
                        });
                        speak(war.cabinBeats[next].line, war.cabinBeats[next].speakerRole);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#275782] hover:bg-[#2f6899] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <span>Next</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openLesson(war.warNumber)}
                    className="px-3 py-1.5 rounded-xl bg-[#275782] hover:bg-[#2f6899] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Lesson</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startMarchToWar(war.warNumber)}
                    className="px-4 py-1.5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Swords className="w-3.5 h-3.5 text-[#e6cd8d]" />
                    <span>March to War</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // SCREEN 2B: 3D DRAGON CONTINENT EXPLORER (Unlocks at War 30 / Admin!)
  // =========================================================================
  if (screen === 'dragon') {
    const enterTownFromDragon = (townId: number) => {
      const target = REALM_TOWNS_12.find((t) => t.id === townId);
      if (!target) return;
      if (!isAdmin && realmState.conqueredWars.length < target.unlockWar) {
        onToast(`Conquer War ${target.unlockWar} to land at ${target.name}.`, 'info');
        return;
      }
      setActiveTownId(target.id);
      setCastleMode('living');
      setFocusZoneRequest((prev) => ({ id: 'town_square', nonce: (prev?.nonce || 0) + 1 }));
      setScreen('castle');
      playSwitchWhoosh(soundFx);
      onToast(`Landed at ${target.name}!`, 'success');
    };

    const townIsUnlocked = selectedWorldTown
      ? isAdmin || realmState.conqueredWars.length >= selectedWorldTown.unlockWar
      : false;

    return (
      <div className="relative w-full h-[calc(100vh-136px)] min-h-[620px] rounded-3xl overflow-hidden border border-[#24303d] bg-[#090c0f] shadow-2xl">
        <DragonWorld3D
          colorTheme={colorTheme}
          realmLevel={currentRealm.id}
          conqueredCount={conqueredCount}
          exploredCaves={realmState.cavesExplored || []}
          isAdmin={isAdmin}
          onSelectTown={(town) => {
            setSelectedWorldTown(town);
            setSelectedWorldRival(null);
            setSelectedWorldCave(null);
          }}
          onSelectRival={(rival) => {
            setSelectedWorldRival(rival);
            setSelectedWorldTown(null);
            setSelectedWorldCave(null);
          }}
          onSelectCave={(cave) => {
            setSelectedWorldCave(cave);
            setSelectedWorldTown(null);
            setSelectedWorldRival(null);
          }}
          onEnterTown={enterTownFromDragon}
          onNearbyLabel={setDragonLandmarkLabel}
        />

        {/* Tidy Top Bar */}
        <div className="pointer-events-none absolute top-3.5 left-3.5 right-3.5 flex items-start justify-between gap-2 z-20">
          <div className="pointer-events-auto rounded-2xl bg-[#090c0f]/92 border border-amber-400/40 px-3.5 py-2 flex items-center gap-2.5">
            <Flame className="w-4 h-4 text-amber-400 shrink-0" />
            <div>
              <div className="text-[11px] font-semibold text-[#fde68a] leading-none">
                Realm {currentRealm.id}: {currentRealm.name} · {dragonLandmarkLabel}
              </div>
              <div className="text-[11px] text-slate-300 leading-tight mt-0.5">
                WASD fly · Q/E altitude · Click towns, caves or kingdoms
              </div>
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setScreen('castle');
                setFocusZoneRequest((prev) => ({ id: 'dragon_roost', nonce: (prev?.nonce || 0) + 1 }));
              }}
              className="px-3.5 py-2 rounded-2xl bg-[#090c0f]/92 hover:bg-[#182029] border border-[#24303d] text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Castle</span>
            </button>
            <button
              type="button"
              onClick={() => setScreen('map')}
              className="px-3 py-2 rounded-2xl bg-[#090c0f]/92 hover:bg-[#182029] border border-[#24303d] text-xs font-semibold text-slate-200 cursor-pointer"
            >
              Wars
            </button>
          </div>
        </div>

        {/* Selected Landmark Bottom Card */}
        {(selectedWorldTown || selectedWorldRival || selectedWorldCave) && (
          <div className="absolute left-1/2 -translate-x-1/2 bottom-4 w-[min(520px,92%)] z-20 rounded-2xl bg-[#0d1218]/95 border border-[#c9a45c]/60 shadow-2xl px-4 py-3 flex items-center justify-between gap-3">
            {selectedWorldTown ? (
              <>
                <div className="min-w-0">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-[#6ee7b7]">
                    {selectedWorldTown.region} · {townIsUnlocked ? 'Unlocked' : `Unlocks War ${selectedWorldTown.unlockWar}`}
                  </div>
                  <div className="font-royal text-base font-bold text-white truncate">
                    {selectedWorldTown.name}
                  </div>
                  <div className="text-xs text-slate-300 truncate">
                    {selectedWorldTown.tagline}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => enterTownFromDragon(selectedWorldTown.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 flex items-center gap-1.5 cursor-pointer ${
                    townIsUnlocked
                      ? 'bg-[#1c6b4a] hover:bg-[#24835b] text-white'
                      : 'bg-[#1f2937] border border-[#475569] text-slate-400'
                  }`}
                >
                  {townIsUnlocked ? <Home className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                  <span>{townIsUnlocked ? 'Visit Town' : `War ${selectedWorldTown.unlockWar}`}</span>
                </button>
              </>
            ) : selectedWorldCave ? (
              <>
                <div className="min-w-0">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300">
                    Hidden Cave · {(realmState.cavesExplored || []).includes(selectedWorldCave.id) ? 'Explored' : 'Unexplored'}
                  </div>
                  <div className="font-royal text-base font-bold text-white truncate">
                    {selectedWorldCave.name}
                  </div>
                  <div className="text-xs text-slate-300 truncate">
                    Relic inside: {selectedWorldCave.relicName}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCaveOutcome(null);
                    setActiveCaveModal(selectedWorldCave);
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-[#090c0f] text-xs font-bold shrink-0 cursor-pointer"
                >
                  Explore Cave
                </button>
              </>
            ) : selectedWorldRival ? (
              <>
                <div className="min-w-0">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-rose-300">
                    Rival Kingdom · {selectedWorldRival.ruler}
                  </div>
                  <div className="font-royal text-base font-bold text-white truncate">
                    {selectedWorldRival.name}
                  </div>
                  <div className="text-xs text-slate-300 italic truncate">
                    “{selectedWorldRival.motto}”
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setScreen('map')}
                  className="px-4 py-2 rounded-xl bg-[#275782] hover:bg-[#2f6899] text-white text-xs font-bold shrink-0 flex items-center gap-1.5 cursor-pointer"
                >
                  <Swords className="w-3.5 h-3.5" />
                  <span>Wars</span>
                </button>
              </>
            ) : null}
          </div>
        )}

        {/* Interactive Cave Adventure Modal */}
        {activeCaveModal && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/65 p-4">
            <div className="w-full max-w-[490px] rounded-3xl bg-[#0d1218] border-2 border-amber-400/70 shadow-2xl p-5 space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300">
                    Cavern Adventure · Relic: {activeCaveModal.relicName}
                  </div>
                  <h3 className="font-royal text-xl font-bold text-white">
                    {activeCaveModal.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveCaveModal(null)}
                  className="text-slate-400 hover:text-white cursor-pointer p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">{activeCaveModal.riddle}</p>
              <div className="space-y-2">
                {activeCaveModal.choices.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      setCaveOutcome({ text: ch.outcome, ok: ch.correct });
                      if (ch.correct) {
                        const prev = realmState.cavesExplored || [];
                        const first = !prev.includes(activeCaveModal.id);
                        persistRealm({
                          ...realmState,
                          cavesExplored: first ? [...prev, activeCaveModal.id] : prev,
                          gold: realmState.gold + (first ? activeCaveModal.rewardGold : 20),
                          stone: realmState.stone + (first ? activeCaveModal.rewardStone : 10),
                          food: realmState.food + (first ? activeCaveModal.rewardFood : 5),
                        });
                        playVictoryFanfare(soundFx);
                        onToast(
                          first
                            ? `Discovered ${activeCaveModal.relicName}! +${activeCaveModal.rewardGold} Gold`
                            : 'Cavern revisited! +20 Gold',
                          'success',
                        );
                      } else {
                        playMoveThud(soundFx);
                      }
                    }}
                    className="w-full text-left px-3.5 py-2.5 rounded-xl bg-[#141b24] hover:bg-[#1f2c3a] border border-[#2c3a4b] text-xs font-semibold text-white cursor-pointer transition"
                  >
                    {ch.label}
                  </button>
                ))}
              </div>
              {caveOutcome && (
                <div
                  className={`rounded-xl border px-3.5 py-2 text-xs font-medium ${
                    caveOutcome.ok
                      ? 'bg-[#12261e] border-[#34d399]/50 text-emerald-100'
                      : 'bg-[#2a1c17] border-amber-400/50 text-amber-100'
                  }`}
                >
                  {caveOutcome.text}
                </div>
              )}
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setActiveCaveModal(null)}
                  className="px-4 py-1.5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white text-xs font-bold cursor-pointer"
                >
                  Leave Cave
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // SCREEN 2C: SPOILER-FREE POST-WAR HOMECOMING STORY (After Each 60 Lands!)
  // =========================================================================
  if (screen === 'homecoming') {
    const story = HOMECOMING_STORIES[homecomingRealmNum];
    const beat = story.beats[homecomingBeatIdx] || story.beats[0];
    const isLast = homecomingBeatIdx >= story.beats.length - 1;
    const moodAccent =
      beat.mood === 'warm'
        ? '#fde68a'
        : beat.mood === 'suspense'
        ? '#fb923c'
        : beat.mood === 'mystery'
        ? '#a78bfa'
        : '#6ee7b7';

    return (
      <div
        className="relative w-full h-[calc(100vh-136px)] min-h-[600px] rounded-3xl overflow-hidden border border-[#24303d] shadow-2xl flex flex-col justify-between p-6 sm:p-10"
        style={{ background: story.bgGradient }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-mono uppercase tracking-widest text-[#e6cd8d]">
              {story.subtitle} · Realm {homecomingRealmNum} Complete
            </div>
            <h2 className="font-royal text-2xl sm:text-4xl font-bold text-white mt-1">
              {story.title}
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-300 bg-black/30 px-3 py-1 rounded-full border border-white/15">
            {homecomingBeatIdx + 1} / {story.beats.length}
          </span>
        </div>

        {/* Center Living Hero Spotlight */}
        <div className="flex flex-col items-center justify-center text-center space-y-5 my-auto max-w-[660px] mx-auto">
          <div
            className="w-24 h-24 rounded-3xl bg-[#0d1218]/90 border-2 flex items-center justify-center text-5xl shadow-2xl transition-colors duration-300"
            style={{ borderColor: moodAccent, color: moodAccent }}
          >
            {HERO_NAMES[beat.speakerRole].glyph}
          </div>
          <div className="space-y-2">
            <div className="text-xs font-mono font-bold uppercase tracking-widest" style={{ color: moodAccent }}>
              {beat.speakerName}
            </div>
            <p className="font-royal text-xl sm:text-3xl text-white leading-snug">
              “{beat.line}”
            </p>
          </div>
          {isLast && (
            <div className="rounded-2xl bg-black/45 border border-[#e6cd8d]/50 px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#fde68a]">
              {story.nextUnlockReveal}
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setScreen('map')}
            className="px-4 py-2 rounded-xl bg-black/35 hover:bg-black/55 border border-white/15 text-xs font-semibold text-slate-300 cursor-pointer"
          >
            Back to Map
          </button>
          <div className="flex items-center gap-2">
            {homecomingBeatIdx > 0 && (
              <button
                type="button"
                onClick={() => setHomecomingBeatIdx((i) => Math.max(0, i - 1))}
                className="px-4 py-2.5 rounded-xl bg-[#182029] hover:bg-[#24303d] text-slate-200 text-xs font-semibold cursor-pointer"
              >
                Back
              </button>
            )}
            {isLast && homecomingRealmNum === MAX_REALMS && (
              <button
                type="button"
                onClick={handleReplayFromRealm1}
                className="px-5 py-2.5 rounded-xl bg-[#275782] hover:bg-[#2f6899] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Replay from Realm 1</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  handleFinishHomecoming();
                } else {
                  const next = homecomingBeatIdx + 1;
                  setHomecomingBeatIdx(next);
                  const nb = story.beats[next];
                  if (nb) speak(nb.line, nb.speakerRole);
                  playSwitchWhoosh(soundFx);
                }
              }}
              className="px-6 py-2.5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white text-sm font-bold flex items-center gap-2 cursor-pointer"
            >
              <span>
                {isLast
                  ? homecomingRealmNum < MAX_REALMS
                    ? `Enter Realm ${homecomingRealmNum + 1}`
                    : 'Finish Grand Story'
                  : 'Continue'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // SCREEN 3: INTERACTIVE 3D / 2D TACTIC LESSON & DRILL BEFORE WAR
  // =========================================================================
  if (screen === 'lesson') {
    const teacher = HERO_NAMES[war.lesson.teacherRole];
    return (
      <div className="relative w-full h-[calc(100vh-136px)] min-h-[600px] rounded-3xl overflow-hidden border border-[#24303d] bg-[#090c0f] shadow-2xl flex flex-col">
        {viewDim === '3d' ? (
          <div className="absolute inset-0">
            <Story3DScene
              key={`lesson-${war.warNumber}-${lessonNonce}`}
              ref={lessonSceneRef}
              fen={lessonFen}
              colorTheme={colorTheme}
              arenaTint={war.arenaTint}
              fogHex={war.fogHex}
              playerSide="w"
              activeSquare={lessonSelSq || (lessonSolved ? null : war.lesson.demoFrom)}
              targetSquare={!lessonSolved && demoPlayed ? war.lesson.demoTo : null}
              legalTargetSquares={lessonLegalTargets}
              interactive={!lessonSolved}
              onSquareClick={handleLessonSquareClick}
            />
          </div>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#0b1016] via-[#0d141c] to-[#101c17] pb-44 pt-20 px-4">
            <div className="w-full max-w-[390px] aspect-square rounded-2xl overflow-hidden border-2 border-[#c9a45c]/60 shadow-2xl">
              <ChessBoardView
                fen={lessonFen}
                orientation="w"
                pieceStyleId={pieceStyleId}
                selectedSq={lessonSelSq}
                markedSquares={lessonSolved ? [] : [war.lesson.demoFrom, war.lesson.demoTo]}
                lastMove={
                  demoPlayed ? { from: war.lesson.demoFrom, to: war.lesson.demoTo } : null
                }
                showLegalDots={true}
                interactive={!lessonSolved}
                onSquareClick={handleLessonSquareClick}
                ariaLabel={`2D tactic lesson for ${war.lesson.name}`}
              />
            </div>
          </div>
        )}

        {/* Top Bar */}
        <div className="pointer-events-none relative z-20 flex flex-wrap items-start justify-between gap-3 p-4">
          <div className="pointer-events-auto rounded-2xl bg-[#090c0f]/92 border border-[#24303d] px-4 py-2.5 flex items-center gap-3">
            <BookOpen className="w-4 h-4 text-[#6ee7b7] shrink-0" />
            <div>
              <div className="text-[11px] font-medium text-[#c9a45c] leading-none">
                Tactic Lesson · Taught by {teacher.name}
              </div>
              <div className="font-royal text-sm sm:text-base font-bold text-white leading-tight mt-0.5">
                {war.lesson.name}
              </div>
            </div>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            {renderDimToggle()}
            <button
              type="button"
              onClick={() => openCastle(war.warNumber)}
              className="px-3.5 py-2 rounded-2xl bg-[#090c0f]/92 hover:bg-[#182029] border border-[#24303d] text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>3D Castle</span>
            </button>
          </div>
        </div>

        {/* Bottom Dock */}
        <div className="absolute left-1/2 -translate-x-1/2 bottom-4 w-[min(920px,94%)] z-20">
          <div className="rounded-3xl bg-[#0d1218]/94 border border-[#24303d] shadow-2xl p-4 sm:p-5 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs leading-relaxed">
              <div className="rounded-xl bg-[#141b24] border border-[#24303d] px-3.5 py-2.5 text-slate-200">
                <span className="font-bold text-[#e6cd8d]">Tactic: </span>
                {war.lesson.rule}
              </div>
              <div className="rounded-xl bg-[#141b24] border border-[#24303d] px-3.5 py-2.5 text-slate-300">
                <span className="font-bold text-[#6ee7b7]">Opening Tip: </span>
                {war.lesson.openingTip}
              </div>
            </div>

            {lessonMsg && (
              <div className="rounded-xl bg-[#13261e] border border-[#34d399]/50 px-3.5 py-2 text-xs text-emerald-100 font-medium">
                {lessonMsg}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 border-t border-[#24303d]">
              <span className="text-xs text-slate-300">
                {lessonSolved
                  ? 'Practice drill cleared! Ready for battle!'
                  : `Try it yourself: move ${war.lesson.demoFrom.toUpperCase()} → ${war.lesson.demoTo.toUpperCase()} on the ${viewDim.toUpperCase()} board!`}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openLesson(war.warNumber)}
                  className="px-3.5 py-2 rounded-xl bg-[#182029] hover:bg-[#24303d] border border-[#24303d] text-xs font-semibold text-slate-200 flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDemoPlayed((d) => !d)}
                  className="px-3.5 py-2 rounded-xl bg-[#c9a45c] hover:bg-[#e6cd8d] text-[#090c0f] text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{demoPlayed ? 'Hide Beacon' : 'Show Move'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => startMarchToWar(war.warNumber)}
                  className="px-5 py-2 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Swords className="w-4 h-4 text-[#e6cd8d]" />
                  <span>Start War {war.warNumber}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // SCREEN 3B: ANIMATED ARMY MARCH / TRAVEL CUTSCENE ACROSS THE REALM
  // =========================================================================
  if (screen === 'travel') {
    const startX = travelFromPos.x;
    const startY = travelFromPos.y;
    const endX = war.xPct;
    const endY = war.yPct;
    // Gentle arc curve so the army visibly marches along a scenic road (not stiff straight teleport)
    const ctrlX = (startX + endX) / 2;
    const ctrlY = Math.min(startY, endY) - Math.max(6, Math.abs(endX - startX) * 0.25);
    const t = travelProgress;
    const inv = 1 - t;
    const curX = inv * inv * startX + 2 * inv * t * ctrlX + t * t * endX;
    const curY = inv * inv * startY + 2 * inv * t * ctrlY + t * t * endY;
    const activeQuote =
      travelProgress >= 0.48 && travelQuotes[1] ? travelQuotes[1] : travelQuotes[0];
    const pct = Math.round(travelProgress * 100);
    const facingRight = endX >= startX;

    return (
      <div className="relative w-full h-[calc(100vh-136px)] min-h-[600px] rounded-3xl overflow-hidden border border-[#24303d] bg-[#090c0f] shadow-2xl">
        <img
          src={STORY_ASSETS.realmMap}
          alt={`Your six chess heroes marching from ${travelFromPos.name} to ${war.landName}`}
          className="absolute inset-0 w-full h-full object-cover select-none pointer-events-none transition-transform duration-1000"
          style={{
            transform: `scale(${1.08 + t * 0.08}) translate(${(50 - curX) * 0.14}%, ${(50 - curY) * 0.14}%)`,
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(9,12,15,0.72) 0%, rgba(9,12,15,0.16) 28%, rgba(9,12,15,0.22) 66%, rgba(9,12,15,0.92) 100%)',
          }}
        />

        {/* SVG Supply Lines + Active Glowing March Trail */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {/* Previously conquered roads */}
          {ALL_REALM_WARS.slice(0, -1).map((node, idx) => {
            const nxt = ALL_REALM_WARS[idx + 1];
            const both =
              realmState.conqueredWars.includes(node.warNumber) &&
              realmState.conqueredWars.includes(nxt.warNumber);
            if (!both) return null;
            return (
              <line
                key={node.warNumber}
                x1={node.xPct}
                y1={node.yPct}
                x2={nxt.xPct}
                y2={nxt.yPct}
                stroke={colorTheme.accentHex}
                strokeWidth="0.4"
                strokeOpacity="0.55"
              />
            );
          })}

          {/* Full dotted target road ahead */}
          <path
            d={`M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${endX} ${endY}`}
            fill="none"
            stroke="#e6cd8d"
            strokeWidth="0.45"
            strokeDasharray="1.4 1.1"
            strokeOpacity="0.55"
          />

          {/* Glowing traveled footprint path behind the marching army */}
          <path
            d={`M ${startX} ${startY} Q ${startX + (ctrlX - startX) * t} ${startY + (ctrlY - startY) * t} ${curX} ${curY}`}
            fill="none"
            stroke="#34d399"
            strokeWidth="0.72"
            strokeLinecap="round"
            strokeOpacity="0.92"
          />
        </svg>

        {/* Origin Fort Marker */}
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10 flex flex-col items-center gap-1"
          style={{ left: `${startX}%`, top: `${startY}%` }}
        >
          <span
            className="w-5 h-5 rounded-full border-2 shadow-lg block"
            style={{ backgroundColor: colorTheme.swatch, borderColor: colorTheme.accentHex }}
          />
          <span className="px-2 py-0.5 rounded-lg bg-[#090c0f]/90 border border-[#24303d] text-[10px] font-semibold text-slate-200 whitespace-nowrap">
            {travelFromPos.name}
          </span>
        </div>

        {/* Destination Battlefield Marker */}
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10 flex flex-col items-center gap-1"
          style={{ left: `${endX}%`, top: `${endY}%` }}
        >
          <span className="w-8 h-8 rounded-full bg-[#0d1218] border-2 border-[#e6cd8d] flex items-center justify-center shadow-xl">
            <Swords className="w-4 h-4 text-[#e6cd8d]" />
          </span>
          <span className="px-2 py-0.5 rounded-lg bg-[#090c0f]/95 border border-[#c9a45c]/70 text-[10px] font-bold text-[#e6cd8d] whitespace-nowrap">
            War {war.warNumber}: {war.landName}
          </span>
        </div>

        {/* ALL 6 LIVING PIECES MARCHING TOGETHER ALONG THE ROAD! */}
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none z-20 flex flex-col items-center"
          style={{ left: `${curX}%`, top: `${curY}%` }}
        >
          <div
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-2xl border-2 shadow-2xl"
            style={{
              backgroundColor: 'rgba(13, 18, 24, 0.94)',
              borderColor: colorTheme.accentHex,
            }}
          >
            {(facingRight ? HERO_ORDER : [...HERO_ORDER].reverse()).map((r, i) => (
              <span
                key={r}
                className="text-base sm:text-xl leading-none inline-block"
                style={{
                  color: i === 0 ? '#e6cd8d' : colorTheme.swatch === '#1c222a' ? '#e2e8f0' : colorTheme.swatch,
                  transform: `translateY(${Math.sin(t * Math.PI * 10 + i * 1.1) * -3}px)`,
                }}
              >
                {HERO_NAMES[r].glyph}
              </span>
            ))}
          </div>
          <span className="mt-1 px-2 py-0.5 rounded-md bg-[#1c6b4a] border border-[#34d399]/60 text-[10px] font-mono font-bold text-white whitespace-nowrap shadow">
            Marching · {pct}%
          </span>
        </div>

        {/* Top Bar */}
        <div className="pointer-events-none absolute top-4 left-4 right-4 flex flex-wrap items-start justify-between gap-3 z-20">
          <div className="pointer-events-auto rounded-2xl bg-[#090c0f]/92 border border-[#24303d] px-4 py-2.5 flex items-center gap-3">
            <MapIcon className="w-4 h-4 text-[#e6cd8d] shrink-0" />
            <div>
              <div className="text-[11px] font-medium text-[#c9a45c] leading-none">
                Journey to {war.regionName}
              </div>
              <div className="font-royal text-sm sm:text-base font-bold text-white leading-tight mt-0.5">
                {travelFromPos.name} → {war.landName}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              cancelTravelTimers();
              launchBattle(war.warNumber, false);
            }}
            className="pointer-events-auto px-4 py-2 rounded-2xl bg-[#090c0f]/92 hover:bg-[#182029] border border-[#24303d] text-xs font-semibold text-[#e6cd8d] cursor-pointer"
          >
            Skip March →
          </button>
        </div>

        {/* Bottom Road-Trip Dialogue & Progress Dock */}
        <div className="absolute left-1/2 -translate-x-1/2 bottom-4 w-[min(920px,94%)] z-20">
          <div className="rounded-3xl bg-[#0d1218]/94 border border-[#24303d] shadow-2xl p-4 sm:p-5 space-y-3">
            {activeQuote && (
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-[#18222c] border border-[#c9a45c]/60 flex items-center justify-center text-2xl text-[#e6cd8d] shrink-0">
                  {HERO_NAMES[activeQuote.role].glyph}
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="text-xs font-mono font-bold text-[#c9a45c] uppercase">
                    {HERO_NAMES[activeQuote.role].name} · On the Road
                  </div>
                  <p className="font-royal text-base sm:text-xl text-white leading-snug">
                    “{activeQuote.text}”
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span>Traveling to War {war.warNumber}: {war.landName}</span>
                <span className="text-[#6ee7b7] font-bold">{pct}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#090c0f] overflow-hidden border border-[#24303d]">
                <div
                  className="h-full bg-gradient-to-r from-[#1c6b4a] via-[#34d399] to-[#e6cd8d]"
                  style={{ width: `${Math.max(2, pct)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // SCREEN 4: OPTIONAL PIECE TRAINING PUZZLES (Make Each Piece Stronger!)
  // =========================================================================
  if (screen === 'training' && activeTrainPuzzle) {
    const hero = HERO_NAMES[trainHero];
    const heroLv = realmState.heroLevels[trainHero] || 1;
    const heroXp = realmState.heroXp[trainHero] || 0;
    const pSide: 'w' | 'b' = activeTrainPuzzle.fen.split(' ')[1] === 'b' ? 'b' : 'w';
    const powerLabel = HERO_PERSONALITIES[trainHero].powerLabel;

    return (
      <div className="relative w-full h-[calc(100vh-136px)] min-h-[600px] rounded-3xl overflow-hidden border border-[#24303d] bg-[#090c0f] shadow-2xl flex flex-col">
        {viewDim === '3d' ? (
          <div className="absolute inset-0">
            <Story3DScene
              key={`train-${trainHero}-${trainPuzIdx}-${trainNonce}`}
              ref={trainSceneRef}
              fen={trainFen || activeTrainPuzzle.fen}
              colorTheme={colorTheme}
              arenaTint={0xe6cd8d}
              fogHex={0x0c1118}
              playerSide={pSide}
              activeSquare={trainSelSq || (trainHintShown ? activeTrainPuzzle.bestFrom : null)}
              targetSquare={trainHintShown && !trainSolved ? activeTrainPuzzle.bestTo : null}
              legalTargetSquares={trainLegalTargets}
              interactive={!trainSolved}
              onSquareClick={handleTrainSquareClick}
            />
          </div>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#0b1016] via-[#0d141c] to-[#101c17] pb-44 pt-20 px-4">
            <div className="w-full max-w-[390px] aspect-square rounded-2xl overflow-hidden border-2 border-[#c9a45c]/60 shadow-2xl">
              <ChessBoardView
                fen={trainFen || activeTrainPuzzle.fen}
                orientation={pSide}
                pieceStyleId={pieceStyleId}
                selectedSq={trainSelSq}
                markedSquares={
                  trainHintShown ? [activeTrainPuzzle.bestFrom, activeTrainPuzzle.bestTo] : []
                }
                showLegalDots={true}
                interactive={!trainSolved}
                onSquareClick={handleTrainSquareClick}
                ariaLabel={`Training puzzle for ${hero.name}`}
              />
            </div>
          </div>
        )}

        {/* Top Bar */}
        <div className="pointer-events-none relative z-20 flex flex-wrap items-start justify-between gap-3 p-4">
          <div className="pointer-events-auto rounded-2xl bg-[#090c0f]/92 border border-[#24303d] px-4 py-2.5 flex items-center gap-3">
            <span className="text-2xl text-[#e6cd8d] leading-none">{hero.glyph}</span>
            <div>
              <div className="text-[11px] font-medium text-[#c9a45c] leading-none">
                Piece Training · {powerLabel} Lv.{heroLv} ({heroXp % 2}/2 XP)
              </div>
              <div className="font-royal text-sm sm:text-base font-bold text-white leading-tight mt-0.5">
                Strengthen {hero.name}: {activeTrainPuzzle.title}
              </div>
            </div>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            {renderDimToggle()}
            <button
              type="button"
              onClick={() => openCastle(war.warNumber)}
              className="px-3.5 py-2 rounded-2xl bg-[#090c0f]/92 hover:bg-[#182029] border border-[#24303d] text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>3D Castle</span>
            </button>
          </div>
        </div>

        {/* Bottom Dock with All 6 Piece Selector Buttons */}
        <div className="absolute left-1/2 -translate-x-1/2 bottom-4 w-[min(940px,94%)] z-20">
          <div className="rounded-3xl bg-[#0d1218]/94 border border-[#24303d] shadow-2xl p-4 sm:p-5 space-y-3">
            {/* Click any piece to switch training! */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {HERO_ORDER.map((r) => {
                  const selected = r === trainHero;
                  const lv = realmState.heroLevels[r] || 1;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => loadTrainPuzzle(r, 0)}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition ${
                        selected
                          ? 'bg-[#1c6b4a] border-[#e6cd8d] text-white'
                          : 'bg-[#141b24] border-[#24303d] text-slate-300 hover:border-[#c9a45c]'
                      }`}
                    >
                      <span className="text-base leading-none">{HERO_NAMES[r].glyph}</span>
                      <span>{HERO_NAMES[r].title}</span>
                      <span className="font-mono text-[#e6cd8d]">Lv.{lv}</span>
                    </button>
                  );
                })}
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                Drill {(trainPuzIdx % trainPuzzles.length) + 1} / {trainPuzzles.length}
              </span>
            </div>

            {trainMsg && (
              <div
                className={`rounded-xl border px-3.5 py-2 text-xs font-medium ${
                  trainSolved
                    ? 'bg-[#13261e] border-[#34d399]/50 text-emerald-100'
                    : 'bg-[#182029] border-[#c9a45c]/40 text-[#f3e3b4]'
                }`}
              >
                {trainMsg}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 border-t border-[#24303d] text-xs">
              <span className="text-slate-300">
                {trainSolved
                  ? activeTrainPuzzle.explain
                  : `${pSide === 'b' ? 'Black' : 'White'} to move — solve this drill to make ${hero.name} stronger!`}
              </span>
              <div className="flex items-center gap-2">
                {!trainSolved && (
                  <button
                    type="button"
                    onClick={() => {
                      setTrainHintShown(true);
                      setTrainMsg(activeTrainPuzzle.hint);
                    }}
                    className="px-3 py-2 rounded-xl bg-[#182029] hover:bg-[#24303d] text-[#e6cd8d] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    <span>Hint</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => loadTrainPuzzle(trainHero, (trainPuzIdx + 1) % trainPuzzles.length)}
                  className="px-4 py-2 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Next Drill</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // SCREEN 5, 6, 7: FULL-BLEED 3D BATTLE ARENA, VICTORY & DEFEAT
  // =========================================================================
  const activeBeat: CampaignBeat | null =
    war.mode === 'guided' && act && guidedStep
      ? battlePhase === 'intro'
        ? act.introBeats[beatIdx] || null
        : battlePhase === 'briefing'
        ? guidedStep.briefing[beatIdx] || null
        : null
      : null;

  const activeSquare3D =
    war.mode === 'guided' && guidedStep
      ? battlePhase === 'play'
        ? guidedStep.from
        : activeBeat?.focusSquare || (battlePhase === 'briefing' ? guidedStep.from : null)
      : selectedSq || (hintStage === 2 ? war.bestFrom || null : null);

  const targetSquare3D =
    war.mode === 'guided' && guidedStep
      ? battlePhase === 'play'
        ? guidedStep.to
        : null
      : hintStage === 2 && battlePhase === 'play'
      ? war.bestTo || null
      : null;

  return (
    <div className="relative w-full h-[calc(100vh-136px)] min-h-[580px] rounded-3xl overflow-hidden border border-[#24303d] bg-[#090c0f] shadow-2xl">
      <Story3DScene
        key={`${war.warNumber}-${replayNonce}`}
        ref={battleSceneRef}
        fen={fen}
        colorTheme={colorTheme}
        arenaTint={war.arenaTint}
        fogHex={war.fogHex}
        playerSide={war.playerSide}
        activeSquare={activeSquare3D}
        targetSquare={targetSquare3D}
        legalTargetSquares={war.mode !== 'guided' && battlePhase === 'play' ? legalTargets : []}
        interactive={screen === 'battle' && battlePhase === 'play'}
        onSquareClick={handleBattle3DSquareClick}
      />

      {/* TOP BAR */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex flex-wrap items-start justify-between gap-3 z-20">
        <div className="pointer-events-auto rounded-2xl bg-[#090c0f]/92 border border-[#24303d] px-4 py-2.5 flex items-center gap-3">
          {screen === 'defeat' ? (
            <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <Crown className="w-4 h-4 text-[#e6cd8d] shrink-0" />
          )}
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-[#c9a45c] leading-none">
              War {war.warNumber} / {TOTAL_REALM_WARS} · {war.landName} ({getModeLabel(war.mode)})
            </div>
            <div className="font-royal text-sm sm:text-base font-bold text-white leading-tight mt-0.5 truncate">
              {screen === 'victory'
                ? `+1 Land Captured (${conqueredCount} / ${TOTAL_REALM_WARS})`
                : screen === 'defeat'
                ? lostLandName
                  ? `Defeat — Lost ${lostLandName}`
                  : 'Defeat — Last Homeland Held!'
                : war.mode === 'guided' && act && guidedStep
                ? `Order ${stepIdx + 1} of ${act.steps.length} · ${HERO_NAMES[guidedStep.activeRole].name}`
                : `${war.playerSide === 'b' ? 'Black' : 'White'} to move · ${war.title}`}
            </div>
          </div>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {/* 10-Try Counter Badge on independent wars (War 5+) */}
          {screen === 'battle' && war.mode !== 'guided' && (
            <div
              className={`px-3.5 py-2 rounded-2xl border text-xs font-mono font-bold flex items-center gap-1.5 ${
                triesLeft <= 2
                  ? 'bg-rose-950/95 border-rose-500 text-rose-200'
                  : triesLeft <= 4
                  ? 'bg-amber-950/95 border-amber-500/70 text-amber-200'
                  : 'bg-[#090c0f]/92 border-[#24303d] text-[#6ee7b7]'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              <span>
                {triesLeft} / {MAX_WAR_TRIES} Tries
              </span>
            </div>
          )}
          {renderColorSwatches()}
          {renderVoiceBtn()}
          <button
            type="button"
            onClick={() => openCastle(war.warNumber)}
            className="px-3.5 py-2 rounded-2xl bg-[#090c0f]/92 hover:bg-[#182029] border border-[#24303d] text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Crown className="w-3.5 h-3.5 text-[#c9a45c]" />
            <span className="hidden sm:inline">Castle</span>
          </button>
          <button
            type="button"
            onClick={() => {
              stopSpeech();
              setScreen('map');
            }}
            className="px-3.5 py-2 rounded-2xl bg-[#090c0f]/92 hover:bg-[#182029] border border-[#24303d] text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
          >
            <MapIcon className="w-3.5 h-3.5 text-[#c9a45c]" />
            <span className="hidden sm:inline">Map</span>
          </button>
        </div>
      </div>

      {/* COLLAPSIBLE BOTTOM CONTROL DOCK */}
      <div
        className={`absolute left-1/2 -translate-x-1/2 bottom-4 w-[min(920px,94%)] z-20 transition-transform duration-300 ${
          dockCollapsed ? 'translate-y-[calc(100%-28px)]' : 'translate-y-0'
        }`}
      >
        <div className="flex justify-center mb-1.5">
          <button
            type="button"
            onClick={() => setDockCollapsed((c) => !c)}
            className="px-3 py-1 rounded-full bg-[#090c0f]/92 border border-[#24303d] text-[11px] font-semibold text-slate-300 hover:text-[#e6cd8d] flex items-center gap-1 cursor-pointer"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Show Panel</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>Hide</span>
              </>
            )}
          </button>
        </div>

        <div className="rounded-3xl bg-[#0d1218]/94 border border-[#24303d] shadow-2xl p-4 sm:p-5">
          {/* GUIDED INTRO / BRIEFING */}
          {screen === 'battle' &&
            war.mode === 'guided' &&
            act &&
            guidedStep &&
            (battlePhase === 'intro' || battlePhase === 'briefing') &&
            activeBeat && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-[#18222c] border border-[#c9a45c]/50 flex items-center justify-center text-2xl text-[#e6cd8d] shrink-0">
                    {HERO_NAMES[activeBeat.speakerRole].glyph}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="text-xs font-mono font-bold text-[#c9a45c] uppercase">
                      {activeBeat.speakerName}
                    </div>
                    <p className="font-royal text-base sm:text-xl text-white leading-snug">
                      “{activeBeat.line}”
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setBattlePhase('play');
                      battleSceneRef.current?.focusCamera('hero', guidedStep.from);
                    }}
                    className="px-3 py-2 text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
                  >
                    Skip
                  </button>
                  <button
                    type="button"
                    onClick={advanceBattleBeat}
                    className="px-5 py-2.5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>
                      {battlePhase === 'briefing' && beatIdx === guidedStep.briefing.length - 1
                        ? `Command ${HERO_NAMES[guidedStep.activeRole].title}`
                        : 'Next'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

          {/* GUIDED TURN */}
          {screen === 'battle' && war.mode === 'guided' && guidedStep && battlePhase === 'play' && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#1c6b4a]/35 border border-[#34d399]/50 flex items-center justify-center text-2xl text-[#6ee7b7] shrink-0">
                    {HERO_NAMES[guidedStep.activeRole].glyph}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-mono font-bold text-[#6ee7b7]">
                      YOUR TURN · {HERO_NAMES[guidedStep.activeRole].name.toUpperCase()} (
                      {guidedStep.from.toUpperCase()} → {guidedStep.to.toUpperCase()})
                    </div>
                    <div className="font-royal text-base sm:text-lg text-white leading-snug">
                      {guidedStep.orderPrompt}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={executeGuidedMove}
                  className="px-5 py-2.5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Swords className="w-4 h-4 text-[#e6cd8d]" />
                  <span>Attack {guidedStep.to.toUpperCase()}</span>
                </button>
              </div>
              {wrongMsg && (
                <div className="rounded-xl bg-[#182029] border border-[#c9a45c]/40 px-3.5 py-2 text-xs text-[#f3e3b4]">
                  {wrongMsg}
                </div>
              )}
            </div>
          )}

          {/* INDEPENDENT FREE-PLAY TURN (WARS 5–60, 10 TRIES!) */}
          {screen === 'battle' && war.mode !== 'guided' && battlePhase === 'play' && (
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-mono font-bold text-[#6ee7b7] uppercase">
                    All You, Commander · Find the winning move ({triesLeft} tries left)
                  </div>
                  <div className="font-royal text-base sm:text-lg text-white leading-snug">
                    {selectedSq
                      ? `Selected ${selectedSq.toUpperCase()} — click an emerald ring to strike!`
                      : `Click any ${war.playerSide === 'b' ? 'dark' : 'commanded'} piece on the 3D board!`}
                  </div>
                </div>
              </div>

              {(wrongMsg || hintStage >= 1) && (
                <div className="rounded-xl bg-[#182029] border border-[#c9a45c]/40 px-3.5 py-2 text-xs text-[#f3e3b4]">
                  {wrongMsg || war.hint}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#24303d] text-xs">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => battleSceneRef.current?.focusCamera('overview')}
                    className="px-3 py-1.5 rounded-lg bg-[#182029] hover:bg-[#24303d] text-slate-200 font-medium cursor-pointer"
                  >
                    Board
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      battleSceneRef.current?.focusCamera(
                        'hero',
                        selectedSq || (war.playerSide === 'b' ? 'e7' : 'e2'),
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#182029] hover:bg-[#24303d] text-slate-200 font-medium cursor-pointer"
                  >
                    Hero
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      battleSceneRef.current?.focusCamera(
                        'king',
                        war.playerSide === 'b' ? 'e8' : 'g1',
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#182029] hover:bg-[#24303d] text-slate-200 font-medium cursor-pointer"
                  >
                    King
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setHintStage((h) => (h === 0 ? 1 : h === 1 ? 2 : 0))}
                    className="px-3 py-1.5 rounded-lg bg-[#182029] hover:bg-[#24303d] text-[#e6cd8d] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    <span>
                      {hintStage === 0 ? 'Scout Hint' : hintStage === 1 ? 'Show Beacon' : 'Hide Hint'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openLesson(war.warNumber)}
                    className="px-3 py-1.5 rounded-lg bg-[#182029] hover:bg-[#24303d] text-slate-200 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[#c9a45c]" />
                    <span>Lesson</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* IMPACT / EMOTIONAL SACRIFICE CALLOUT */}
          {screen === 'battle' && battlePhase === 'animating' && (
            <div
              className={`flex items-center gap-3.5 min-h-[56px] rounded-2xl p-2 ${
                bannerLine?.emotional ? 'bg-rose-950/60 border border-rose-500/40' : ''
              }`}
            >
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center text-2xl shrink-0 border ${
                  bannerLine?.emotional
                    ? 'bg-rose-950 border-rose-400/60 text-rose-200'
                    : 'bg-[#c9a45c]/20 border-[#c9a45c]/60 text-[#e6cd8d]'
                }`}
              >
                {bannerLine ? HERO_NAMES[bannerLine.role].glyph : '⚔'}
              </div>
              <div className="min-w-0">
                <div
                  className={`text-[11px] font-mono font-bold uppercase ${
                    bannerLine?.emotional ? 'text-rose-300' : 'text-[#c9a45c]'
                  }`}
                >
                  {bannerLine?.speaker || 'Battle Action'}
                </div>
                <p className="font-royal text-base sm:text-lg text-white leading-snug">
                  {bannerLine?.text || 'Attack in motion...'}
                </p>
              </div>
            </div>
          )}

          {/* VICTORY */}
          {screen === 'victory' && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#6ee7b7] uppercase">
                  <Crown className="w-4 h-4 text-[#e6cd8d]" />
                  <span>
                    {allConquered
                      ? `Realm Level ${realmState.realmLevel} Complete!`
                      : `+1 Territory — ${war.landName} (${conqueredCount} / ${TOTAL_REALM_WARS})`}
                  </span>
                </div>
                <p className="font-royal text-base sm:text-lg text-white leading-snug">
                  {war.explain}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {allConquered ? (
                  <button
                    type="button"
                    onClick={handleExpandNextLevel}
                    className="px-5 py-2.5 rounded-xl bg-[#c9a45c] hover:bg-[#e6cd8d] text-[#090c0f] text-sm font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{currentRealm.id < MAX_REALMS ? 'Return Home' : 'Grand Finale'}</span>
                  </button>
                ) : (
                  nextWarAfterVictory && (
                    <button
                      type="button"
                      onClick={() => openCastle(nextWarAfterVictory.warNumber)}
                      className="px-5 py-2.5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Crown className="w-4 h-4 text-[#e6cd8d]" />
                      <span>Return to 3D Castle</span>
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => setScreen('map')}
                  className="px-4 py-2.5 rounded-xl bg-[#182029] hover:bg-[#24303d] border border-[#24303d] text-slate-200 text-sm font-semibold cursor-pointer"
                >
                  Map
                </button>
              </div>
            </div>
          )}

          {/* DEFEAT (10 Tries Exhausted — loses 1 land if player holds > 1 land!) */}
          {screen === 'defeat' && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-rose-300 uppercase">
                  <ShieldAlert className="w-4 h-4" />
                  <span>
                    {lostLandName
                      ? `War Lost — Enemy Claimed ${lostLandName}`
                      : 'War Lost — Your Last Homeland Stands!'}
                  </span>
                </div>
                <p className="font-royal text-base sm:text-lg text-white leading-snug">
                  {lostLandName
                    ? 'You now hold ' +
                      conqueredCount +
                      ' lands. Head back to the 3D Castle to train your pieces and reclaim it!'
                    : 'With only one homeland left, the King refuses to surrender it! Study the tactic and try again.'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openCastle(war.warNumber)}
                  className="px-5 py-2.5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Crown className="w-4 h-4 text-[#e6cd8d]" />
                  <span>3D Castle</span>
                </button>
                <button
                  type="button"
                  onClick={() => launchBattle(war.warNumber, false)}
                  className="px-4 py-2.5 rounded-xl bg-[#275782] hover:bg-[#2f6899] text-white text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Retry War</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
