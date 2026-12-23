import { BookOpen, DoorOpen, Flame, Sparkles, X } from 'lucide-react';
import type { TownHouseDef } from '../data/kingdomWorld';

interface HouseInteriorModalProps {
  house: TownHouseDef;
  townTierName: string;
  onPracticeChess: () => void;
  onClose: () => void;
}

const SITE_LOGO_SRC = '/assets/aistudio/Spectacular_Chess_Metallic_Emblem_69f9c9c3.png';

export function HouseInteriorModal({
  house,
  townTierName,
  onPracticeChess,
  onClose,
}: HouseInteriorModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`${house.name} interior`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-[780px] rounded-3xl overflow-hidden border-2 border-[#c9a45c]/70 bg-[#1a130e] shadow-2xl">
        {/* Top Timber Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3 bg-[#140e0a] border-b border-[#3a2a1e]">
          <div className="flex items-center gap-2.5 min-w-0">
            <DoorOpen className="w-4 h-4 text-[#e6cd8d] shrink-0" />
            <div className="min-w-0">
              <div className="font-royal text-base font-bold text-[#fef3c7] leading-tight truncate">
                {house.name}
              </div>
              <div className="text-[11px] font-mono text-[#c9a45c] truncate">
                Oakhaven · {townTierName} · Home of {house.owner}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-[#271d16] hover:bg-[#3a2a1f] text-amber-100 cursor-pointer"
            aria-label="Leave house"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Illustrated Cozy Cottage Interior Room */}
        <div className="relative w-full min-h-[290px] sm:min-h-[320px] overflow-hidden bg-gradient-to-b from-[#3d2c1e] via-[#4f3926] to-[#2e2015] border-b border-[#3a2a1e]">
          {/* Ceiling Oak Beams */}
          <div className="absolute top-0 inset-x-0 h-6 bg-[#241810] border-b-2 border-[#160f0a] flex items-center justify-around">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="w-6 h-full bg-[#322217]" />
            ))}
          </div>

          {/* Wall Wainscoting & Floor Planks */}
          <div className="absolute bottom-0 inset-x-0 h-24 bg-[#2a1c12] border-t-4 border-[#5a402b]">
            <div className="grid grid-cols-8 h-full opacity-35">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                <div key={i} className="border-r border-[#120b07]" />
              ))}
            </div>
          </div>

          {/* Room Interior Furnishings */}
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end px-5 sm:px-7 pt-10 pb-6 min-h-[290px] sm:min-h-[320px]">
            {/* Left Wall: Framed Sunlit Window + Bookshelf */}
            <div className="flex flex-col items-center gap-3">
              <div className="w-28 h-28 rounded-xl border-[6px] border-[#332216] bg-gradient-to-b from-[#60a5fa] via-[#bae6fd] to-[#4ade80] shadow-inner relative overflow-hidden">
                {/* Tiny trees visible outside window */}
                <div className="absolute bottom-0 left-3 w-7 h-10 rounded-t-full bg-[#166534]" />
                <div className="absolute bottom-0 right-2 w-8 h-12 rounded-t-full bg-[#14532d]" />
                {/* Window mullions */}
                <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-1.5 bg-[#332216]" />
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1.5 bg-[#332216]" />
                {/* Curtain accent */}
                <div className="absolute top-0 left-0 w-4 h-full bg-[#9b4232]/75" />
                <div className="absolute top-0 right-0 w-4 h-full bg-[#9b4232]/75" />
              </div>

              {/* Mini Bookshelf */}
              <div className="w-32 rounded-lg bg-[#2b1c12] border-2 border-[#473222] p-1.5 space-y-1.5 shadow-lg">
                <div className="flex items-end gap-1 h-5 px-1 bg-[#1b120c] rounded-sm">
                  <span className="w-2.5 h-4 bg-[#991b1b] rounded-t-sm" />
                  <span className="w-3 h-4.5 bg-[#1e40af] rounded-t-sm" />
                  <span className="w-2.5 h-3.5 bg-[#166534] rounded-t-sm" />
                  <span className="w-3 h-4 bg-[#b45309] rounded-t-sm" />
                  <span className="w-2.5 h-4.5 bg-[#6b21a8] rounded-t-sm" />
                </div>
                <div className="flex items-end gap-1 h-5 px-1 bg-[#1b120c] rounded-sm">
                  <span className="w-3 h-4 bg-[#0f766e] rounded-t-sm" />
                  <span className="w-2.5 h-3.5 bg-[#a16207] rounded-t-sm" />
                  <span className="w-3 h-4.5 bg-[#3730a3] rounded-t-sm" />
                  <span className="w-2.5 h-4 bg-[#be123c] rounded-t-sm" />
                </div>
              </div>
            </div>

            {/* Center Wall: FRAMED SPECTACULAR CHESS LOGO POSTER! */}
            <div className="flex flex-col items-center justify-between gap-3">
              <div className="rounded-xl p-2 bg-gradient-to-br from-[#e6cd8d] via-[#b89248] to-[#785921] shadow-2xl border border-[#fde68a]/60">
                <div className="rounded-lg bg-[#0d141c] px-4 py-3 flex flex-col items-center text-center w-[166px] border border-[#24303d]">
                  <img
                    src={SITE_LOGO_SRC}
                    alt="Spectacular Chess official emblem poster"
                    className="w-16 h-16 object-contain drop-shadow-lg"
                  />
                  <div className="font-royal text-[11px] font-bold tracking-wider text-[#e6cd8d] uppercase mt-1.5 leading-tight">
                    Spectacular Chess
                  </div>
                  <div className="text-[9px] font-mono text-[#6ee7b7] tracking-widest uppercase mt-0.5">
                    Royal Club Poster
                  </div>
                </div>
              </div>

              {/* Wooden Table with Lantern & Side Chessboard */}
              <div className="w-full max-w-[205px] rounded-xl bg-[#5c3e24] border-2 border-[#382515] px-3 py-2 shadow-xl flex items-center justify-between gap-2">
                {/* Warm Glowing Lantern */}
                <div className="flex items-center gap-1.5">
                  <div className="w-6 h-7 rounded-md bg-amber-300/90 border-2 border-[#2a1c12] flex items-center justify-center shadow-[0_0_16px_rgba(251,191,36,0.75)]">
                    <Flame className="w-3.5 h-3.5 text-orange-700" />
                  </div>
                  <span className="text-[10px] font-mono text-amber-100/85">Lantern</span>
                </div>
                {/* Tabletop Mini Chessboard */}
                <div className="grid grid-cols-4 w-12 h-12 rounded-sm overflow-hidden border border-[#2a1c12] shrink-0">
                  {Array.from({ length: 16 }, (_, idx) => {
                    const row = Math.floor(idx / 4);
                    const col = idx % 4;
                    const light = (row + col) % 2 === 0;
                    return (
                      <div
                        key={idx}
                        className={light ? 'bg-[#efe5cf]' : 'bg-[#1f573f]'}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Wall: Cozy Stone Hearth Fireplace */}
            <div className="flex flex-col items-center gap-2">
              <div className="w-32 rounded-t-xl bg-[#525860] border-x-4 border-t-4 border-[#373d45] pt-3 px-2.5 pb-0 shadow-xl">
                <div className="h-2.5 rounded-sm bg-[#3a2515] -mx-4 mb-2 border border-[#1f130a]" />
                <div className="h-20 rounded-t-2xl bg-[#16100d] border border-[#29201c] flex flex-col items-center justify-end pb-1.5 relative overflow-hidden">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-t from-orange-600 via-amber-400 to-yellow-200 opacity-90 blur-[2px] -mb-3" />
                  <div className="w-14 h-2.5 rounded-full bg-[#4a2e1a] relative z-10" />
                </div>
              </div>
              <div className="w-36 h-3 rounded-sm bg-[#464c54] border border-[#2d3238]" />
              <span className="text-[10px] font-mono text-amber-200/80">Warm Hearth</span>
            </div>
          </div>
        </div>

        {/* Owner Greeting + Real Chess Lesson Tip */}
        <div className="p-5 bg-[#120d0a] space-y-3.5">
          <div className="rounded-2xl bg-[#1e1611] border border-[#3a2b20] px-4 py-3">
            <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#e6cd8d] mb-0.5">
              {house.owner} · {house.role}
            </div>
            <p className="text-sm text-amber-50/95 leading-relaxed">
              “{house.greeting}”
            </p>
          </div>

          <div className="rounded-2xl bg-[#10221c] border border-[#34d399]/40 px-4 py-3 flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#1c6b4a]/50 border border-[#6ee7b7]/50 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-[#fde68a]" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#6ee7b7]">
                Real Chess Tip · {house.chessTipTitle}
              </div>
              <p className="text-xs sm:text-sm text-emerald-50/90 leading-relaxed mt-0.5">
                {house.chessTip}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onPracticeChess}
              className="px-4 py-2 rounded-xl bg-[#275782] hover:bg-[#2f6899] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-[#fde68a]" />
              <span>Practice Chess Lesson</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <DoorOpen className="w-4 h-4" />
              <span>Step Outside</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
