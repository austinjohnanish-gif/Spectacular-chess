import { useState } from 'react';
import {
  Binoculars,
  Lock,
  Plus,
  ShieldAlert,
  SlidersHorizontal,
  Trophy,
} from 'lucide-react';
import type { LeaderboardEntry, StaffTournament, WatchableGame } from '../types/chess';

interface StaffViewProps {
  unlocked: boolean;
  tournaments: StaffTournament[];
  leaderboard: LeaderboardEntry[];
  bannedPlayers: string[];
  activeGames: WatchableGame[];
  onUnlock: (password: string) => boolean;
  onLock: () => void;
  onCreateTournament: (name: string, format: string) => void;
  onInvitePlayer: (tId: string, playerName: string) => void;
  onDeleteTournament: (tId: string) => void;
  onSetElo: (playerName: string, elo: number) => void;
  onToggleBan: (playerName: string) => void;
  onWatchGame: (gameId: string) => void;
}

export function StaffView({
  unlocked,
  tournaments,
  leaderboard,
  bannedPlayers,
  activeGames,
  onUnlock,
  onLock,
  onCreateTournament,
  onInvitePlayer,
  onDeleteTournament,
  onSetElo,
  onToggleBan,
  onWatchGame,
}: StaffViewProps) {
  const [passwordInput, setPasswordInput] = useState('');
  const [tournName, setTournName] = useState('');
  const [tournFormat, setTournFormat] = useState('Single Elimination');
  const [inviteTournId, setInviteTournId] = useState('');
  const [invitePlayerName, setInvitePlayerName] = useState('');
  const [eloPlayerName, setEloPlayerName] = useState('');
  const [eloValue, setEloValue] = useState('');
  const [banPlayerName, setBanPlayerName] = useState('');

  if (!unlocked) {
    return (
      <div className="max-w-xl mx-auto bg-[#11161c] border border-[#24303d] rounded-3xl p-8 text-center space-y-4 animate-panel">
        <div className="w-14 h-14 rounded-2xl bg-[#182029] border border-[#c9a45c]/50 flex items-center justify-center text-[#e6cd8d] mx-auto">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <h2 className="font-royal text-2xl font-bold text-white">Staff Area</h2>
        <p className="text-sm text-slate-400">
          Manage Elo, bans, tournaments, and live games.
        </p>
        <div className="max-w-xs mx-auto flex gap-2 pt-1">
          <input
            type="password"
            maxLength={32}
            value={passwordInput}
            onChange={(e) => setPasswordInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && onUnlock(passwordInput)) {
                setPasswordInput('');
              }
            }}
            placeholder="Enter staff password"
            className="flex-1 bg-[#090c0f] border border-[#24303d] rounded-xl px-3 py-2.5 font-mono text-sm text-white focus:outline-none focus:border-[#c9a45c]"
          />
          <button
            type="button"
            onClick={() => {
              if (onUnlock(passwordInput)) setPasswordInput('');
            }}
            className="px-4 py-2.5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white font-semibold text-sm transition cursor-pointer"
          >
            Enter
          </button>
        </div>
      </div>
    );
  }

  const effectiveInviteId = inviteTournId || tournaments[0]?.id || '';
  const sortedLb = [...leaderboard].sort((a, b) => (Number(b.elo) || 1200) - (Number(a.elo) || 1200));

  return (
    <div className="space-y-6 animate-panel">
      <div className="bg-[#11161c] border border-[#24303d] rounded-3xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#6ee7b7]">Staff Access Active</p>
          <h2 className="font-royal text-2xl font-bold text-white mt-0.5">
            Spectacular Chess Staff Panel
          </h2>
        </div>
        <button
          type="button"
          onClick={onLock}
          className="px-3.5 py-2 rounded-xl bg-[#182029] hover:bg-rose-950 text-xs font-semibold text-rose-200 transition flex items-center gap-1.5 cursor-pointer"
        >
          <Lock className="w-3.5 h-3.5" />
          <span>Lock Staff Area</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tournaments */}
        <div className="bg-[#11161c] border border-[#24303d] rounded-3xl p-5 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#c9a45c]" />
            <span>Staff Tournaments</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              maxLength={50}
              value={tournName}
              onChange={(e) => setTournName(e.target.value)}
              placeholder="Tournament name"
              className="bg-[#090c0f] border border-[#24303d] rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#c9a45c]"
            />
            <select
              value={tournFormat}
              onChange={(e) => setTournFormat(e.target.value)}
              className="bg-[#090c0f] border border-[#24303d] rounded-xl px-3 py-2 text-sm text-white"
            >
              <option value="Single Elimination">Single Elimination</option>
              <option value="Swiss Club">Swiss Club</option>
              <option value="Round Robin">Round Robin</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              onCreateTournament(tournName, tournFormat);
              setTournName('');
            }}
            className="w-full py-2.5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white font-semibold text-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Tournament</span>
          </button>

          <div className="pt-3 border-t border-[#24303d] space-y-2">
            <div className="text-xs font-semibold text-slate-400">Invite Player</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={effectiveInviteId}
                onChange={(e) => setInviteTournId(e.target.value)}
                className="bg-[#090c0f] border border-[#24303d] rounded-xl px-2.5 py-2 text-xs text-white"
              >
                {tournaments.length === 0 ? (
                  <option value="">No tournaments</option>
                ) : (
                  tournaments.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))
                )}
              </select>
              <input
                type="text"
                maxLength={30}
                value={invitePlayerName}
                onChange={(e) => setInvitePlayerName(e.target.value)}
                placeholder="Player name"
                className="bg-[#090c0f] border border-[#24303d] rounded-xl px-2.5 py-2 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => {
                  onInvitePlayer(effectiveInviteId, invitePlayerName);
                  setInvitePlayerName('');
                }}
                className="py-2 px-3 rounded-xl bg-[#275782] hover:bg-[#316ca0] text-white font-semibold text-xs cursor-pointer"
              >
                Invite
              </button>
            </div>
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {tournaments.length === 0 ? (
              <p className="text-xs text-slate-500">No tournaments created yet.</p>
            ) : (
              tournaments.map((t) => (
                <div
                  key={t.id}
                  className="p-3 rounded-2xl bg-[#090c0f] border border-[#24303d] space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-white">
                      {t.name} <span className="text-[#c9a45c] font-mono">({t.format})</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteTournament(t.id)}
                      className="text-rose-400 hover:text-rose-300 font-semibold cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Invited: {t.invited.length > 0 ? t.invited.join(', ') : 'None yet'}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Leaderboard & Bans */}
        <div className="bg-[#11161c] border border-[#24303d] rounded-3xl p-5 space-y-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#7cb8eb]" />
            <span>Leaderboard Elo &amp; Bans</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              maxLength={30}
              value={eloPlayerName}
              onChange={(e) => setEloPlayerName(e.target.value)}
              placeholder="Player name"
              className="bg-[#090c0f] border border-[#24303d] rounded-xl px-3 py-2 text-xs text-white"
            />
            <input
              type="number"
              min={100}
              max={3200}
              value={eloValue}
              onChange={(e) => setEloValue(e.target.value)}
              placeholder="Elo (e.g. 1450)"
              className="bg-[#090c0f] border border-[#24303d] rounded-xl px-3 py-2 font-mono text-xs text-white"
            />
            <button
              type="button"
              onClick={() => {
                const parsed = parseInt(eloValue, 10);
                onSetElo(eloPlayerName, parsed);
                setEloPlayerName('');
                setEloValue('');
              }}
              className="py-2 px-3 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white font-semibold text-xs cursor-pointer"
            >
              Set Elo
            </button>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              maxLength={30}
              value={banPlayerName}
              onChange={(e) => setBanPlayerName(e.target.value)}
              placeholder="Name to ban or unban"
              className="flex-1 bg-[#090c0f] border border-[#24303d] rounded-xl px-3 py-2 text-xs text-white"
            />
            <button
              type="button"
              onClick={() => {
                onToggleBan(banPlayerName);
                setBanPlayerName('');
              }}
              className="px-4 py-2 rounded-xl bg-[#182029] hover:bg-rose-950 border border-[#24303d] text-rose-200 font-semibold text-xs cursor-pointer"
            >
              Ban / Unban
            </button>
          </div>

          <div className="text-xs text-slate-400">
            {bannedPlayers.length > 0 ? (
              <>
                Banned players:{' '}
                <span className="text-rose-300 font-semibold">{bannedPlayers.join(', ')}</span>
              </>
            ) : (
              'No banned players.'
            )}
          </div>

          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {sortedLb.map((p) => (
              <div
                key={p.name}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#090c0f] border border-[#24303d] text-xs"
              >
                <span className="font-semibold text-white">{p.name}</span>
                <span className="font-mono tabular-nums font-bold text-[#e6cd8d]">
                  {Number(p.elo) || 1200} Elo
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Inspect Active Games */}
      <div className="bg-[#11161c] border border-[#24303d] rounded-3xl p-5 space-y-3">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Binoculars className="w-4 h-4 text-[#7cb8eb]" />
          <span>Active Games</span>
        </h3>

        {activeGames.length === 0 ? (
          <div className="text-xs text-slate-400 bg-[#090c0f] border border-[#24303d] rounded-2xl p-4">
            No active games happening right now.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {activeGames.map((g) => (
              <div
                key={g.id}
                className="bg-[#090c0f] border border-[#24303d] rounded-2xl p-3.5 space-y-2"
              >
                <div className="text-xs font-bold text-white truncate">{g.title}</div>
                <div className="text-[11px] font-mono text-[#6ee7b7]">{g.status}</div>
                <button
                  type="button"
                  onClick={() => onWatchGame(g.id)}
                  className="w-full py-1.5 px-3 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white font-semibold text-xs cursor-pointer"
                >
                  Watch Game
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
