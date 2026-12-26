import { useEffect, useState } from 'react';
import {
  Check,
  CheckCheck,
  Crown,
  LogOut,
  Trash2,
  X,
} from 'lucide-react';
import {
  AVATAR_CHOICES,
  BOARD_THEMES_20,
  PIECE_STYLES_15,
  getBoardTheme,
  getPieceStyle,
} from '../data/themes';
import type { PlayerProfile } from '../types/chess';
import { ChessBoardView } from './ChessBoardView';

interface ProfileModalProps {
  open: boolean;
  profile: PlayerProfile;
  savedAccountsCount: number;
  onClose: () => void;
  onAuth: (mode: 'login' | 'signup', name: string, email: string, password: string) => boolean | Promise<boolean>;
  onLogout: () => void;
  onSaveProfile: (updates: {
    username: string;
    homeroom: string;
    avatar: string;
    theme: string;
    pieceStyle: string;
    legalDots: boolean;
    soundFx: boolean;
    premoves: boolean;
  }) => boolean;
  onPreviewTheme: (themeId: string) => void;
  onPreviewPieceStyle: (styleId: string) => void;
  onAdminSolveAllPuzzles: () => void;
  onAdminResetData: () => void;
}

const PREVIEW_FEN = 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3';

export function ProfileModal({
  open,
  profile,
  savedAccountsCount,
  onClose,
  onAuth,
  onLogout,
  onSaveProfile,
  onPreviewTheme,
  onPreviewPieceStyle,
  onAdminSolveAllPuzzles,
  onAdminResetData,
}: ProfileModalProps) {
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [username, setUsername] = useState(profile.username);
  const [homeroom, setHomeroom] = useState(profile.homeroom);
  const [avatar, setAvatar] = useState(profile.avatar);
  const [theme, setTheme] = useState(profile.theme);
  const [pieceStyle, setPieceStyle] = useState(profile.pieceStyle);
  const [legalDots, setLegalDots] = useState(profile.legalDots);
  const [soundFx, setSoundFx] = useState(profile.soundFx);
  const [premoves, setPremoves] = useState(profile.premoves);

  useEffect(() => {
    if (open) {
      setUsername(profile.username);
      setHomeroom(profile.homeroom);
      setAvatar(profile.avatar);
      setTheme(profile.theme);
      setPieceStyle(profile.pieceStyle);
      setLegalDots(profile.legalDots);
      setSoundFx(profile.soundFx);
      setPremoves(profile.premoves);
    }
  }, [open, profile]);

  if (!open) return null;

  const activeThemeName = getBoardTheme(theme).name;
  const activePieceName = getPieceStyle(pieceStyle).name;

  const handleAuthSubmit = async () => {
    if (authBusy) return;
    setAuthBusy(true);
    try {
      const ok = await onAuth(authMode, authName, authEmail, authPassword);
      if (ok) setAuthPassword('');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSave = () => {
    const ok = onSaveProfile({
      username,
      homeroom,
      avatar,
      theme,
      pieceStyle,
      legalDots,
      soundFx,
      premoves,
    });
    if (ok) onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/82 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-[#11161c] border border-[#24303d] rounded-3xl p-5 sm:p-7 max-w-4xl w-full shadow-2xl my-auto max-h-[92vh] overflow-y-auto animate-panel">
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#24303d]">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-royal text-2xl font-bold text-white">Account &amp; Customize</h3>
              {profile.isAdmin && (
                <span className="text-xs font-semibold text-[#e6cd8d]">· Admin</span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              20 Boards · 15 Piece Sets
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customization modal"
            className="p-2 rounded-xl bg-[#182029] hover:bg-[#24303d] text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-6">
          {/* Account Section */}
          <div className="bg-[#090c0f] border border-[#24303d] rounded-2xl p-4 space-y-3">
            {!profile.loggedIn ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex bg-[#11161c] p-1 rounded-xl border border-[#24303d]">
                    <button
                      type="button"
                      onClick={() => setAuthMode('login')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                        authMode === 'login'
                          ? 'bg-[#1c6b4a] text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Log In
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthMode('signup')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                        authMode === 'signup'
                          ? 'bg-[#1c6b4a] text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Sign Up
                    </button>
                  </div>
                </div>

                <div className={`grid grid-cols-1 gap-2.5 ${authMode === 'signup' ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
                  {authMode === 'signup' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1">
                        Username
                      </label>
                      <input
                        type="text"
                        maxLength={40}
                        value={authName}
                        onChange={(e) => setAuthName(e.target.value)}
                        autoComplete="username"
                        placeholder="Choose a name"
                        className="w-full bg-[#11161c] border border-[#24303d] rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#c9a45c]"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      maxLength={80}
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      autoComplete="email"
                      placeholder="you@example.com"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAuthSubmit();
                      }}
                      className="w-full bg-[#11161c] border border-[#24303d] rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#c9a45c]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1">
                      {authMode === 'signup' ? 'Create Password' : 'Password'}
                    </label>
                    <input
                      type="password"
                      maxLength={40}
                      value={authPassword}
                      onChange={(e) => setAuthPassword(e.target.value)}
                      autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAuthSubmit();
                      }}
                      placeholder="Enter password"
                      className="w-full bg-[#11161c] border border-[#24303d] rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-[#c9a45c]"
                    />
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Your puzzles, Story Mode progress, and achievements stay linked to this email.
                </p>

                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleAuthSubmit}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] disabled:opacity-60 text-white font-semibold text-sm transition cursor-pointer"
                >
                  {authBusy
                    ? authMode === 'signup'
                      ? 'Creating Account...'
                      : 'Signing In...'
                    : authMode === 'signup'
                    ? 'Sign Up & Save Progress'
                    : 'Log In'}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-[#11161c] border border-[#24303d] flex items-center justify-center text-2xl">
                      {profile.avatar}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-white">
                        <span>{profile.username}</span>
                        <span className="font-mono text-xs text-[#e6cd8d]">
                          {profile.isAdmin ? 'Admin' : `${profile.elo} Elo`}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400">
                        {profile.email
                          ? `Synced to ${profile.email} · Puzzles, Story & Achievements saved`
                          : 'Signed in · Saved across sessions'}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="px-3.5 py-2 rounded-xl bg-[#182029] hover:bg-[#24303d] border border-[#24303d] text-slate-200 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Log Out</span>
                  </button>
                </div>

                {profile.isAdmin && (
                  <div className="bg-[#11161c] border border-[#c9a45c]/35 rounded-2xl p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-[#e6cd8d] inline-flex items-center gap-1.5">
                        <Crown className="w-3.5 h-3.5" />
                        Admin Tools
                      </span>
                      <span className="font-mono text-slate-300">
                        {savedAccountsCount} Accounts
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={onAdminSolveAllPuzzles}
                        className="px-3 py-1.5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white font-semibold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>Mark All 50 Solved</span>
                      </button>
                      <button
                        type="button"
                        onClick={onAdminResetData}
                        className="px-3 py-1.5 rounded-xl bg-[#182029] hover:bg-rose-950 border border-[#24303d] text-rose-200 font-semibold text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Reset Local Data</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Live Board Preview + Style Pickers */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Live Preview Board */}
            <div className="lg:col-span-5 bg-[#090c0f] border border-[#24303d] rounded-2xl p-4 space-y-3 lg:sticky lg:top-0">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#e6cd8d]">Live Board Preview</span>
                <span className="text-slate-400">Italian Game</span>
              </div>
              <div className="aspect-square w-full max-w-[300px] mx-auto border border-[#c9a45c]/30 rounded-lg overflow-hidden shadow-xl">
                <ChessBoardView
                  fen={PREVIEW_FEN}
                  themeOverrideId={theme}
                  pieceStyleId={pieceStyle}
                  lastMove={{ from: 'f1', to: 'c4' }}
                  showCoords={true}
                  pieceSizeClass="text-lg sm:text-xl"
                  ariaLabel={`Preview of ${activeThemeName} board with ${activePieceName} pieces`}
                />
              </div>
              <div className="text-center space-y-0.5 text-xs">
                <div className="font-semibold text-white">{activeThemeName}</div>
                <div className="text-slate-400">{activePieceName} pieces</div>
              </div>
            </div>

            {/* 20 Boards & 15 Piece Sets */}
            <div className="lg:col-span-7 space-y-5">
              <div>
                <div className="flex items-center justify-between mb-2 text-xs">
                  <span className="font-semibold text-slate-300">Board Themes (20)</span>
                  <span className="font-semibold text-[#e6cd8d]">{activeThemeName}</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-56 overflow-y-auto pr-1">
                  {BOARD_THEMES_20.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setTheme(t.id);
                        onPreviewTheme(t.id);
                      }}
                      className={`p-2 rounded-xl border text-left flex items-center gap-2 transition cursor-pointer ${
                        theme === t.id
                          ? 'border-[#c9a45c] bg-[#c9a45c]/12'
                          : 'border-[#24303d] bg-[#090c0f] hover:border-[#3c4d60]'
                      }`}
                    >
                      <span className="w-7 h-7 rounded-md overflow-hidden grid grid-cols-2 shrink-0 border border-[#24303d]">
                        <span style={{ background: t.light }} />
                        <span style={{ background: t.dark }} />
                        <span style={{ background: t.dark }} />
                        <span style={{ background: t.light }} />
                      </span>
                      <span className="text-[11px] font-semibold text-white truncate">{t.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2 text-xs">
                  <span className="font-semibold text-slate-300">Piece Sets (15)</span>
                  <span className="font-semibold text-[#6ee7b7]">{activePieceName}</span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {PIECE_STYLES_15.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setPieceStyle(s.id);
                        onPreviewPieceStyle(s.id);
                      }}
                      className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition cursor-pointer ${
                        pieceStyle === s.id
                          ? 'border-[#c9a45c] bg-[#c9a45c]/12'
                          : 'border-[#24303d] bg-[#090c0f] hover:border-[#3c4d60]'
                      }`}
                    >
                      <div className="flex items-center gap-1">
                        <span
                          className="w-6 h-6 inline-flex items-center justify-center text-sm font-bold"
                          style={{
                            background: s.wBg,
                            color: s.wFg,
                            border: s.wBorder,
                            borderRadius: s.radius,
                            fontFamily: s.font,
                            textShadow: s.wShadow,
                          }}
                        >
                          ♘
                        </span>
                        <span
                          className="w-6 h-6 inline-flex items-center justify-center text-sm font-bold"
                          style={{
                            background: s.bBg,
                            color: s.bFg,
                            border: s.bBorder,
                            borderRadius: s.radius,
                            fontFamily: s.font,
                            textShadow: s.bShadow,
                          }}
                        >
                          ♚
                        </span>
                      </div>
                      <span className="text-[10px] font-semibold text-slate-200 truncate w-full text-center">
                        {s.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Profile Info & Avatar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Username</label>
              <input
                type="text"
                maxLength={24}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. KnightRider"
                className="w-full bg-[#090c0f] border border-[#24303d] rounded-xl px-3.5 py-2.5 text-sm font-semibold text-white focus:outline-none focus:border-[#c9a45c]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Club / Title</label>
              <input
                type="text"
                maxLength={24}
                value={homeroom}
                onChange={(e) => setHomeroom(e.target.value)}
                placeholder="e.g. Club Member"
                className="w-full bg-[#090c0f] border border-[#24303d] rounded-xl px-3.5 py-2.5 text-sm font-semibold text-white focus:outline-none focus:border-[#c9a45c]"
              />
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-slate-400 mb-1.5">Avatar</div>
            <div className="grid grid-cols-6 sm:grid-cols-12 gap-2">
              {AVATAR_CHOICES.map((av) => (
                <button
                  key={av}
                  type="button"
                  onClick={() => setAvatar(av)}
                  className={`py-2 rounded-xl border text-lg leading-none transition cursor-pointer ${
                    avatar === av
                      ? 'border-[#c9a45c] bg-[#c9a45c]/15'
                      : 'border-[#24303d] bg-[#090c0f] hover:border-[#3c4d60]'
                  }`}
                >
                  {av}
                </button>
              ))}
            </div>
          </div>

          {/* Toggles */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="flex items-center justify-between p-3 rounded-xl bg-[#090c0f] border border-[#24303d] cursor-pointer">
              <span className="text-xs font-semibold text-slate-200">Legal Move Dots</span>
              <input
                type="checkbox"
                checked={legalDots}
                onChange={(e) => setLegalDots(e.target.checked)}
                className="w-4 h-4 accent-[#1c6b4a]"
              />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl bg-[#090c0f] border border-[#24303d] cursor-pointer">
              <span className="text-xs font-semibold text-slate-200">Sound Effects</span>
              <input
                type="checkbox"
                checked={soundFx}
                onChange={(e) => setSoundFx(e.target.checked)}
                className="w-4 h-4 accent-[#1c6b4a]"
              />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl bg-[#090c0f] border border-[#24303d] cursor-pointer">
              <span className="text-xs font-semibold text-slate-200">Premoves</span>
              <input
                type="checkbox"
                checked={premoves}
                onChange={(e) => setPremoves(e.target.checked)}
                className="w-4 h-4 accent-[#1c6b4a]"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={handleSave}
            className="w-full py-3 rounded-2xl bg-[#1c6b4a] hover:bg-[#24835b] text-white font-semibold text-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Check className="w-4 h-4 text-[#e6cd8d]" />
            <span>Save &amp; Apply</span>
          </button>
        </div>
      </div>
    </div>
  );
}
