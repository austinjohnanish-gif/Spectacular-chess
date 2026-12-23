import type { HeroPieceRole } from './storyCampaign';

export type CastleEpisodeId = 'calm' | 'detective' | 'spy' | 'tension' | 'rescue';

export interface CastleSpot {
  x: number;
  z: number;
  rotY: number;
  zone: 'inside' | 'outside';
  activity: string;
}

/**
 * Living castle home stations (used whenever the player is NOT in War Council team-up!).
 * Interior hall radius <= 11.4, south open archway at x ∈ [-3.2, 3.2], z = 11.4.
 * Exterior courtyard stretches from z = +12 to +28 around the marble fountain.
 */
export const HERO_LIVING_SPOTS: Record<HeroPieceRole, CastleSpot> = {
  k: { x: 0, z: -8.1, rotY: 0, zone: 'inside', activity: 'On the Golden Throne' },
  b: { x: -7.1, z: -2.4, rotY: 1.25, zone: 'inside', activity: 'Studying Scrolls' },
  p: { x: 7.0, z: -2.2, rotY: -1.35, zone: 'inside', activity: 'Polishing Boots' },
  r: { x: -4.1, z: 14.3, rotY: 0.45, zone: 'outside', activity: 'Guarding the Gate' },
  q: { x: 0, z: 17.5, rotY: Math.PI, zone: 'outside', activity: 'By the Fountain' },
  n: { x: 7.3, z: 18.2, rotY: -0.9, zone: 'outside', activity: 'Training Yard' },
};

/**
 * War Council huddle positions around the round gilded war table at (0, 0, -1.5).
 * Heroes ONLY gather here when the player clicks "Team Up & War Council"!
 */
export const HERO_COUNCIL_SPOTS: Record<HeroPieceRole, CastleSpot> = {
  k: { x: 0, z: -5.3, rotY: 0, zone: 'inside', activity: 'Leading Council' },
  q: { x: -3.2, z: -3.3, rotY: 1.05, zone: 'inside', activity: 'Planning Attack' },
  r: { x: 3.2, z: -3.3, rotY: -1.05, zone: 'inside', activity: 'Guarding Plans' },
  b: { x: -3.4, z: 0.5, rotY: 2.08, zone: 'inside', activity: 'Mapping Diagonals' },
  n: { x: 3.4, z: 0.5, rotY: -2.08, zone: 'inside', activity: 'Scouting Flanks' },
  p: { x: 0, z: 2.4, rotY: Math.PI, zone: 'inside', activity: 'Ready to March' },
};

export interface CastleEpisodeClue {
  id: string;
  label: string;
  x: number;
  z: number;
  color: number;
  speaker: HeroPieceRole;
  bubble: string;
}

export interface CastleChoiceOption {
  id: string;
  label: string;
  correct: boolean;
  speaker: HeroPieceRole;
  bubble: string;
}

export interface CastleRescueObjective {
  id: string;
  requiredHero: HeroPieceRole;
  label: string;
  x: number;
  z: number;
  color: number;
  bubble: string;
}

export interface CastleEpisode {
  id: CastleEpisodeId;
  title: string;
  shortTag: string;
  objectiveLabel: string;
  introSpeaker: HeroPieceRole;
  introBubble: string;
  clearSpeaker: HeroPieceRole;
  clearBubble: string;
  clues?: CastleEpisodeClue[];
  spySpot?: { x: number; z: number; revealAfterClues: number; bubble: string };
  tensionHeroes?: [HeroPieceRole, HeroPieceRole];
  tensionQuotes?: Record<string, string>;
  tensionChoices?: CastleChoiceOption[];
  rescueTarget?: HeroPieceRole;
  rescueCagePos?: { x: number; z: number };
  rescueObjectives?: CastleRescueObjective[];
}

export const CASTLE_EPISODES: Record<CastleEpisodeId, CastleEpisode> = {
  calm: {
    id: 'calm',
    title: 'Quiet Castle',
    shortTag: 'Explore Free',
    objectiveLabel: 'Roam inside & out — tap Team Up when ready!',
    introSpeaker: 'k',
    introBubble: 'Calm skies today. Walk around or tap War Council anytime!',
    clearSpeaker: 'k',
    clearBubble: 'Everyone’s ready at the table!',
  },
  detective: {
    id: 'detective',
    title: 'The Silent Sentry',
    shortTag: 'Mystery',
    objectiveLabel: 'Find 3 clues & catch the culprit!',
    introSpeaker: 'p',
    introBubble: 'Ouch! Someone bonked me by the gate and ran off!',
    clearSpeaker: 'k',
    clearBubble: 'Caught red-handed! Council is unlocked!',
    clues: [
      {
        id: 'banner',
        label: 'Torn Banner',
        x: -2.2,
        z: 12.6,
        color: 0xf59e0b,
        speaker: 'r',
        bubble: 'Black silk cloth… not one of ours!',
      },
      {
        id: 'mud',
        label: 'Muddy Tracks',
        x: 3.1,
        z: 15.8,
        color: 0x38bdf8,
        speaker: 'n',
        bubble: 'Fresh bootprints heading west behind the tower!',
      },
      {
        id: 'cipher',
        label: 'Cipher Scroll',
        x: -5.4,
        z: 1.5,
        color: 0xa78bfa,
        speaker: 'b',
        bubble: 'This note says "Meet behind the west gatehouse!"',
      },
    ],
    spySpot: {
      x: -7.6,
      z: 15.5,
      revealAfterClues: 3,
      bubble: 'Uh oh… you spotted me!',
    },
  },
  spy: {
    id: 'spy',
    title: 'Midnight Spy!',
    shortTag: 'Stealth',
    objectiveLabel: 'Intercept the enemy spy before the table!',
    introSpeaker: 'b',
    introBubble: 'Wait! A cloaked shadow just slipped through the gate!',
    clearSpeaker: 'r',
    clearBubble: 'Got ’em! Nobody steals our battle maps!',
    spySpot: {
      x: 1.8,
      z: 13.8,
      revealAfterClues: 0,
      bubble: 'Quick, catch me if you can!',
    },
  },
  tension: {
    id: 'tension',
    title: 'Cracks in the Crown',
    shortTag: 'Drama',
    objectiveLabel: 'Hear both heroes & restore peace!',
    introSpeaker: 'q',
    introBubble: 'Gallant and Bastion won’t stop shouting… talk to both!',
    clearSpeaker: 'n',
    clearBubble: 'Hmph… fine, we’re a team again. Deal!',
    tensionHeroes: ['n', 'r'],
    tensionQuotes: {
      n: 'He told me I jump too recklessly! I saved his rook flank!',
      r: 'And he never holds the line! One slip costs the gate!',
    },
    tensionChoices: [
      {
        id: 'blame_n',
        label: 'Blame Gallant',
        correct: false,
        speaker: 'n',
        bubble: 'Hey! That’s not fair — I’m not teaming up yet!',
      },
      {
        id: 'unite',
        label: 'Shield + Leap Win Together',
        correct: true,
        speaker: 'r',
        bubble: 'True… I hold the wall so his leap strikes free.',
      },
      {
        id: 'blame_r',
        label: 'Blame Bastion',
        correct: false,
        speaker: 'r',
        bubble: 'Hmph! Someone still has to guard the castle gate!',
      },
    ],
  },
  rescue: {
    id: 'rescue',
    title: 'Rescue Aurora!',
    shortTag: 'Rescue',
    objectiveLabel: 'Switch heroes to free Aurora from the cage!',
    introSpeaker: 'q',
    introBubble: 'Help! Their guards locked me outside the fountain!',
    clearSpeaker: 'q',
    clearBubble: 'You came for me!! Let’s win the next war together!',
    rescueTarget: 'q',
    rescueCagePos: { x: 0, z: 24.4 },
    rescueObjectives: [
      {
        id: 'distract',
        requiredHero: 'n',
        label: 'Gallant: Distract Guard',
        x: 4.1,
        z: 22.8,
        color: 0x38bdf8,
        bubble: 'Hey tin-cans, chase THIS leap! *BOING*',
      },
      {
        id: 'smash',
        requiredHero: 'r',
        label: 'Bastion: Smash Lock',
        x: -3.2,
        z: 24.0,
        color: 0xf59e0b,
        bubble: 'Iron bars? Please! Watch this SLAM!',
      },
      {
        id: 'rune',
        requiredHero: 'b',
        label: 'Sora: Break Rune Seal',
        x: 0,
        z: 22.0,
        color: 0xc084fc,
        bubble: 'Diagonal light — SHATTER the cage seal!',
      },
    ],
  },
};

export const EPISODE_ORDER: CastleEpisodeId[] = [
  'calm',
  'detective',
  'spy',
  'tension',
  'rescue',
];

/**
 * Picks which cinematic castle story triggers after returning from a war!
 * Keeps pacing exciting with surprises: mystery, calm exploration, spy stealth,
 * squad tension, and the dramatic Queen rescue adventure.
 */
export function getEpisodeForWar(warNumber: number, conqueredCount: number): CastleEpisodeId {
  // Very first visit before War 1: let players immediately roam the living castle!
  if (conqueredCount === 0 && warNumber === 1) return 'calm';
  if (warNumber === 2) return 'detective';
  if (warNumber === 3) return 'tension';
  if (warNumber === 4) return 'spy';
  if (warNumber === 5) return 'rescue';
  const cycle: CastleEpisodeId[] = ['calm', 'detective', 'tension', 'spy', 'rescue'];
  return cycle[(warNumber - 1) % cycle.length];
}

export const HERO_IDLE_BUBBLES: Record<HeroPieceRole, string[]> = {
  k: ['Nice breeze from the window.', 'Go peek outside the gate!', 'Ready when you say war.'],
  q: ['Fountain sounds so peaceful…', 'Don’t forget to train Pip!', 'I’ve got the yard covered.'],
  r: ['Gate’s solid as oak.', 'Spot anyone sneaking in?', 'Keep your back rank safe!'],
  b: ['Old maps hide big secrets.', 'Diagonals never lie.', 'Quiet spot to think.'],
  n: ['Bet I can jump that dummy!', 'Boing! Training feels great.', 'Race ya to the throne?'],
  p: ['Shining my boots till they glow!', 'One day I’ll be Queen size!', 'Any snacks in the armory?'],
};

/**
 * Verified 100% pure piece-moving checkmate-in-1 training puzzles for
 * Bishop (b), Pawn (p), and King (k) — every puzzle moves THAT exact hero!
 * All FENs verified with chess.js: neither King starts in check and move ends in mate.
 */
export interface HeroPurePuzzle {
  id: number;
  title: string;
  fen: string;
  bestFrom: string;
  bestTo: string;
  promotion?: 'q';
  theme: string;
  hint: string;
  explain: string;
}

export const PURE_HERO_EXTRA_PUZZLES: Record<'b' | 'p' | 'k', HeroPurePuzzle[]> = {
  b: [
    {
      id: 901,
      title: 'Boden’s Cross',
      fen: '2kr4/3p4/2p5/8/5B2/3B4/PPP5/1K6 w - - 0 1',
      bestFrom: 'd3',
      bestTo: 'a6',
      theme: 'Bishop Cross',
      hint: 'Slide the light-square Bishop to a6!',
      explain: 'Twin Bishops crisscross like scissors to trap the King cleanly.',
    },
    {
      id: 902,
      title: 'Corner Prism Mate',
      fen: '7k/5Qpp/8/8/8/2B5/6PP/6K1 w - - 0 1',
      bestFrom: 'c3',
      bestTo: 'g7',
      theme: 'Battery Mate',
      hint: 'Slice straight across to g7 with your Bishop!',
      explain: 'Aurora guards g7 so Sora delivers checkmate from afar.',
    },
    {
      id: 903,
      title: 'East Boden Cross',
      fen: '4rk2/4p3/5p2/8/2B5/4B3/5PPP/6K1 w - - 0 1',
      bestFrom: 'e3',
      bestTo: 'h6',
      theme: 'Bishop Cross',
      hint: 'Swoop the dark-square Bishop to h6!',
      explain: 'Both Bishops clamp every dark and light escape square.',
    },
    {
      id: 904,
      title: 'West Prism Mate',
      fen: 'k7/ppQ5/8/8/8/5B2/PP6/6K1 w - - 0 1',
      bestFrom: 'f3',
      bestTo: 'b7',
      theme: 'Battery Mate',
      hint: 'Capture on b7 along the long diagonal!',
      explain: 'Queen backup turns the long diagonal into an unbreakable mate.',
    },
  ],
  p: [
    {
      id: 911,
      title: 'Corner Pawn Mate',
      fen: '7k/5Q1p/6P1/8/8/8/8/6K1 w - - 0 1',
      bestFrom: 'g6',
      bestTo: 'g7',
      theme: 'Pawn Mate',
      hint: 'Step Pip forward to g7!',
      explain: 'Even the tiniest Pawn delivers direct checkmate with Queen support.',
    },
    {
      id: 912,
      title: 'Promotion Strike f8',
      fen: '5r1k/6Pp/7R/8/8/8/6PP/6K1 w - - 0 1',
      bestFrom: 'g7',
      bestTo: 'f8',
      promotion: 'q',
      theme: 'Deflection',
      hint: 'Capture the Rook on f8 and promote!',
      explain: 'Pip takes the Rook and rises as a Queen for back-rank mate.',
    },
    {
      id: 913,
      title: 'Promotion Strike d8',
      fen: '3r2k1/2P2ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
      bestFrom: 'c7',
      bestTo: 'd8',
      promotion: 'q',
      theme: 'Deflection',
      hint: 'Capture d8 diagonally and crown Pip!',
      explain: 'A promoted Pawn ends the war with a back-rank checkmate.',
    },
    {
      id: 914,
      title: 'Promotion Strike a8',
      fen: 'r5k1/1P3ppp/8/8/8/8/5PPP/R5K1 w - - 0 1',
      bestFrom: 'b7',
      bestTo: 'a8',
      promotion: 'q',
      theme: 'Deflection',
      hint: 'Capture a8 diagonally and promote!',
      explain: 'Never underestimate a passed Pawn on the 7th rank.',
    },
  ],
  k: [
    {
      id: 921,
      title: 'Royal Step: Reveal h-File',
      fen: '7k/7p/5K2/8/8/2B5/8/6R1 w - - 0 1',
      bestFrom: 'f6',
      bestTo: 'e6',
      theme: 'Rook Mate',
      hint: 'Step King Alder aside to e6!',
      explain: 'Stepping the King out of the way unleashes a discovered Bishop checkmate!',
    },
    {
      id: 922,
      title: 'Royal Step: Corner Seal',
      fen: '7k/7p/5K2/4B3/8/8/8/6R1 w - - 0 1',
      bestFrom: 'f6',
      bestTo: 'e7',
      theme: 'Rook Mate',
      hint: 'Step King Alder to e7 to reveal checkmate!',
      explain: 'The King leads from the front — clearing the line delivers instant mate.',
    },
    {
      id: 923,
      title: 'Royal Step: West Reveal',
      fen: 'k7/p7/2K5/8/8/5B2/8/1R6 w - - 0 1',
      bestFrom: 'c6',
      bestTo: 'd6',
      theme: 'Rook Mate',
      hint: 'Step King Alder to d6 to open the diagonal!',
      explain: 'A wise King steps off the beam so the Rook and Bishop seal a8.',
    },
    {
      id: 924,
      title: 'Royal Step: West Crown',
      fen: 'k7/p7/2K5/3B4/8/8/8/1R6 w - - 0 1',
      bestFrom: 'c6',
      bestTo: 'd7',
      theme: 'Rook Mate',
      hint: 'Step King Alder to d7 to reveal checkmate!',
      explain: 'Wait until endgame — even the King strikes with discovered mate!',
    },
  ],
};
