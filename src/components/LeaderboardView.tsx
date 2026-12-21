import { Trophy } from 'lucide-react';
import type { LeaderboardEntry, PlayerProfile } from '../types/chess';

interface LeaderboardViewProps {
  entries: LeaderboardEntry[];
  profile: PlayerProfile;
}

export function LeaderboardView({ entries, profile }: LeaderboardViewProps) {
  const sorted = [...entries].sort((a, b) => (Number(b.elo) || 1200) - (Number(a.elo) || 1200));

  return (
    <div className="bg-[#11161c] border border-[#24303d] rounded-3xl p-6 sm:p-8 space-y-6 animate-panel">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#24303d] pb-5">
        <div className="flex items-center gap-3">
          <Trophy className="w-7 h-7 text-[#c9a45c] shrink-0" />
          <h2 className="font-royal text-2xl sm:text-3xl font-bold text-white">Leaderboard</h2>
        </div>

        <div className="px-4 py-2.5 rounded-2xl bg-[#090c0f] border border-[#24303d] text-right">
          <div className="text-[11px] font-medium text-slate-400">Your Rating</div>
          <div className="font-mono tabular-nums text-lg font-bold text-[#e6cd8d]">
            {profile.isAdmin ? 'Admin' : `${profile.elo} Elo`}
          </div>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="bg-[#090c0f] border border-[#24303d] rounded-2xl p-10 text-center text-sm text-slate-400">
          No ratings yet.
        </div>
      ) : (
        <div className="space-y-2">
          {sorted.map((row, idx) => {
            const isYou = row.name.toLowerCase() === profile.username.toLowerCase();
            const rankLabel = idx === 0 ? '1st' : idx === 1 ? '2nd' : idx === 2 ? '3rd' : `#${idx + 1}`;
            return (
              <div
                key={row.name}
                className={`flex items-center justify-between gap-3 px-4 py-3.5 rounded-2xl border ${
                  isYou
                    ? 'bg-[#1c6b4a]/20 border-[#c9a45c]/60'
                    : 'bg-[#090c0f] border-[#24303d]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`font-mono tabular-nums text-sm font-bold w-9 text-center shrink-0 ${
                      idx === 0
                        ? 'text-[#e6cd8d]'
                        : idx === 1
                        ? 'text-slate-200'
                        : idx === 2
                        ? 'text-[#c9a45c]'
                        : 'text-slate-500'
                    }`}
                  >
                    {rankLabel}
                  </span>
                  <div className="truncate">
                    <div className="text-sm font-bold text-white truncate">
                      {row.name}
                      {isYou && (
                        <span className="ml-2 text-[11px] font-semibold text-[#c9a45c]">(You)</span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 truncate">
                      {row.homeroom || 'Club Member'}
                    </div>
                  </div>
                </div>
                <div className="font-mono tabular-nums text-base font-bold text-[#e6cd8d] shrink-0">
                  {Number(row.elo) || 1200}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
