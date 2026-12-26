import { useMemo, useState, type FormEvent } from 'react';
import {
  Award,
  CheckCircle2,
  Eye,
  Gamepad2,
  Lock,
  Mail,
  MessageSquare,
  Palette,
  Puzzle,
  Trophy,
} from 'lucide-react';
import {
  ACHIEVEMENTS_54,
  TOTAL_ACHIEVEMENTS,
  type AchievementCategory,
  type AchievementMeta,
} from '../data/achievements';
import type { RealmSaveState } from '../data/storyCampaign';
import type { PlayerProfile, TabId, WatchableGame } from '../types/chess';
import { isInappropriateText } from '../utils/safety';

interface LobbyViewProps {
  profile: PlayerProfile;
  solvedCount: number;
  realmState: RealmSaveState;
  achievementMeta: AchievementMeta;
  liveGames: WatchableGame[];
  onSwitchTab: (tab: TabId) => void;
  onOpenProfile: () => void;
  onToast: (message: string, type?: 'info' | 'success' | 'error') => void;
}

const CATEGORIES: { id: AchievementCategory; label: string }[] = [
  { id: 'all', label: `All (${TOTAL_ACHIEVEMENTS})` },
  { id: 'story', label: 'Story Mode' },
  { id: 'club', label: 'Play' },
  { id: 'puzzles', label: 'Puzzles & Tactics' },
  { id: 'kingdom', label: 'Wars' },
  { id: 'heroes', label: 'Heroes' },
  { id: 'towns', label: 'Town & Caves' },
  { id: 'rating', label: 'Rating' },
];

const TIER_STYLES = {
  bronze: 'border-amber-700/50 text-amber-300',
  silver: 'border-slate-400/50 text-slate-200',
  gold: 'border-[#c9a45c]/70 text-[#e6cd8d]',
  royal: 'border-[#34d399]/70 text-[#6ee7b7]',
};

export function LobbyView({
  profile,
  solvedCount,
  realmState,
  achievementMeta,
  liveGames,
  onSwitchTab,
  onOpenProfile,
  onToast,
}: LobbyViewProps) {
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackKind, setFeedbackKind] = useState('Suggestion');
  const [feedbackText, setFeedbackText] = useState('');
  const [showAllAchievements, setShowAllAchievements] = useState(false);
  const [achCategory, setAchCategory] = useState<AchievementCategory>('all');

  const activeLive = liveGames.filter((g) => !g.status.startsWith('FINISHED'));
  const eloLabel = profile.isAdmin ? 'Admin' : `${profile.elo}`;
  const conqueredCount = realmState.conqueredWars.length;

  const evaluatedAchievements = useMemo(() => {
    const stats = {
      profile,
      solvedCount,
      realm: realmState,
      extra: achievementMeta,
    };
    return ACHIEVEMENTS_54.map((def) => ({
      ...def,
      unlocked: def.check(stats),
    }));
  }, [achievementMeta, profile, realmState, solvedCount]);

  const unlockedCount = useMemo(
    () => evaluatedAchievements.filter((a) => a.unlocked).length,
    [evaluatedAchievements],
  );

  const filteredAchievements = useMemo(() => {
    const list =
      achCategory === 'all'
        ? evaluatedAchievements
        : evaluatedAchievements.filter((a) => a.category === achCategory);
    return showAllAchievements ? list : list.slice(0, 8);
  }, [achCategory, evaluatedAchievements, showAllAchievements]);

  const pctEarned = Math.round((unlockedCount / Math.max(1, TOTAL_ACHIEVEMENTS)) * 100);

  const handleFeedback = (e: FormEvent) => {
    e.preventDefault();
    const clean = feedbackText.trim();
    if (!clean) return;
    if (isInappropriateText(clean)) {
      onToast('Please keep feedback respectful.', 'error');
      return;
    }
    setFeedbackText('');
    setFeedbackOpen(false);
    onToast(`${feedbackKind} received. Thank you.`, 'success');
  };

  return (
    <div className="space-y-6 animate-panel">
      {/* Majestic Hero Panel */}
      <section className="rounded-3xl border border-[#24303d] bg-gradient-to-br from-[#11161c] via-[#11161c] to-[#13261e]/80 p-7 sm:p-9 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="flex items-center gap-4 min-w-0">
          <img
            src="/assets/aistudio/Online_Chess_Chrome_Emblem_ec7161d0.png"
            alt="Online Chess logo"
            className="w-16 h-16 sm:w-20 sm:h-20 object-contain mix-blend-screen shrink-0"
          />
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-400">
              <span className="text-[#e6cd8d] font-royal font-bold tracking-wide text-sm">Online Chess</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-slate-200">
                {profile.isAdmin ? 'Admin' : `${profile.elo} Elo`}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#6ee7b7]">
                {unlockedCount} / {TOTAL_ACHIEVEMENTS} Achievements
              </span>
              {profile.loggedIn && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#6ee7b7]">Synced</span>
                </>
              )}
            </div>
            <h2 className="font-royal text-3xl sm:text-4xl font-bold text-white tracking-tight [text-wrap:balance]">
              Welcome back, <span className="text-[#e6cd8d]">{profile.username}</span>
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onSwitchTab('play')}
            className="px-6 py-3 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white text-sm font-semibold transition flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Gamepad2 className="w-4 h-4 text-[#e6cd8d]" />
            <span>Play Now</span>
          </button>
          <button
            type="button"
            onClick={onOpenProfile}
            className="px-5 py-3 rounded-xl bg-[#182029] hover:bg-[#24303d] border border-[#24303d] text-sm font-semibold text-slate-100 transition flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Palette className="w-4 h-4 text-[#c9a45c]" />
            <span>{profile.loggedIn ? 'Customize' : 'Sign In'}</span>
          </button>
        </div>
      </section>

      {/* Live Match Strip (only when active) */}
      {activeLive.length > 0 && (
        <div className="bg-[#11161c] border border-[#1c6b4a]/70 rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 text-sm">
            <span className="font-mono text-xs font-bold text-[#6ee7b7] shrink-0">LIVE</span>
            <span className="font-semibold text-white truncate">{activeLive[0].title}</span>
          </div>
          <button
            type="button"
            onClick={() => onSwitchTab('watch')}
            className="px-3.5 py-2 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white text-xs font-semibold transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Spectate</span>
          </button>
        </div>
      )}

      {/* Minimal 3-Metric Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onSwitchTab('puzzles')}
          className="text-left bg-[#11161c] hover:border-[#c9a45c]/55 border border-[#24303d] rounded-2xl p-6 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-400 mb-3">
            <span>Classic Puzzles</span>
            <Puzzle className="w-4 h-4 text-[#c9a45c]" />
          </div>
          <div className="text-3xl font-bold font-mono tabular-nums text-white">
            {solvedCount}
            <span className="text-base text-slate-500 font-medium"> / 50</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSwitchTab('leaderboard')}
          className="text-left bg-[#11161c] hover:border-[#c9a45c]/55 border border-[#24303d] rounded-2xl p-6 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-400 mb-3">
            <span>Club Rating</span>
            <Trophy className="w-4 h-4 text-[#c9a45c]" />
          </div>
          <div className="text-3xl font-bold font-mono tabular-nums text-[#e6cd8d]">
            {eloLabel}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSwitchTab('story')}
          className="text-left bg-[#11161c] hover:border-[#c9a45c]/55 border border-[#24303d] rounded-2xl p-6 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-400 mb-3">
            <span>3D Castle Kingdom</span>
            <Award className="w-4 h-4 text-[#7cb8eb]" />
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-white tracking-tight">
            {realmState.realmLevel > 1 ? `Lv.${realmState.realmLevel} · ` : ''}
            {Math.min(conqueredCount, 60)} / 60
          </div>
        </button>
      </div>

      {/* 54 Achievements Hall + Explore Club */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_0.85fr] gap-6 items-start">
        <div className="bg-[#11161c] border border-[#24303d] rounded-3xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Award className="w-5 h-5 text-[#c9a45c] shrink-0" />
              <div>
                <h3 className="font-royal text-lg font-bold text-white leading-tight">
                  Achievements Hall
                </h3>
                <div className="text-xs text-slate-400 tabular-nums">
                  {unlockedCount} of {TOTAL_ACHIEVEMENTS} earned ({pctEarned}%)
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowAllAchievements((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-[#182029] hover:bg-[#24303d] border border-[#24303d] text-xs font-semibold text-[#e6cd8d] cursor-pointer"
            >
              {showAllAchievements ? 'Show Fewer' : `View All ${TOTAL_ACHIEVEMENTS}`}
            </button>
          </div>

          {/* Progress Bar */}
          <div className="h-2 w-full rounded-full bg-[#090c0f] overflow-hidden border border-[#24303d]">
            <div
              className="h-full bg-gradient-to-r from-[#1c6b4a] via-[#c9a45c] to-[#e6cd8d] transition-all duration-500"
              style={{ width: `${Math.max(2, pctEarned)}%` }}
            />
          </div>

          {/* Category Filter Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setAchCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  achCategory === cat.id
                    ? 'bg-[#1c6b4a] text-white'
                    : 'bg-[#090c0f] border border-[#24303d] text-slate-400 hover:text-white'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Achievement Cards Grid */}
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 gap-2.5 ${
              showAllAchievements ? 'max-h-[520px] overflow-y-auto pr-1' : ''
            }`}
          >
            {filteredAchievements.map((item) => (
              <div
                key={item.id}
                className={`rounded-2xl border p-3.5 flex items-start gap-3 transition ${
                  item.unlocked
                    ? `bg-[#141f1c] ${TIER_STYLES[item.tier]}`
                    : 'bg-[#0d1116] border-[#1f2935] opacity-75'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-[#090c0f] border border-[#24303d] flex items-center justify-center text-lg shrink-0">
                  {item.glyph}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`text-sm font-semibold truncate ${
                        item.unlocked ? 'text-white' : 'text-slate-400'
                      }`}
                    >
                      {item.title}
                    </div>
                    {item.unlocked ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#6ee7b7] shrink-0" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 leading-snug mt-0.5">
                    {item.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {!showAllAchievements && (
            <button
              type="button"
              onClick={() => setShowAllAchievements(true)}
              className="w-full py-2.5 rounded-xl bg-[#090c0f] hover:bg-[#182029] border border-[#24303d] text-xs font-semibold text-slate-300 hover:text-[#e6cd8d] transition cursor-pointer"
            >
              Show all {TOTAL_ACHIEVEMENTS} achievements
            </button>
          )}
        </div>

        {/* Explore Club */}
        <div className="bg-[#11161c] border border-[#24303d] rounded-3xl p-6 flex flex-col justify-between gap-5">
          <div>
            <h3 className="font-royal text-lg font-bold text-white mb-4">Explore Club</h3>
            <div className="divide-y divide-[#24303d] text-sm">
              <button
                type="button"
                onClick={() => onSwitchTab('story')}
                className="w-full flex items-center justify-between py-3.5 text-left hover:text-[#e6cd8d] transition cursor-pointer"
              >
                <span className="text-[#e6cd8d] font-semibold">3D Castle &amp; Story</span>
                <span className="text-[#6ee7b7] text-xs font-mono tabular-nums">
                  {realmState.realmLevel > 1 ? `Lv.${realmState.realmLevel} · ` : ''}
                  {Math.min(conqueredCount, 60)}/60 Lands
                </span>
              </button>
              <button
                type="button"
                onClick={() => onSwitchTab('play')}
                className="w-full flex items-center justify-between py-3.5 text-left hover:text-[#e6cd8d] transition cursor-pointer"
              >
                <span className="text-slate-200 font-medium">Play &amp; Create Tournament</span>
                <span className="text-[#c9a45c] text-xs font-mono">Premoves · 4 Bots</span>
              </button>
              <button
                type="button"
                onClick={() => onSwitchTab('learn')}
                className="w-full flex items-center justify-between py-3.5 text-left hover:text-[#e6cd8d] transition cursor-pointer"
              >
                <span className="text-slate-200 font-medium">Chess Academy</span>
                <span className="text-[#7cb8eb] text-xs font-mono">4 Voiced Coaches</span>
              </button>
              <button
                type="button"
                onClick={() => onSwitchTab('puzzles')}
                className="w-full flex items-center justify-between py-3.5 text-left hover:text-[#e6cd8d] transition cursor-pointer"
              >
                <span className="text-slate-200 font-medium">Classic Mate Puzzles</span>
                <span className="text-[#6ee7b7] text-xs font-mono">50 Curated</span>
              </button>
              <button
                type="button"
                onClick={() => onSwitchTab('watch')}
                className="w-full flex items-center justify-between py-3.5 text-left hover:text-[#e6cd8d] transition cursor-pointer"
              >
                <span className="text-slate-200 font-medium">Watch Live Games</span>
                <span className="text-slate-400 text-xs font-mono">Spectator Board</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => onSwitchTab('leaderboard')}
              className="px-5 py-2.5 rounded-xl bg-[#182029] hover:bg-[#24303d] border border-[#24303d] text-white font-semibold text-sm transition cursor-pointer whitespace-nowrap"
            >
              Leaderboard
            </button>
            <button
              type="button"
              onClick={() => setFeedbackOpen((v) => !v)}
              className="text-xs font-semibold text-slate-400 hover:text-[#e6cd8d] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{feedbackOpen ? 'Hide Feedback' : 'Send Feedback'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Collapsible Minimal Feedback Drawer */}
      {feedbackOpen && (
        <form
          onSubmit={handleFeedback}
          className="bg-[#11161c] border border-[#24303d] rounded-2xl p-5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center animate-panel"
        >
          <select
            value={feedbackKind}
            onChange={(e) => setFeedbackKind(e.target.value)}
            className="bg-[#090c0f] border border-[#24303d] rounded-xl px-3 py-2.5 text-sm text-white"
          >
            <option value="Suggestion">Suggestion</option>
            <option value="Bug report">Bug report</option>
            <option value="Other">Other</option>
          </select>
          <input
            type="text"
            maxLength={500}
            required
            value={feedbackText}
            onChange={(e) => setFeedbackText(e.target.value)}
            placeholder="Share a note or idea..."
            className="flex-1 bg-[#090c0f] border border-[#24303d] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#c9a45c]"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white text-sm font-semibold transition cursor-pointer whitespace-nowrap"
          >
            Send
          </button>
        </form>
      )}

      {/* Creator Credit under Lobby */}
      <div className="pt-2 border-t border-[#24303d]/80 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-slate-400">
        <span>
          Made by <span className="text-[#e6cd8d] font-semibold">Austin Anish</span>
        </span>
        <span aria-hidden="true" className="text-slate-600">
          ·
        </span>
        <a
          href="mailto:austinanish2013@gmail.com"
          className="inline-flex items-center gap-1.5 text-slate-300 hover:text-[#6ee7b7] transition"
        >
          <Mail className="w-3.5 h-3.5 text-[#c9a45c]" />
          <span>austinanish2013@gmail.com</span>
        </a>
      </div>
    </div>
  );
}
