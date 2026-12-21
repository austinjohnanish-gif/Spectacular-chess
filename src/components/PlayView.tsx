import { useState, type FormEvent } from 'react';
import {
  Bot,
  CalendarClock,
  Check,
  Copy,
  DoorOpen,
  Gamepad2,
  Play,
  Plus,
  Radio,
  Search,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react';
import { BOT_META } from '../data/themes';
import type {
  BotLevel,
  ClubTournament,
  PendingInvite,
  RoomMember,
  TournamentFormat,
} from '../types/chess';

interface PlayViewProps {
  onlineCount: number;
  searchingRandom: boolean;
  searchStatus: { message: string; colorClass: string } | null;
  pendingInvite: PendingInvite | null;
  currentRoomCode: string;
  roomMembers: Record<string, RoomMember>;
  roomHostUid: string;
  myUid: string | null;
  firebaseReady: boolean;
  selectedBot: BotLevel;
  myUsername: string;
  clubTournaments: ClubTournament[];
  onSelectBot: (level: BotLevel) => void;
  onFindRandom: () => void;
  onCancelRandom: () => void;
  onRespondInvite: (accepted: boolean) => void;
  onCreatePartyRoom: (rawCode: string) => void;
  onJoinPartyRoom: (rawCode: string) => void;
  onLeavePartyRoom: () => void;
  onStartPartyMatch: () => void;
  onStartBotMatch: (side: 'w' | 'b' | 'random', timeSec: number) => void;
  onStartLocalMatch: () => void;
  onCreateClubTournament: (input: {
    name: string;
    format: TournamentFormat;
    startTime: string;
    timeControlSec: number;
  }) => void;
  onJoinTournamentByCode: (code: string) => void;
  onInviteToClubTournament: (tId: string, playerName: string) => void;
  onRemoveFromClubTournament: (tId: string, playerName: string) => void;
  onStartClubTournament: (tId: string) => void;
  onRecordTournamentResult: (tId: string, matchId: string, result: 'white' | 'black' | 'draw') => void;
  onPlayTournamentMatch: (tId: string, matchId: string) => void;
  onDeleteClubTournament: (tId: string) => void;
  onToast: (message: string, type?: 'info' | 'success' | 'error') => void;
}

const BOT_LEVELS: BotLevel[] = ['easy', 'medium', 'hard', 'expert'];

function formatTimeControl(sec: number): string {
  if (sec === 0) return 'Unlimited';
  return `${Math.round(sec / 60)} min`;
}

function formatDateTime(iso: string): string {
  if (!iso) return 'Time TBD';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function computeStandings(t: ClubTournament): { name: string; pts: number; played: number }[] {
  const map = new Map<string, { pts: number; played: number }>();
  t.players.forEach((p) => map.set(p, { pts: 0, played: 0 }));
  t.matches.forEach((m) => {
    if (!m.winner || m.black === 'BYE') return;
    if (!map.has(m.white)) map.set(m.white, { pts: 0, played: 0 });
    if (!map.has(m.black)) map.set(m.black, { pts: 0, played: 0 });
    const w = map.get(m.white)!;
    const b = map.get(m.black)!;
    w.played += 1;
    b.played += 1;
    if (m.winner === 'draw') {
      w.pts += 0.5;
      b.pts += 0.5;
    } else if (m.winner === m.white) {
      w.pts += 1;
    } else if (m.winner === m.black) {
      b.pts += 1;
    }
  });
  return Array.from(map.entries())
    .map(([name, stats]) => ({ name, ...stats }))
    .sort((a, b) => b.pts - a.pts || a.played - b.played);
}

export function PlayView({
  onlineCount,
  searchingRandom,
  searchStatus,
  pendingInvite,
  currentRoomCode,
  roomMembers,
  roomHostUid,
  myUid,
  firebaseReady,
  selectedBot,
  myUsername,
  clubTournaments,
  onSelectBot,
  onFindRandom,
  onCancelRandom,
  onRespondInvite,
  onCreatePartyRoom,
  onJoinPartyRoom,
  onLeavePartyRoom,
  onStartPartyMatch,
  onStartBotMatch,
  onStartLocalMatch,
  onCreateClubTournament,
  onJoinTournamentByCode,
  onInviteToClubTournament,
  onRemoveFromClubTournament,
  onStartClubTournament,
  onRecordTournamentResult,
  onPlayTournamentMatch,
  onDeleteClubTournament,
  onToast,
}: PlayViewProps) {
  const [partyInput, setPartyInput] = useState('');
  const [botSide, setBotSide] = useState<'w' | 'b' | 'random'>('w');
  const [botClock, setBotClock] = useState<number>(300);

  // Create Tournament state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [tName, setTName] = useState('');
  const [tFormat, setTFormat] = useState<TournamentFormat>('Round Robin');
  const [tStartTime, setTStartTime] = useState('');
  const [tClock, setTClock] = useState<number>(300);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [inviteInputs, setInviteInputs] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const memberEntries = Object.entries(roomMembers);
  const canStartParty =
    Boolean(currentRoomCode) && memberEntries.length === 2 && firebaseReady && roomHostUid === myUid;

  const handleCreateSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!tName.trim()) {
      onToast('Enter a tournament name.', 'error');
      return;
    }
    onCreateClubTournament({
      name: tName.trim(),
      format: tFormat,
      startTime: tStartTime,
      timeControlSec: tClock,
    });
    setTName('');
    setTStartTime('');
    setShowCreateForm(false);
  };

  const handleCopyInvite = (t: ClubTournament) => {
    const shareText = `Join my chess tournament "${t.name}" on Spectacular Chess! Code: ${t.code} · Format: ${t.format} · Time: ${formatTimeControl(t.timeControlSec)} · Starts: ${formatDateTime(t.startTime)}`;
    navigator.clipboard?.writeText(shareText).catch(() => undefined);
    setCopiedId(t.id);
    onToast(`Invite copied for ${t.code}.`, 'success');
    window.setTimeout(() => setCopiedId((cur) => (cur === t.id ? null : cur)), 2200);
  };

  return (
    <div className="space-y-6 animate-panel">
      {/* Header */}
      <div className="bg-[#11161c] border border-[#24303d] rounded-3xl p-6 sm:p-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-[#c9a45c] mb-1">
            <Gamepad2 className="w-4 h-4" />
            <span>Arena</span>
          </div>
          <h2 className="font-royal text-2xl sm:text-3xl font-bold text-white">Play Chess</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="px-4 py-2.5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-sm font-semibold text-white transition flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Trophy className="w-4 h-4 text-[#e6cd8d]" />
            <span>Create Tournament</span>
          </button>
          <button
            type="button"
            onClick={onStartLocalMatch}
            className="px-4 py-2.5 rounded-xl bg-[#182029] hover:bg-[#24303d] border border-[#24303d] text-sm font-semibold text-white transition flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Users className="w-4 h-4 text-[#7cb8eb]" />
            <span>Local 2-Player</span>
          </button>
        </div>
      </div>

      {/* Create & Organize Tournaments Panel */}
      <section className="bg-[#11161c] border border-[#c9a45c]/35 rounded-3xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Trophy className="w-5 h-5 text-[#c9a45c] shrink-0" />
            <div>
              <h3 className="font-royal text-xl font-bold text-white">Tournaments</h3>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              maxLength={10}
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
              placeholder="Invite code"
              className="w-32 bg-[#090c0f] border border-[#24303d] rounded-xl px-3 py-2 font-mono text-xs uppercase text-white focus:outline-none focus:border-[#c9a45c]"
            />
            <button
              type="button"
              onClick={() => {
                onJoinTournamentByCode(joinCodeInput);
                setJoinCodeInput('');
              }}
              className="px-3.5 py-2 rounded-xl bg-[#275782] hover:bg-[#316ca0] text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap"
            >
              Join by Code
            </button>
            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="px-3.5 py-2 rounded-xl bg-[#182029] hover:bg-[#24303d] border border-[#24303d] text-[#e6cd8d] text-xs font-semibold transition flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showCreateForm ? 'Hide Form' : 'New'}</span>
            </button>
          </div>
        </div>

        {showCreateForm && (
          <form
            onSubmit={handleCreateSubmit}
            className="bg-[#090c0f] border border-[#24303d] rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end animate-panel"
          >
            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Tournament Name
              </label>
              <input
                type="text"
                maxLength={48}
                required
                value={tName}
                onChange={(e) => setTName(e.target.value)}
                placeholder="e.g. Friday Rapid Open"
                className="w-full bg-[#11161c] border border-[#24303d] rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#c9a45c]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Format</label>
              <select
                value={tFormat}
                onChange={(e) => setTFormat(e.target.value as TournamentFormat)}
                className="w-full bg-[#11161c] border border-[#24303d] rounded-xl px-3 py-2.5 text-sm text-white"
              >
                <option value="Round Robin">Round Robin</option>
                <option value="Knockout">Knockout</option>
                <option value="Swiss Club">Swiss Club</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Start Date &amp; Time
              </label>
              <input
                type="datetime-local"
                value={tStartTime}
                onChange={(e) => setTStartTime(e.target.value)}
                className="w-full bg-[#11161c] border border-[#24303d] rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#c9a45c]"
              />
            </div>

            <div className="flex gap-2">
              <select
                value={tClock}
                onChange={(e) => setTClock(Number(e.target.value))}
                aria-label="Tournament time control"
                className="w-24 bg-[#11161c] border border-[#24303d] rounded-xl px-2 py-2.5 text-xs text-white"
              >
                <option value={180}>3 min</option>
                <option value={300}>5 min</option>
                <option value={600}>10 min</option>
                <option value={0}>No limit</option>
              </select>
              <button
                type="submit"
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white font-semibold text-sm transition cursor-pointer whitespace-nowrap"
              >
                Create
              </button>
            </div>
          </form>
        )}

        {clubTournaments.length === 0 ? (
          <div className="bg-[#090c0f] border border-[#24303d] rounded-2xl p-6 text-center text-sm text-slate-400">
            No tournaments yet.
          </div>
        ) : (
          <div className="space-y-4">
            {clubTournaments.map((t) => {
              const standings = computeStandings(t);
              const inviteVal = inviteInputs[t.id] || '';
              return (
                <article
                  key={t.id}
                  className="bg-[#090c0f] border border-[#24303d] rounded-2xl p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span className="font-mono font-semibold text-[#e6cd8d]">{t.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{t.format}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatTimeControl(t.timeControlSec)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-[#7cb8eb]">
                          <CalendarClock className="w-3.5 h-3.5" />
                          {formatDateTime(t.startTime)}
                        </span>
                      </div>
                      <h4 className="font-royal text-lg font-bold text-white truncate">{t.name}</h4>
                      <div className="text-xs text-slate-400">
                        Host: {t.host} · {t.players.length} players joined · Status:{' '}
                        <span className="text-[#6ee7b7] font-semibold capitalize">{t.status}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyInvite(t)}
                        className="px-3 py-1.5 rounded-xl bg-[#182029] hover:bg-[#24303d] border border-[#24303d] text-xs font-semibold text-[#e6cd8d] flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedId === t.id ? (
                          <Check className="w-3.5 h-3.5 text-[#6ee7b7]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedId === t.id ? 'Copied' : 'Copy Invite'}</span>
                      </button>
                      {t.matches.length === 0 && (
                        <button
                          type="button"
                          onClick={() => onStartClubTournament(t.id)}
                          className="px-3 py-1.5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-xs font-semibold text-white cursor-pointer"
                        >
                          Generate Pairings
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteClubTournament(t.id)}
                        aria-label={`Delete tournament ${t.name}`}
                        className="p-2 rounded-xl bg-[#182029] hover:bg-rose-950 text-slate-400 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Invite Players Row */}
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      maxLength={32}
                      value={inviteVal}
                      onChange={(e) =>
                        setInviteInputs((prev) => ({ ...prev, [t.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          onInviteToClubTournament(t.id, inviteVal);
                          setInviteInputs((prev) => ({ ...prev, [t.id]: '' }));
                        }
                      }}
                      placeholder="Invite / add player name"
                      className="flex-1 bg-[#11161c] border border-[#24303d] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#c9a45c]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        onInviteToClubTournament(t.id, inviteVal);
                        setInviteInputs((prev) => ({ ...prev, [t.id]: '' }));
                      }}
                      className="px-3.5 py-2 rounded-xl bg-[#275782] hover:bg-[#316ca0] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Add Player</span>
                    </button>
                  </div>

                  {/* Roster & Standings */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-slate-400">Standings &amp; Roster</div>
                      <div className="divide-y divide-[#24303d] bg-[#11161c] border border-[#24303d] rounded-xl px-3">
                        {standings.map((row, i) => (
                          <div
                            key={row.name}
                            className="py-2 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-mono text-slate-500 w-5">{i + 1}.</span>
                              <span className="font-semibold text-white truncate">
                                {row.name}
                                {row.name === myUsername && (
                                  <span className="ml-1.5 text-[#c9a45c] font-normal">(You)</span>
                                )}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              <span className="font-mono tabular-nums text-[#e6cd8d] font-bold">
                                {row.pts} pts
                              </span>
                              {t.matches.length === 0 && (
                                <button
                                  type="button"
                                  onClick={() => onRemoveFromClubTournament(t.id, row.name)}
                                  className="text-slate-500 hover:text-rose-300 cursor-pointer"
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Schedule / Matches */}
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-slate-400">
                        {t.matches.length > 0 ? 'Match Schedule' : 'Pairings'}
                      </div>
                      {t.matches.length === 0 ? (
                        <div className="bg-[#11161c] border border-[#24303d] rounded-xl p-4 text-xs text-slate-500">
                          Add at least 2 players, then click Generate Pairings to build the schedule.
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                          {t.matches.map((m) => (
                            <div
                              key={m.id}
                              className="bg-[#11161c] border border-[#24303d] rounded-xl p-3 space-y-2 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-white truncate">
                                  R{m.round}: {m.white} vs {m.black}
                                </span>
                                {m.winner ? (
                                  <span className="font-mono text-[#6ee7b7] font-semibold shrink-0">
                                    {m.winner === 'draw' ? 'Draw' : `${m.winner} Won`}
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => onPlayTournamentMatch(t.id, m.id)}
                                    className="px-2.5 py-1 rounded-lg bg-[#1c6b4a] hover:bg-[#24835b] text-white font-semibold cursor-pointer shrink-0"
                                  >
                                    Play
                                  </button>
                                )}
                              </div>
                              {!m.winner && m.black !== 'BYE' && (
                                <div className="flex flex-wrap gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => onRecordTournamentResult(t.id, m.id, 'white')}
                                    className="px-2 py-1 rounded bg-[#182029] hover:bg-[#24303d] text-slate-200 cursor-pointer"
                                  >
                                    {m.white} Wins
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onRecordTournamentResult(t.id, m.id, 'draw')}
                                    className="px-2 py-1 rounded bg-[#182029] hover:bg-[#24303d] text-slate-200 cursor-pointer"
                                  >
                                    Draw
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onRecordTournamentResult(t.id, m.id, 'black')}
                                    className="px-2 py-1 rounded bg-[#182029] hover:bg-[#24303d] text-slate-200 cursor-pointer"
                                  >
                                    {m.black} Wins
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Online Matchmaking & Party Room */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Online Matchmaking */}
        <div className="bg-[#11161c] border border-[#24303d] rounded-3xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <Radio className="w-5 h-5 text-[#6ee7b7] shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-lg font-bold text-white truncate">Online Match</h3>
                </div>
              </div>
              <span className="font-mono tabular-nums text-xs font-semibold text-[#6ee7b7] shrink-0">
                {onlineCount} Online
              </span>
            </div>

            {pendingInvite && (
              <div className="p-4 rounded-2xl bg-[#182029] border border-[#c9a45c] space-y-3">
                <div className="text-sm font-semibold text-white">
                  {pendingInvite.fromAvatar} {pendingInvite.fromName} wants to play a match!
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onRespondInvite(true)}
                    className="flex-1 py-2 px-3 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white font-semibold text-xs transition cursor-pointer"
                  >
                    Accept Match
                  </button>
                  <button
                    type="button"
                    onClick={() => onRespondInvite(false)}
                    className="flex-1 py-2 px-3 rounded-xl bg-[#24303d] hover:bg-rose-950 text-white font-semibold text-xs transition cursor-pointer"
                  >
                    Decline
                  </button>
                </div>
              </div>
            )}

            {searchStatus && (
              <div
                className={`p-3 rounded-xl bg-[#090c0f] border border-[#24303d] text-xs font-semibold ${searchStatus.colorClass}`}
              >
                {searchStatus.message}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {!searchingRandom ? (
              <button
                type="button"
                onClick={onFindRandom}
                className="flex-1 py-3 px-5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white font-semibold text-sm transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>Find Random Opponent</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onCancelRandom}
                className="flex-1 py-3 px-5 rounded-xl bg-[#182029] hover:bg-[#24303d] border border-[#24303d] text-[#e6cd8d] font-semibold text-sm transition cursor-pointer"
              >
                Cancel Search
              </button>
            )}
          </div>
        </div>

        {/* Private Room */}
        <div className="bg-[#11161c] border border-[#24303d] rounded-3xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <DoorOpen className="w-5 h-5 text-[#7cb8eb] shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-lg font-bold text-white truncate">Private Room</h3>
                </div>
              </div>
              <span className="font-mono text-xs font-bold text-[#e6cd8d] shrink-0">
                {currentRoomCode || 'No Room'}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                maxLength={8}
                value={partyInput}
                onChange={(e) => setPartyInput(e.target.value.toUpperCase())}
                placeholder="Room code (e.g. GOLD7)"
                className="flex-1 min-w-0 bg-[#090c0f] border border-[#24303d] rounded-xl px-3.5 py-2.5 font-mono text-sm font-bold uppercase text-white focus:outline-none focus:border-[#c9a45c]"
              />
              <div className="flex gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onCreatePartyRoom(partyInput)}
                  className="px-4 py-2.5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white font-semibold text-xs sm:text-sm transition cursor-pointer whitespace-nowrap"
                >
                  Create
                </button>
                <button
                  type="button"
                  onClick={() => onJoinPartyRoom(partyInput)}
                  className="px-4 py-2.5 rounded-xl bg-[#275782] hover:bg-[#316ca0] text-white font-semibold text-xs sm:text-sm transition cursor-pointer whitespace-nowrap"
                >
                  Join
                </button>
              </div>
            </div>

            <div className="bg-[#090c0f] border border-[#24303d] rounded-2xl p-3 min-h-[84px] text-xs space-y-2">
              {!currentRoomCode ? (
                <div className="text-slate-500 py-2">
                  Create or join a room code to pair up privately.
                </div>
              ) : (
                memberEntries.map(([uid, m], idx) => (
                  <div
                    key={uid}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#11161c]"
                  >
                    <span className="font-semibold text-white">
                      {m.avatar || '♞'} {m.username || 'Player'}
                    </span>
                    <span className="font-mono text-[11px] text-[#e6cd8d]">
                      {uid === myUid ? 'YOU' : idx === 0 ? 'HOST' : 'PLAYER 2'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={!canStartParty}
              onClick={onStartPartyMatch}
              className="flex-1 py-3 px-4 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] disabled:opacity-40 text-white font-semibold text-sm transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              <span>Start Match</span>
            </button>
            {currentRoomCode && (
              <button
                type="button"
                onClick={onLeavePartyRoom}
                className="py-3 px-4 rounded-xl bg-[#182029] hover:bg-[#24303d] text-slate-300 font-semibold text-xs transition cursor-pointer"
              >
                Leave
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bot Play */}
      <div className="bg-[#11161c] border border-[#24303d] rounded-3xl p-6 space-y-5">
        <div className="flex items-center gap-3">
          <Bot className="w-5 h-5 text-[#c9a45c] shrink-0" />
          <div>
            <h3 className="text-lg font-bold text-white">Bot Play</h3>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {BOT_LEVELS.map((lvl) => {
            const meta = BOT_META[lvl];
            const active = selectedBot === lvl;
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => onSelectBot(lvl)}
                className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
                  active
                    ? 'border-[#c9a45c] bg-[#c9a45c]/12'
                    : 'border-[#24303d] bg-[#090c0f] hover:border-[#3c4d60]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-white">{meta.shortName}</span>
                  <span className={`font-mono tabular-nums text-xs font-bold ${meta.accentClass}`}>
                    +{meta.winDelta} Elo
                  </span>
                </div>
                <div className="text-xs text-slate-400 mt-1">{meta.desc}</div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div>
            <label
              htmlFor="bot-side-select"
              className="block text-xs font-semibold text-slate-400 mb-1.5"
            >
              Your Color
            </label>
            <select
              id="bot-side-select"
              value={botSide}
              onChange={(e) => setBotSide(e.target.value as 'w' | 'b' | 'random')}
              className="w-full bg-[#090c0f] border border-[#24303d] rounded-xl px-3 py-2.5 text-sm font-medium text-white focus:outline-none focus:border-[#c9a45c]"
            >
              <option value="w">White (First Move)</option>
              <option value="b">Black (Second Move)</option>
              <option value="random">Random Side</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="bot-clock-select"
              className="block text-xs font-semibold text-slate-400 mb-1.5"
            >
              Time Control
            </label>
            <select
              id="bot-clock-select"
              value={botClock}
              onChange={(e) => setBotClock(Number(e.target.value))}
              className="w-full bg-[#090c0f] border border-[#24303d] rounded-xl px-3 py-2.5 text-sm font-medium text-white focus:outline-none focus:border-[#c9a45c]"
            >
              <option value={300}>5 Min Club</option>
              <option value={180}>3 Min Blitz</option>
              <option value={600}>10 Min Rapid</option>
              <option value={0}>Unlimited</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => onStartBotMatch(botSide, botClock)}
            className="w-full py-2.5 px-5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white font-semibold text-sm transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Start Bot Match</span>
          </button>
        </div>
      </div>
    </div>
  );
}
