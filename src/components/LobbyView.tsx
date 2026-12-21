import { useState, type FormEvent } from 'react';
import {
  Award,
  CheckCircle2,
  Eye,
  Gamepad2,
  Mail,
  MessageSquare,
  Palette,
  Puzzle,
  Trophy,
} from 'lucide-react';
import type { PlayerProfile, TabId, WatchableGame } from '../types/chess';
import { isInappropriateText } from '../utils/safety';

interface LobbyViewProps {
  profile: PlayerProfile;
  solvedCount: number;
  liveGames: WatchableGame[];
  onSwitchTab: (tab: TabId) => void;
  onOpenProfile: () => void;
  onToast: (message: string, type?: 'info' | 'success' | 'error') => void;
}

export function LobbyView({
  profile,
  solvedCount,
  liveGames,
  onSwitchTab,
  onOpenProfile,
  onToast,
}: LobbyViewProps) {
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackKind, setFeedbackKind] = useState('Suggestion');
  const [feedbackText, setFeedbackText] = useState('');

  const activeLive = liveGames.filter((g) => !g.status.startsWith('FINISHED'));
  const eloLabel = profile.isAdmin ? 'Admin' : `${profile.elo}`;

  const achievements = [
    {
      title: 'First Tactics',
      meta: '1+ puzzle solved',
      unlocked: solvedCount >= 1,
    },
    {
      title: 'Tactician',
      meta: '10+ puzzles solved',
      unlocked: solvedCount >= 10,
    },
    {
      title: 'Club Climber',
      meta: '1250+ Elo rating',
      unlocked: profile.elo >= 1250,
    },
    {
      title: 'Custom Style',
      meta: 'Picked a custom board or signed in',
      unlocked:
        profile.theme !== 'emerald-gold' || profile.pieceStyle !== 'pstyle-1' || profile.loggedIn,
    },
  ];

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
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-400">
            <span className="text-[#c9a45c]">Spectacular Chess Club</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-slate-200">
              {profile.isAdmin ? 'Admin' : `${profile.elo} Elo`}
            </span>
            {profile.loggedIn && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#6ee7b7]">Progress Synced</span>
              </>
            )}
          </div>
          <h2 className="font-royal text-3xl sm:text-4xl font-bold text-white tracking-tight [text-wrap:balance]">
            Welcome back, <span className="text-[#e6cd8d]">{profile.username}</span>
          </h2>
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
          onClick={onOpenProfile}
          className="text-left bg-[#11161c] hover:border-[#c9a45c]/55 border border-[#24303d] rounded-2xl p-6 transition cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-400 mb-3">
            <span>Customize</span>
            <Palette className="w-4 h-4 text-[#7cb8eb]" />
          </div>
          <div className="text-2xl font-bold text-white tracking-tight">20 Boards · 15 Sets</div>
        </button>
      </div>

      {/* Clean Two-Column Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <div className="bg-[#11161c] border border-[#24303d] rounded-3xl p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <Award className="w-5 h-5 text-[#c9a45c] shrink-0" />
              <h3 className="font-royal text-lg font-bold text-white">Achievements</h3>
            </div>
            <div className="divide-y divide-[#24303d]">
              {achievements.map((item) => (
                <div key={item.title} className="flex items-center justify-between gap-3 py-3.5">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">{item.title}</div>
                    <div className="text-xs text-slate-400">{item.meta}</div>
                  </div>
                  <span
                    className={`flex items-center gap-1 text-xs font-semibold shrink-0 ${
                      item.unlocked ? 'text-[#6ee7b7]' : 'text-slate-500'
                    }`}
                  >
                    {item.unlocked && <CheckCircle2 className="w-3.5 h-3.5" />}
                    <span>{item.unlocked ? 'Earned' : 'Locked'}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSwitchTab('puzzles')}
            className="w-full sm:w-auto self-start px-5 py-2.5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white font-semibold text-sm transition cursor-pointer whitespace-nowrap"
          >
            Open Puzzle Lab
          </button>
        </div>

        <div className="bg-[#11161c] border border-[#24303d] rounded-3xl p-6 flex flex-col justify-between gap-5">
          <div>
            <h3 className="font-royal text-lg font-bold text-white mb-4">Explore Club</h3>
            <div className="divide-y divide-[#24303d] text-sm">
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
