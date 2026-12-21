import { useEffect, useRef, useState } from 'react';
import { Play, UserCog } from 'lucide-react';

interface IntroSplashProps {
  onEnter: () => void;
  onCustomize: () => void;
}

const GTA_PAL: [string, string][] = [
  ['#090c0f', '#1c6b4a'],
  ['#11161c', '#a8843f'],
  ['#0e1f2e', '#275782'],
  ['#13261e', '#090c0f'],
  ['#182029', '#c9a45c'],
  ['#1c5a41', '#142638'],
];

const GTA_SCENES: (() => string)[] = [
  () => '<span class="gta-glyph">♚</span><b class="gta-cap">THE KING</b>',
  () => '<span class="gta-glyph">♛</span><b class="gta-cap">THE QUEEN</b>',
  () =>
    '<div class="gta-board"></div><span class="gta-glyph" style="position:absolute;top:2%;font-size:50cqmin">♞</span><b class="gta-cap">THE BOARD</b>',
  () => '<div class="gta-logo"><span>Check</span><span>Mate</span></div>',
  () => '<span class="gta-glyph">♜</span><b class="gta-cap">THE ROOK</b>',
  () => '<div class="gta-burst"><span>FORK!</span></div>',
  () => '<span class="gta-glyph">♝</span><b class="gta-cap">THE BISHOP</b>',
  () => '<div class="gta-big">05:00</div><b class="gta-cap">BLITZ CLOCK</b>',
  () => '<span class="gta-glyph">♞</span><b class="gta-cap">THE KNIGHT</b>',
  () => '<div class="gta-big">50</div><b class="gta-cap">CLASSIC MATES</b>',
  () => '<span class="gta-glyph">♟\uFE0E</span><b class="gta-cap">THE PAWN</b>',
  () => '<div class="gta-logo"><span>Grand</span><span>Club</span></div>',
  () => '<div class="gta-big" style="font-size:20cqmin">1. e4</div><b class="gta-cap">YOUR MOVE</b>',
  () => '<span class="gta-glyph">♔♚</span><b class="gta-cap">FACE OFF</b>',
];

export function IntroSplash({ onEnter, onCustomize }: IntroSplashProps) {
  const bgRef = useRef<HTMLDivElement | null>(null);
  const [cinematic, setCinematic] = useState(false);
  const finishTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const bg = bgRef.current;
    if (!bg) return;
    const timers: number[] = [];
    let cursor = 0;
    const fast = cinematic;

    const swapTile = (tile: HTMLElement) => {
      const i = cursor++ % GTA_SCENES.length;
      const pal = GTA_PAL[(i + Math.floor(cursor / GTA_SCENES.length)) % GTA_PAL.length];
      const s = document.createElement('div');
      s.className = 'gta-scene';
      s.dataset.d = String(Math.floor(Math.random() * 4));
      s.style.setProperty('--a', pal[0]);
      s.style.setProperty('--b', pal[1]);
      s.innerHTML = GTA_SCENES[i]();
      tile.appendChild(s);
      timers.push(
        window.setTimeout(() => {
          Array.from(tile.querySelectorAll('.gta-scene'))
            .slice(0, -1)
            .forEach((x) => x.remove());
        }, 700),
      );
    };

    Array.from(bg.children).forEach((child, i) => {
      const tile = child as HTMLElement;
      timers.push(
        window.setTimeout(() => {
          swapTile(tile);
          timers.push(window.setInterval(() => swapTile(tile), fast ? 520 : 3200));
        }, i * (fast ? 50 : 350)),
      );
    });

    return () => {
      timers.forEach((id) => {
        window.clearTimeout(id);
        window.clearInterval(id);
      });
    };
  }, [cinematic]);

  useEffect(() => {
    return () => {
      if (finishTimerRef.current) window.clearTimeout(finishTimerRef.current);
    };
  }, []);

  const handleEnterClick = () => {
    const reduce =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      onEnter();
      return;
    }
    setCinematic(true);
    finishTimerRef.current = window.setTimeout(() => {
      onEnter();
    }, 19500);
  };

  const handleSkipCinematic = () => {
    if (!cinematic) return;
    if (finishTimerRef.current) window.clearTimeout(finishTimerRef.current);
    onEnter();
  };

  return (
    <div
      onClick={cinematic ? handleSkipCinematic : undefined}
      className={`fixed inset-0 z-50 bg-[#090c0f] flex items-center justify-center p-4 sm:p-6 overflow-y-auto ${
        cinematic ? 'gta-playing cursor-pointer' : ''
      }`}
    >
      <div ref={bgRef} className="gta-bg" aria-hidden="true">
        {Array.from({ length: 9 }).map((_, idx) => (
          <div key={idx} className="gta-tile" />
        ))}
      </div>
      <div className="gta-dim" />

      {cinematic && (
        <div className="gta-title" aria-hidden="true">
          <div className="gta-flash" />
          <div className="gta-bar top" />
          <div className="gta-bar bot" />
          <p className="gta-t0">Classic Online Chess Club</p>
          <h2 className="gta-t1">Spectacular</h2>
          <h2 className="gta-t2">Chess</h2>
          <p className="gta-credit">Made by Austin Anish</p>
          <p className="gta-skip">Click anywhere to skip</p>
        </div>
      )}

      {!cinematic && (
        <div className="relative z-10 w-full max-w-2xl flex flex-col items-center justify-center text-center my-auto py-6 px-4 animate-panel">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-16 -inset-y-20 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(3,5,7,0.94)_0%,rgba(5,7,9,0.78)_40%,rgba(5,7,9,0)_74%)]"
          />

          <img
            src="/assets/aistudio/Spectacular_Chess_Metallic_Emblem_69f9c9c3.png"
            alt="Spectacular Chess"
            className="relative z-10 w-[260px] sm:w-[330px] md:w-[380px] max-w-[82vw] h-auto select-none mix-blend-screen drop-shadow-[0_12px_36px_rgba(0,0,0,0.7)]"
            draggable={false}
          />
          <h1 className="sr-only">Spectacular Chess</h1>

          <div className="relative z-10 mt-6 flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleEnterClick}
              className="w-full sm:w-auto px-9 py-3.5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white font-semibold text-sm sm:text-base transition flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer shadow-lg shadow-black/40"
            >
              <Play className="w-4 h-4 fill-current text-[#e6cd8d]" />
              <span>Enter Club</span>
            </button>
            <button
              type="button"
              onClick={onCustomize}
              className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#11161c]/85 hover:bg-[#1b2430] border border-[#c9a45c]/35 text-white font-semibold text-sm sm:text-base transition flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer shadow-lg shadow-black/40"
            >
              <UserCog className="w-4 h-4 text-[#c9a45c]" />
              <span>Sign In</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
