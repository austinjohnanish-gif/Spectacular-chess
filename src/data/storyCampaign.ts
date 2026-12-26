import { PUZZLES_50 } from './puzzles';
import { PURE_HERO_EXTRA_PUZZLES } from './castleStories';

export type KingColorId = 'ivory' | 'obsidian' | 'sapphire' | 'emerald';

export interface KingColorTheme {
  id: KingColorId;
  label: string;
  swatch: string;
  accentHex: string;
  bodyHex: number;
  accentNum: number;
  roughness: number;
  metalness: number;
  enemyBodyHex: number;
  enemyAccentNum: number;
  enemyRoughness: number;
  enemyMetalness: number;
}

export const KING_COLORS: KingColorTheme[] = [
  {
    id: 'ivory',
    label: 'Ivory & Gold',
    swatch: '#efe7d2',
    accentHex: '#c9a45c',
    bodyHex: 0xeee6d0,
    accentNum: 0xd4af5e,
    roughness: 0.28,
    metalness: 0.08,
    enemyBodyHex: 0x262d36,
    enemyAccentNum: 0xb8764a,
    enemyRoughness: 0.24,
    enemyMetalness: 0.22,
  },
  {
    id: 'obsidian',
    label: 'Obsidian & Gold',
    swatch: '#1c222a',
    accentHex: '#e6cd8d',
    bodyHex: 0x1c222a,
    accentNum: 0xe6cd8d,
    roughness: 0.2,
    metalness: 0.28,
    enemyBodyHex: 0xded8c8,
    enemyAccentNum: 0x7b8794,
    enemyRoughness: 0.34,
    enemyMetalness: 0.06,
  },
  {
    id: 'sapphire',
    label: 'Sapphire & Silver',
    swatch: '#275782',
    accentHex: '#b8d4ee',
    bodyHex: 0x25537c,
    accentNum: 0xd4e2f0,
    roughness: 0.22,
    metalness: 0.25,
    enemyBodyHex: 0x2d2422,
    enemyAccentNum: 0xc28a5c,
    enemyRoughness: 0.3,
    enemyMetalness: 0.16,
  },
  {
    id: 'emerald',
    label: 'Emerald & Bronze',
    swatch: '#1c6b4a',
    accentHex: '#e0b86b',
    bodyHex: 0x1b6646,
    accentNum: 0xdcae5e,
    roughness: 0.22,
    metalness: 0.22,
    enemyBodyHex: 0xdad5c7,
    enemyAccentNum: 0x6c7582,
    enemyRoughness: 0.34,
    enemyMetalness: 0.08,
  },
];

export type HeroPieceRole = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

export const HERO_NAMES: Record<
  HeroPieceRole,
  { name: string; title: string; glyph: string; gender: 'male' | 'female' }
> = {
  k: { name: 'King Alder', title: 'Commander', glyph: '♔', gender: 'male' },
  q: { name: 'Aurora', title: 'Queen', glyph: '♕', gender: 'female' },
  r: { name: 'Bastion', title: 'Rook', glyph: '♖', gender: 'male' },
  b: { name: 'Sora', title: 'Bishop', glyph: '♗', gender: 'female' },
  n: { name: 'Gallant', title: 'Knight', glyph: '♘', gender: 'male' },
  p: { name: 'Pip', title: 'Pawn', glyph: '♙', gender: 'male' },
};

export const STORY_ASSETS = {
  cabin: '/src/assets/images/story_war_cabin_1798038854243.jpg',
  realmMap: '/src/assets/images/story_realm_map_1798038853502.jpg',
};

export interface HeroPersonality {
  role: HeroPieceRole;
  tagline: string;
  castleLines: string[]; // funny, serious & warm council banter
  sacrificeLines: string[]; // emotional farewells when sacrificed/captured
  victoryLines: string[]; // proud celebration quotes
  powerLabel: string; // e.g., "Knight Leap Power"
}

export const HERO_PERSONALITIES: Record<HeroPieceRole, HeroPersonality> = {
  k: {
    role: 'k',
    tagline: 'Wise leader — sometimes naps during opening theory.',
    castleLines: [
      'Alright everyone, stop arguing over who gets the comfy chair and look at the map!',
      'A King only moves one square… mostly because the royal cape is really heavy.',
      'Listen closely: in the endgame, even I march forward and help deliver mate!',
      'Remember, team — protect each other. No victory feels right if we stop caring.',
    ],
    sacrificeLines: [
      'Stand strong! We regroup at the castle and fight another day!',
    ],
    victoryLines: [
      'I’m proud of every single one of you. Another valley flies our banner!',
      'Onward to the next castle briefing — the map keeps growing!',
    ],
    powerLabel: 'Royal Command',
  },
  q: {
    role: 'q',
    tagline: 'Fierce, dramatic, fiercely protective of her squad.',
    castleLines: [
      'Please don’t send me out on move 2 again… even I need my squad developed first!',
      'Diagonal, file, rank — just point me at the open line and step back.',
      'Gallant thinks his horse tricks are cute. Wait till you see a Queen battery.',
      'A brave sacrifice isn’t losing — it’s opening the gate for your friends to win.',
    ],
    sacrificeLines: [
      'Gallant! Finish what I started… promise me you’ll win this for all of us!',
      'I’m giving up my crown so the kingdom survives. Don’t look back — STRIKE!',
    ],
    victoryLines: [
      'Clean finish! Now who wants celebratory tea at the round table?',
      'That’s what teamwork looks like — unstoppable!',
    ],
    powerLabel: 'Starlight Force',
  },
  r: {
    role: 'r',
    tagline: 'Grumpy stone-hearted defender with a heart of gold.',
    castleLines: [
      'I don’t do diagonals. Straight lines only. Fast, loud, and right through walls.',
      'If I catch anyone leaving our back rank undefended with zero luft… I’m grounding them.',
      'Put me on an open file and watch their entire fortress tremble.',
      'When it’s time to hold the bridge, I never step back. Not once.',
    ],
    sacrificeLines: [
      'Pip! Run past me and grab the crown! Tell King Alder… I held the gate.',
      'Trade me if it wins the war! Walls crumble so heroes can rise!',
    ],
    victoryLines: [
      'Hmph. Not bad at all. Now let’s double up on the next open file!',
      'Gate smashed. Territory claimed. Good work, rookies.',
    ],
    powerLabel: 'Siege Impact',
  },
  b: {
    role: 'b',
    tagline: 'Sharp-eyed sniper who loves secret diagonal puns.',
    castleLines: [
      'I only walk on one color square — so technically I’m always stylishly consistent.',
      'Open diagonals are my playground. Trade off my blocking pawns and watch me fly!',
      'Look twice at f7 and f2 — they’re almost always guarded only by the King.',
      'Quiet threats hurt most. Sometimes the scariest move whispers from across the board.',
    ],
    sacrificeLines: [
      'My diagonal is open now… Bastion, Aurora, finish the melody for me!',
      'Every bright beam fades so checkmate can shine. Strike true, friends!',
    ],
    victoryLines: [
      'Didn’t even see it coming from c4, did they?',
      'Precision beats rushing every single time!',
    ],
    powerLabel: 'Sniper Vision',
  },
  n: {
    role: 'n',
    tagline: 'Hyperactive prankster who leaps over everything.',
    castleLines: [
      'Walls? Pawns? Rivers? Pfft — I just HOP right over ’em! Boing!',
      'Pro tip: never put a Knight on the rim unless you love being lonely and dim!',
      'If two enemy pieces line up nice and cozy… I call that a fork snack!',
      'Honestly I still don’t know why I move in an L-shape, maybe I just like drama.',
    ],
    sacrificeLines: [
      'Hey Pip… keep my lucky horseshoe warm! Tell ’em Gallant jumped fearlessly!',
      'Worth it! Take ’em down while they’re distracted by my awesome leap!',
    ],
    victoryLines: [
      'BOOM! Smothered, forked, and fabulous! Who’s next?!',
      '10 out of 10 landing! Even the King clapped!',
    ],
    powerLabel: 'Leap Mastery',
  },
  p: {
    role: 'p',
    tagline: 'Tiny, hilarious, secretly dreams of becoming a Queen.',
    castleLines: [
      'Hey! Stop laughing at my height — I’m literally one promotion away from bossing everyone around!',
      'People forget: I’m the soul of the board. Push me smart and I trap whole armies.',
      'Back-rank safety tip: push one of us forward a tiny bit so King Alder can breathe!',
      'I can’t walk backward, which honestly saves me a ton of bad decisions.',
    ],
    sacrificeLines: [
      'Tell King Alder… a little Pawn wasn’t scared of their Rook. Go win the war!',
      'Don’t forget about me when you capture that last castle, okay?',
    ],
    victoryLines: [
      'YEEHAW! Never underestimate the smallest hero on the 64 squares!',
      'Wait till I promote again — I’m getting a taller crown this time!',
    ],
    powerLabel: 'Courage Heart',
  },
};

// Verified 100% pure puzzle IDs from PUZZLES_50 — every piece strictly moves THAT hero!
export const HERO_TRAINING_PUZZLE_IDS: Record<HeroPieceRole, number[]> = {
  n: [3, 4, 17, 18],
  r: [8, 9, 10, 11, 12, 19, 21, 22, 23, 25, 29, 31, 32, 33, 41, 42],
  b: [7],
  q: [1, 2, 5, 6, 13, 14, 15, 16, 20, 24, 27, 28, 30, 34, 35, 36, 37, 38, 39, 45, 46, 48, 50],
  p: [47],
  k: [],
};

export interface HeroTrainingPuzzleItem {
  id: number;
  title: string;
  fen: string;
  bestFrom: string;
  bestTo: string;
  promotion?: 'q' | 'r' | 'b' | 'n';
  theme: string;
  hint: string;
  explain: string;
}

export function getHeroTrainingPuzzles(role: HeroPieceRole): HeroTrainingPuzzleItem[] {
  if (role === 'b' || role === 'p' || role === 'k') {
    return PURE_HERO_EXTRA_PUZZLES[role].map((p) => ({ ...p }));
  }
  const ids = HERO_TRAINING_PUZZLE_IDS[role];
  return ids
    .map((id) => PUZZLES_50.find((p) => p.id === id))
    .filter((p): p is (typeof PUZZLES_50)[number] => Boolean(p))
    .map((p) => ({
      id: p.id,
      title: p.title,
      fen: p.fen,
      bestFrom: p.bestFrom,
      bestTo: p.bestTo,
      theme: p.theme,
      hint: p.hint,
      explain: p.explain,
    }));
}

export interface CampaignBeat {
  speakerRole: HeroPieceRole;
  speakerName: string;
  focusSquare?: string;
  line: string;
}

export interface CampaignStep {
  stepNumber: number;
  activeRole: HeroPieceRole;
  from: string;
  to: string;
  promotion?: 'q' | 'r' | 'b' | 'n';
  isCaptureExpected?: boolean;
  isCheckExpected?: boolean;
  isMateExpected?: boolean;
  orderTitle: string;
  orderPrompt: string;
  hint: string;
  briefing: CampaignBeat[];
  afterMoveLine: string;
  enemyReply?: {
    from: string;
    to: string;
    speakerLine: string;
  };
}

export interface CampaignAct {
  id: number;
  actLabel: string;
  title: string;
  subtitle: string;
  difficulty: string;
  fen: string;
  introBeats: CampaignBeat[];
  steps: CampaignStep[];
  victoryTitle: string;
  victoryLine: string;
  arenaTint: number;
  fogHex: number;
}

export interface TacticLesson {
  key: string;
  name: string;
  openingTip: string;
  rule: string;
  demoFen: string;
  demoFrom: string;
  demoTo: string;
  teacherRole: HeroPieceRole;
}

export const TACTIC_LESSONS: Record<string, TacticLesson> = {
  'Deflection': {
    key: 'Deflection',
    name: 'Deflection & Promotion',
    openingTip: 'Push center pawns early so your pieces earn open files and rank targets.',
    rule: 'Force an enemy defender off a key square, then strike with a second hero — or promote a passed pawn!',
    demoFen: 'r3r1k1/3P1ppp/8/8/2B5/8/5PPP/4R1K1 w - - 0 1',
    demoFrom: 'd7',
    demoTo: 'e8',
    teacherRole: 'p',
  },
  'Smothered Mate': {
    key: 'Smothered Mate',
    name: 'Smothered Mate',
    openingTip: 'Knights love outpost squares near the enemy king — always look for sneaky leaps.',
    rule: 'When the enemy King is boxed in by its own pieces, a leaping Knight check leaves zero escape squares.',
    demoFen: '6rk/6pp/8/6N1/8/8/6PP/6K1 w - - 0 1',
    demoFrom: 'g5',
    demoTo: 'f7',
    teacherRole: 'n',
  },
  'Opening Trap': {
    key: 'Opening Trap',
    name: 'The Weak f7 / f2 Square',
    openingTip: 'In the opening, f7 (and f2) is guarded only by the King. Develop Bishops and Knights early to defend it!',
    rule: 'Aim your Queen and Bishop along the same diagonal onto f7 (or f2) for a decisive early attack.',
    demoFen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    demoFrom: 'h5',
    demoTo: 'f7',
    teacherRole: 'q',
  },
  'Back-Rank Mate': {
    key: 'Back-Rank Mate',
    name: 'Back-Rank Weakness',
    openingTip: 'Always push one pawn in front of your castled King ("luft") so it can breathe later!',
    rule: 'If three pawns block their own King on the back rank, a single Rook or Queen check ends the war.',
    demoFen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
    demoFrom: 'e1',
    demoTo: 'e8',
    teacherRole: 'r',
  },
  'Bishop Cross': {
    key: 'Bishop Cross',
    name: 'Twin Bishop Cross',
    openingTip: 'Bishops shine when diagonals stay open — avoid trapping them behind your own pawns.',
    rule: 'Light-square and dark-square Bishops team up like scissors to slice off every escape square.',
    demoFen: '2kr4/3p4/2p5/8/5B2/3B4/PPP5/1K6 w - - 0 1',
    demoFrom: 'd3',
    demoTo: 'a6',
    teacherRole: 'b',
  },
  'Arabian Mate': {
    key: 'Arabian Mate',
    name: 'Arabian Rook & Knight Net',
    openingTip: 'Place Knights near the enemy camp — they partner seamlessly with Rooks on the 7th rank.',
    rule: 'A Knight on f6 guards h7 and blocks g8 while the Rook closes in for a corner checkmate.',
    demoFen: '7k/5R2/5N2/8/8/8/8/6K1 w - - 0 1',
    demoFrom: 'f7',
    demoTo: 'h7',
    teacherRole: 'r',
  },
  'Anastasia’s Mate': {
    key: 'Anastasia’s Mate',
    name: 'Anastasia’s Corridor',
    openingTip: 'Control open files early so your Rooks can swing laterally toward the King’s side.',
    rule: 'A Knight on the e-file seals g8 and g6 while the Rook rushes down the h-file for mate.',
    demoFen: '8/4N1pk/8/4R3/8/8/6PP/6K1 w - - 0 1',
    demoFrom: 'e5',
    demoTo: 'h5',
    teacherRole: 'n',
  },
  'Rook & Bishop': {
    key: 'Rook & Bishop',
    name: 'Opera Mate Teamwork',
    openingTip: 'Develop every piece before launching an attack — teamwork beats a solo Queen.',
    rule: 'A Bishop shields the Rook from afar so it can safely deliver checkmate on the back rank.',
    demoFen: '4kb2/5p2/8/6B1/8/8/8/3R2K1 w - - 0 1',
    demoFrom: 'd1',
    demoTo: 'd8',
    teacherRole: 'b',
  },
  'Battery Mate': {
    key: 'Battery Mate',
    name: 'Queen & Bishop Battery',
    openingTip: 'Stack two long-range pieces along one diagonal or file to double your striking power.',
    rule: 'When Queen and Bishop aim at h7 together, the castled King’s wall crumbles in one blow.',
    demoFen: 'r1bq1rk1/ppp2ppp/2n5/3p4/3P4/3B3Q/PPP2PPP/R3K2R w KQ - 0 1',
    demoFrom: 'h3',
    demoTo: 'h7',
    teacherRole: 'q',
  },
  'Queen & Knight': {
    key: 'Queen & Knight',
    name: 'Queen & Knight Attack',
    openingTip: 'Castled Kings look safe until a Knight hops into g5 or f6 to support the Queen.',
    rule: 'Pair the Queen with a Knight sentinel guarding the strike square directly beside the enemy King.',
    demoFen: '5rk1/5ppp/5N2/8/8/7Q/5PPP/6K1 w - - 0 1',
    demoFrom: 'h3',
    demoTo: 'h7',
    teacherRole: 'n',
  },
  'Rook Mate': {
    key: 'Rook Mate',
    name: 'King Opposition & Rook',
    openingTip: 'In endgames, bring your King forward! Kings are active fighters once Queens trade off.',
    rule: 'Use your King to block the enemy King’s escape rank, then slide your Rook straight in.',
    demoFen: '3k4/8/3K4/8/8/8/8/7R w - - 0 1',
    demoFrom: 'h1',
    demoTo: 'h8',
    teacherRole: 'k',
  },
  'Queen Mate': {
    key: 'Queen Mate',
    name: 'Royal Opposition Finish',
    openingTip: 'Keep your Queen guarded by your King in close finishes so the enemy King cannot escape.',
    rule: 'Drive the enemy King to the board edge, then checkmate cleanly without causing stalemate.',
    demoFen: '7k/8/5K2/8/8/8/8/6Q1 w - - 0 1',
    demoFrom: 'g1',
    demoTo: 'g7',
    teacherRole: 'q',
  },
  'Default': {
    key: 'Default',
    name: 'Forcing Moves First',
    openingTip: 'Every turn, check all three forcing ideas first: Checks, Captures, and Threats!',
    rule: 'Find the piece whose attack leaves the enemy King zero safe replies.',
    demoFen: '6k1/5ppp/5P2/8/8/8/4R3/6K1 w - - 0 1',
    demoFrom: 'e2',
    demoTo: 'e8',
    teacherRole: 'k',
  },
};

export function getLessonForTheme(theme: string): TacticLesson {
  return TACTIC_LESSONS[theme] || TACTIC_LESSONS.Default;
}

export const STORY_CAMPAIGNS: CampaignAct[] = [
  {
    id: 1,
    actLabel: 'War 1',
    title: 'The Royal Plan',
    subtitle: 'Bishop → Rook → Pawn Promotion Mate',
    difficulty: 'Guided',
    fen: 'r3r1k1/3P1ppp/8/8/2B5/8/5PPP/4R1K1 w - - 0 1',
    arenaTint: 0xd9a85a,
    fogHex: 0x0b1117,
    introBeats: [
      {
        speakerRole: 'k',
        speakerName: 'King Alder',
        focusSquare: 'g1',
        line: 'We start with one small fort. Break their two Rooks in three sharp moves to win our first valley!',
      },
      {
        speakerRole: 'b',
        speakerName: 'Sora (Bishop)',
        focusSquare: 'c4',
        line: 'I’ll crack f7 open from the diagonal — clearing the way for Bastion!',
      },
      {
        speakerRole: 'p',
        speakerName: 'Pip (Pawn)',
        focusSquare: 'd7',
        line: 'And once their Rook steps onto e8, I march up and win the war!',
      },
    ],
    steps: [
      {
        stepNumber: 1,
        activeRole: 'b',
        from: 'c4',
        to: 'f7',
        isCaptureExpected: true,
        isCheckExpected: true,
        orderTitle: 'Sora’s Diagonal Strike',
        orderPrompt: 'Bishop, it is your turn — shatter the pawn on f7!',
        hint: 'Click the glowing target square f7.',
        briefing: [
          { speakerRole: 'k', speakerName: 'King Alder', focusSquare: 'g1', line: 'Sora! Take f7 and shake their wall!' },
          { speakerRole: 'b', speakerName: 'Sora (Bishop)', focusSquare: 'c4', line: 'Slicing through!' },
        ],
        afterMoveLine: 'Direct hit! Their King ducks into the corner!',
        enemyReply: { from: 'g8', to: 'h8', speakerLine: 'Their King flees to h8!' },
      },
      {
        stepNumber: 2,
        activeRole: 'r',
        from: 'e1',
        to: 'e8',
        isCaptureExpected: true,
        isCheckExpected: true,
        orderTitle: 'Bastion Charges e8',
        orderPrompt: 'Rook, slam into the Rook on e8!',
        hint: 'Move Bastion from e1 to e8.',
        briefing: [
          { speakerRole: 'k', speakerName: 'King Alder', focusSquare: 'g1', line: 'Bastion! Your turn — lure the last Rook onto e8!' },
          { speakerRole: 'r', speakerName: 'Bastion (Rook)', focusSquare: 'e1', line: 'Full charge!' },
        ],
        afterMoveLine: 'Thunder on the 8th rank!',
        enemyReply: { from: 'a8', to: 'e8', speakerLine: 'Their last Rook captures Bastion — right into Pip’s trap!' },
      },
      {
        stepNumber: 3,
        activeRole: 'p',
        from: 'd7',
        to: 'e8',
        promotion: 'q',
        isCaptureExpected: true,
        isMateExpected: true,
        orderTitle: 'Pip’s Crowning Strike',
        orderPrompt: 'Pawn, capture e8 and promote to Queen for Checkmate!',
        hint: 'Capture e8 diagonally with Pip.',
        briefing: [
          { speakerRole: 'k', speakerName: 'King Alder', focusSquare: 'g1', line: 'Now Pip! Claim the crown on e8!' },
          { speakerRole: 'p', speakerName: 'Pip (Pawn)', focusSquare: 'd7', line: 'Here goes nothing!' },
        ],
        afterMoveLine: 'BOOM! Pip rises as a Queen and wins our first territory!',
      },
    ],
    victoryTitle: 'Valley Captured!',
    victoryLine: 'Our banner flies over the Western Watch! Back to the War Cabin to plan War 2.',
  },
  {
    id: 2,
    actLabel: 'War 2',
    title: 'The Midnight Trap',
    subtitle: 'Knight → Knight → Queen → Smothered Mate',
    difficulty: 'Guided',
    fen: 'r3r2k/6pp/8/6N1/8/1Q6/6PP/6K1 w - - 0 1',
    arenaTint: 0x6ea8df,
    fogHex: 0x09101a,
    introBeats: [
      { speakerRole: 'k', speakerName: 'King Alder', focusSquare: 'g1', line: 'Their King hid behind his own walls. Gallant, trap him inside!' },
      { speakerRole: 'n', speakerName: 'Gallant (Knight)', focusSquare: 'g5', line: 'Two leaps to double-check — leave it to me!' },
      { speakerRole: 'q', speakerName: 'Aurora (Queen)', focusSquare: 'b3', line: 'I’ll lock their Rook in place so Gallant lands the smothered mate!' },
    ],
    steps: [
      {
        stepNumber: 1,
        activeRole: 'n',
        from: 'g5',
        to: 'f7',
        isCheckExpected: true,
        orderTitle: 'Opening Leap',
        orderPrompt: 'Knight, jump to f7 with check!',
        hint: 'Jump Gallant from g5 to f7.',
        briefing: [{ speakerRole: 'k', speakerName: 'King Alder', focusSquare: 'g1', line: 'Gallant! Leap onto f7!' }],
        afterMoveLine: 'Crisp jump! Their King steps onto g8.',
        enemyReply: { from: 'h8', to: 'g8', speakerLine: 'Their King walks into Aurora’s sightline!' },
      },
      {
        stepNumber: 2,
        activeRole: 'n',
        from: 'f7',
        to: 'h6',
        isCheckExpected: true,
        orderTitle: 'Double Check',
        orderPrompt: 'Knight, leap to h6 for a double check!',
        hint: 'Jump Gallant from f7 to h6.',
        briefing: [{ speakerRole: 'q', speakerName: 'Aurora (Queen)', focusSquare: 'b3', line: 'Open my diagonal — leap to h6!' }],
        afterMoveLine: 'Double check! Forced back into the corner!',
        enemyReply: { from: 'g8', to: 'h8', speakerLine: 'Boxed on h8!' },
      },
      {
        stepNumber: 3,
        activeRole: 'q',
        from: 'b3',
        to: 'g8',
        isCheckExpected: true,
        orderTitle: 'Bold Queen Sacrifice',
        orderPrompt: 'Queen, swoop to g8 and force their Rook to block!',
        hint: 'Slide Aurora from b3 to g8.',
        briefing: [{ speakerRole: 'k', speakerName: 'King Alder', focusSquare: 'g1', line: 'Aurora! Seal the box on g8!' }],
        afterMoveLine: 'Pure courage — their Rook must capture!',
        enemyReply: { from: 'e8', to: 'g8', speakerLine: 'Their Rook traps its own King!' },
      },
      {
        stepNumber: 4,
        activeRole: 'n',
        from: 'h6',
        to: 'f7',
        isMateExpected: true,
        orderTitle: 'Smothered Checkmate',
        orderPrompt: 'Knight, leap back to f7 for Checkmate!',
        hint: 'Jump Gallant from h6 to f7.',
        briefing: [{ speakerRole: 'n', speakerName: 'Gallant (Knight)', focusSquare: 'h6', line: 'For Aurora — CHECKMATE!' }],
        afterMoveLine: 'SMOTHERED CHECKMATE! More forest land joins our realm!',
      },
    ],
    victoryTitle: 'Greenwood Claimed!',
    victoryLine: 'Legendary teamwork — back to the cabin to inspect our expanding map!',
  },
  {
    id: 3,
    actLabel: 'War 3',
    title: 'Iron & Starlight',
    subtitle: 'Queen → Rook → Queen Checkmate',
    difficulty: 'Guided',
    fen: 'r3r1k1/5ppp/8/8/2B5/5Q2/PPP2PPP/3RR1K1 w - - 0 1',
    arenaTint: 0x34d399,
    fogHex: 0x091612,
    introBeats: [
      { speakerRole: 'k', speakerName: 'King Alder', focusSquare: 'g1', line: 'Sora covers f7 from afar — Aurora and Bastion, punch straight through!' },
      { speakerRole: 'q', speakerName: 'Aurora (Queen)', focusSquare: 'f3', line: 'I’ll take f7 first!' },
      { speakerRole: 'r', speakerName: 'Bastion (Rook)', focusSquare: 'e1', line: 'Then I smash the e8 gate!' },
    ],
    steps: [
      {
        stepNumber: 1,
        activeRole: 'q',
        from: 'f3',
        to: 'f7',
        isCaptureExpected: true,
        isCheckExpected: true,
        orderTitle: 'Shatter the Guard',
        orderPrompt: 'Queen, capture f7 with check!',
        hint: 'Move Aurora from f3 to f7.',
        briefing: [{ speakerRole: 'k', speakerName: 'King Alder', focusSquare: 'g1', line: 'Aurora! Strike f7!' }],
        afterMoveLine: 'Shield broken!',
        enemyReply: { from: 'g8', to: 'h8', speakerLine: 'Their King flees to h8!' },
      },
      {
        stepNumber: 2,
        activeRole: 'r',
        from: 'e1',
        to: 'e8',
        isCaptureExpected: true,
        isCheckExpected: true,
        orderTitle: 'Break the Back Rank',
        orderPrompt: 'Rook, smash e8!',
        hint: 'Move Bastion from e1 to e8.',
        briefing: [{ speakerRole: 'r', speakerName: 'Bastion (Rook)', focusSquare: 'e1', line: 'Charging e8!' }],
        afterMoveLine: 'Gate down!',
        enemyReply: { from: 'a8', to: 'e8', speakerLine: 'Last defender steps up!' },
      },
      {
        stepNumber: 3,
        activeRole: 'q',
        from: 'f7',
        to: 'e8',
        isCaptureExpected: true,
        isMateExpected: true,
        orderTitle: 'Final Starlight Strike',
        orderPrompt: 'Queen, capture e8 for Checkmate!',
        hint: 'Move Aurora from f7 to e8.',
        briefing: [{ speakerRole: 'q', speakerName: 'Aurora (Queen)', focusSquare: 'f7', line: 'Finishing the siege!' }],
        afterMoveLine: 'CHECKMATE! Another stronghold falls to our kingdom!',
      },
    ],
    victoryTitle: 'River Fort Captured!',
    victoryLine: 'Our borders double! Return to the cabin to study your next tactic.',
  },
  {
    id: 4,
    actLabel: 'War 4',
    title: 'The Final Bridge',
    subtitle: 'Bishop → Queen → Rook Finale',
    difficulty: 'Guided',
    fen: 'r3r1k1/5ppp/8/8/2B5/4Q3/5PPP/4R1K1 w - - 0 1',
    arenaTint: 0xe6cd8d,
    fogHex: 0x0e1015,
    introBeats: [
      { speakerRole: 'k', speakerName: 'King Alder', focusSquare: 'g1', line: 'After this final guided war, YOU become Commander of the kingdom!' },
      { speakerRole: 'b', speakerName: 'Sora (Bishop)', focusSquare: 'c4', line: 'Watch how all three pieces stack forces on one target.' },
      { speakerRole: 'r', speakerName: 'Bastion (Rook)', focusSquare: 'e1', line: 'Soon you’ll lead all 56 remaining territories by yourself!' },
    ],
    steps: [
      {
        stepNumber: 1,
        activeRole: 'b',
        from: 'c4',
        to: 'f7',
        isCaptureExpected: true,
        isCheckExpected: true,
        orderTitle: 'Break the Outer Shield',
        orderPrompt: 'Bishop, smash f7!',
        hint: 'Move Sora from c4 to f7.',
        briefing: [{ speakerRole: 'k', speakerName: 'King Alder', focusSquare: 'g1', line: 'Sora — spark the charge on f7!' }],
        afterMoveLine: 'Clean crack!',
        enemyReply: { from: 'g8', to: 'h8', speakerLine: 'Their King runs to h8!' },
      },
      {
        stepNumber: 2,
        activeRole: 'q',
        from: 'e3',
        to: 'e8',
        isCaptureExpected: true,
        isCheckExpected: true,
        orderTitle: 'Aurora’s Royal Charge',
        orderPrompt: 'Queen, capture e8!',
        hint: 'Move Aurora from e3 to e8.',
        briefing: [{ speakerRole: 'q', speakerName: 'Aurora (Queen)', focusSquare: 'e3', line: 'Opening the road for Bastion!' }],
        afterMoveLine: 'Impact on e8!',
        enemyReply: { from: 'a8', to: 'e8', speakerLine: 'Their Rook steps right into Bastion’s lane!' },
      },
      {
        stepNumber: 3,
        activeRole: 'r',
        from: 'e1',
        to: 'e8',
        isCaptureExpected: true,
        isMateExpected: true,
        orderTitle: 'Bastion’s Bridge Mate',
        orderPrompt: 'Rook, thunder into e8 for Checkmate!',
        hint: 'Move Bastion from e1 to e8.',
        briefing: [{ speakerRole: 'r', speakerName: 'Bastion (Rook)', focusSquare: 'e1', line: 'Take the bridge!' }],
        afterMoveLine: 'CHECKMATE! You’re ready to command the whole continent!',
      },
    ],
    victoryTitle: 'Bridge Conquered — Commander Rank!',
    victoryLine: 'From War 5 onward, the team teaches the tactic in the cabin — and YOU choose the winning move in 3D!',
  },
];

export type WarMode = 'guided' | 'apprentice' | 'commander' | 'master';

export interface StoryWarNode {
  warNumber: number; // 1..60
  regionName: string;
  landName: string;
  mode: WarMode;
  xPct: number;
  yPct: number;
  theme: string;
  lesson: TacticLesson;
  title: string;
  fen: string;
  playerSide: 'w' | 'b';
  bestFrom?: string;
  bestTo?: string;
  hint: string;
  explain: string;
  campaignAct?: CampaignAct;
  cabinBeats: CampaignBeat[];
  arenaTint: number;
  fogHex: number;
}

const REGIONS = [
  'Western Coast',
  'Great Greenwood',
  'The Valelands',
  'River Crossing',
  'Stone Peaks',
  'Eastern Frontier',
];

const LAND_NAMES = [
  'Harbor Watch', 'Pine Outpost', 'Oak Clearing', 'Alder Bridge',
  'Moss Hollow', 'Fern Gate', 'Timber Ridge', 'Briar Camp', 'Cedar Keep', 'Misty Creek',
  'Sun Meadow', 'Golden Ford', 'Amber Mill', 'Vale Crossroads', 'Wheatfield Tower',
  'Windy Arch', 'Clover Bastion', 'Willow Bend', 'Stoneford', 'Highbarrow',
  'Slate Pass', 'Eagle Nest', 'Iron Quarry', 'Silver Brook', 'Granite Wall',
  'Cloud Spire', 'Frost Gate', 'Obsidian Arch', 'Twin Falls', 'Hawk Ridge',
  'Sapphire Cove', 'Lantern Pier', 'Saltwind Keep', 'Coral Gate', 'Emerald Bay',
  'Beacon Hill', 'Harbor Spire', 'Tidewatch', 'Crown Landing', 'Starlight Port',
  'Whisper Pines', 'Thornfield', 'Lantern Valley', 'Reed Marsh', 'Gilded Gate',
  'King’s Overlook', 'Dawn Citadel', 'Bastion Rise', 'Royal Causeway', 'Highwatch',
  'Shadow Gorge', 'Dragon’s Maw', 'Ashen Ridge', 'Cinder Fort', 'Iron Crown',
  'Stormwall', 'Eclipse Keep', 'Obsidian Throne', 'Grand Sanctuary', 'Imperial Citadel',
];

// Carefully plotted organic land coordinates matching the painted continent (never in open ocean)
const MAP_COORDS: [number, number][] = [
  [16, 62], [20, 56], [24, 65], [27, 54],
  [21, 44], [25, 36], [29, 30], [34, 24], [39, 28], [32, 37],
  [37, 39], [31, 46], [35, 51], [40, 46], [42, 36],
  [44, 52], [38, 60], [33, 66], [28, 72], [35, 74],
  [41, 69], [45, 62], [48, 43], [51, 35], [47, 27],
  [53, 22], [58, 19], [61, 27], [56, 33], [52, 46],
  [49, 58], [46, 73], [51, 79], [55, 70], [58, 61],
  [60, 50], [63, 41], [65, 33], [67, 25], [70, 38],
  [68, 48], [65, 56], [62, 65], [64, 74], [69, 68],
  [73, 58], [76, 49], [73, 42], [79, 41], [82, 48],
  [78, 56], [74, 64], [71, 72], [77, 70], [83, 58],
  [86, 46], [85, 34], [81, 27], [75, 22], [87, 21],
];

const MASTER_BONUS_INDICES = [16, 3, 6, 8, 10, 49]; // 6 fierce classic finishes for Wars 55-60

export const TOTAL_REALM_WARS = 60;

export function buildAllRealmWars(): StoryWarNode[] {
  const wars: StoryWarNode[] = [];

  for (let i = 1; i <= TOTAL_REALM_WARS; i++) {
    const [xPct, yPct] = MAP_COORDS[i - 1] || [50, 50];
    const regionIdx = Math.min(REGIONS.length - 1, Math.floor(((i - 1) / TOTAL_REALM_WARS) * REGIONS.length));
    const regionName = REGIONS[regionIdx];
    const landName = LAND_NAMES[i - 1] || `Fort ${i}`;

    if (i <= 4) {
      const act = STORY_CAMPAIGNS[i - 1];
      const themeKey = i === 1 ? 'Deflection' : i === 2 ? 'Smothered Mate' : i === 3 ? 'Battery Mate' : 'Rook & Bishop';
      const lesson = getLessonForTheme(themeKey);
      wars.push({
        warNumber: i,
        regionName,
        landName,
        mode: 'guided',
        xPct,
        yPct,
        theme: themeKey,
        lesson,
        title: act.title,
        fen: act.fen,
        playerSide: 'w',
        hint: act.steps[0].hint,
        explain: act.victoryLine,
        campaignAct: act,
        cabinBeats: [
          {
            speakerRole: 'k',
            speakerName: 'King Alder',
            line:
              i === 1
                ? 'Welcome to our War Cabin! Gather around the map table — today we learn our very first battle plan.'
                : `Welcome back! Our kingdom now holds ${i - 1} ${i - 1 === 1 ? 'land' : 'lands'}. Let’s study ${lesson.name} for War ${i}!`,
          },
          ...act.introBeats,
        ],
        arenaTint: act.arenaTint,
        fogHex: act.fogHex,
      });
      continue;
    }

    const isMaster = i >= 55;
    const puz = isMaster
      ? PUZZLES_50[MASTER_BONUS_INDICES[i - 55]]
      : PUZZLES_50[i - 5];
    const mode: WarMode = i <= 12 ? 'apprentice' : isMaster ? 'master' : 'commander';
    const lesson = getLessonForTheme(puz.theme);
    const playerSide: 'w' | 'b' = puz.fen.split(' ')[1] === 'b' ? 'b' : 'w';
    const teacher = HERO_NAMES[lesson.teacherRole];

    const arenaMoods = [
      { tint: 0xc9a45c, fog: 0x0b1016 },
      { tint: 0x34d399, fog: 0x091612 },
      { tint: 0x6ea8df, fog: 0x09101a },
      { tint: 0xe6a15c, fog: 0x130e0b },
    ];
    const mood = arenaMoods[(i - 1) % arenaMoods.length];

    wars.push({
      warNumber: i,
      regionName,
      landName,
      mode,
      xPct,
      yPct,
      theme: puz.theme,
      lesson,
      title: isMaster ? `Imperial Siege: ${puz.title}` : puz.title,
      fen: puz.fen,
      playerSide,
      bestFrom: puz.bestFrom,
      bestTo: puz.bestTo,
      hint: puz.hint,
      explain: puz.explain,
      cabinBeats: [
        {
          speakerRole: 'k',
          speakerName: 'King Alder',
          line:
            mode === 'apprentice'
              ? `Great win last battle! ${landName} is next. From now on, the green target beam stays hidden until you ask — YOU pick the hero!`
              : mode === 'master'
              ? `Only ${TOTAL_REALM_WARS - i + 1} strongholds remain before Level 1 is conquered! Ready the board, Commander — no hints from me!`
              : `Back in the cabin with ${i - 1} territories won! Study ${landName} carefully — this time YOU call the winning strike!`,
        },
        {
          speakerRole: lesson.teacherRole,
          speakerName: `${teacher.name} (${teacher.title})`,
          line: `Today’s tactic is ${lesson.name}: ${lesson.rule}`,
        },
        {
          speakerRole: i % 2 === 0 ? 'p' : 'n',
          speakerName: i % 2 === 0 ? 'Pip (Pawn)' : 'Gallant (Knight)',
          line: `Opening tip: ${lesson.openingTip}`,
        },
      ],
      arenaTint: mood.tint,
      fogHex: mood.fog,
    });
  }

  return wars;
}

export const ALL_REALM_WARS: StoryWarNode[] = buildAllRealmWars();

export interface RealmSaveState {
  realmLevel: number;
  conqueredWars: number[];
  kingColorId: KingColorId;
  heroLevels: Record<HeroPieceRole, number>;
  heroXp: Record<HeroPieceRole, number>;
  castleVisits: number;
  tacticDrillsSolved: number;
  used3DLesson: boolean;
  warsLost: number;
  colorsUsed: KingColorId[];
  resolvedEpisodes: string[];
  gold: number;
  stone: number;
  food: number;
  fixedTownProblems: string[];
  miniGamesWon: number;
  historiesRead: string[];
  flewDragon: boolean;
  nonChessSolved: string[];
  cavesExplored: string[];
  homecomingsSeen: number[];
}

export const DEFAULT_HERO_LEVELS: Record<HeroPieceRole, number> = {
  k: 1,
  q: 1,
  r: 1,
  b: 1,
  n: 1,
  p: 1,
};

export const DEFAULT_HERO_XP: Record<HeroPieceRole, number> = {
  k: 0,
  q: 0,
  r: 0,
  b: 0,
  n: 0,
  p: 0,
};

const REALM_STATE_KEY = 'spectacular_story_realm_v2';
const REALM_STATE_BY_ACCOUNT_KEY = 'spectacular_story_realm_by_account_v1';
const REALM_LEGACY_CLAIMED_KEY = 'spectacular_story_realm_legacy_claimed_v1';

export function getDefaultRealmState(): RealmSaveState {
  return {
    realmLevel: 1,
    conqueredWars: [],
    kingColorId: 'ivory',
    heroLevels: { ...DEFAULT_HERO_LEVELS },
    heroXp: { ...DEFAULT_HERO_XP },
    castleVisits: 0,
    tacticDrillsSolved: 0,
    used3DLesson: false,
    warsLost: 0,
    colorsUsed: ['ivory'],
    resolvedEpisodes: [],
    gold: 75,
    stone: 40,
    food: 30,
    fixedTownProblems: [],
    miniGamesWon: 0,
    historiesRead: [],
    flewDragon: false,
    nonChessSolved: [],
    cavesExplored: [],
    homecomingsSeen: [],
  };
}

export function sanitizeRealmState(raw: unknown): RealmSaveState {
  if (!raw || typeof raw !== 'object') {
    return getDefaultRealmState();
  }
  const obj = raw as Record<string, unknown>;
  const level = Math.max(1, Math.min(5, Number(obj.realmLevel) || 1));
  const conquered: number[] = Array.isArray(obj.conqueredWars)
    ? Array.from(
        new Set<number>(
          obj.conqueredWars
            .map((v: unknown) => Number(v))
            .filter((n: number) => n >= 1 && n <= TOTAL_REALM_WARS),
        ),
      )
    : [];
  const kingColorId: KingColorId = KING_COLORS.some((c) => c.id === obj.kingColorId)
    ? (obj.kingColorId as KingColorId)
    : 'ivory';
  const heroLevels: Record<HeroPieceRole, number> = { ...DEFAULT_HERO_LEVELS };
  const heroXp: Record<HeroPieceRole, number> = { ...DEFAULT_HERO_XP };
  if (obj.heroLevels && typeof obj.heroLevels === 'object') {
    const lvObj = obj.heroLevels as Record<string, unknown>;
    (['k', 'q', 'r', 'b', 'n', 'p'] as HeroPieceRole[]).forEach((r) => {
      heroLevels[r] = Math.max(1, Math.min(20, Number(lvObj[r]) || 1));
    });
  }
  if (obj.heroXp && typeof obj.heroXp === 'object') {
    const xpObj = obj.heroXp as Record<string, unknown>;
    (['k', 'q', 'r', 'b', 'n', 'p'] as HeroPieceRole[]).forEach((r) => {
      heroXp[r] = Math.max(0, Number(xpObj[r]) || 0);
    });
  }
  const colorsUsed: KingColorId[] = Array.isArray(obj.colorsUsed)
    ? Array.from(
        new Set<KingColorId>(
          obj.colorsUsed.filter((id: unknown): id is KingColorId =>
            KING_COLORS.some((c) => c.id === id),
          ),
        ),
      )
    : [kingColorId];
  if (!colorsUsed.includes(kingColorId)) colorsUsed.push(kingColorId);

  const stringList = (val: unknown): string[] =>
    Array.isArray(val)
      ? Array.from(new Set<string>(val.filter((v: unknown): v is string => typeof v === 'string')))
      : [];

  const homecomingsSeen: number[] = Array.isArray(obj.homecomingsSeen)
    ? Array.from(
        new Set<number>(
          obj.homecomingsSeen
            .map((v: unknown) => Number(v))
            .filter((n: number) => n >= 1 && n <= 5),
        ),
      )
    : [];

  const migratedGold = 60 + conquered.length * 45;
  const migratedStone = 30 + conquered.length * 25;
  const migratedFood = 25 + conquered.length * 20;

  return {
    realmLevel: level,
    conqueredWars: conquered,
    kingColorId,
    heroLevels,
    heroXp,
    castleVisits: Math.max(0, Number(obj.castleVisits) || 0),
    tacticDrillsSolved: Math.max(0, Number(obj.tacticDrillsSolved) || 0),
    used3DLesson: Boolean(obj.used3DLesson),
    warsLost: Math.max(0, Number(obj.warsLost) || 0),
    colorsUsed,
    resolvedEpisodes: stringList(obj.resolvedEpisodes),
    gold: typeof obj.gold === 'number' ? Math.max(0, obj.gold) : migratedGold,
    stone: typeof obj.stone === 'number' ? Math.max(0, obj.stone) : migratedStone,
    food: typeof obj.food === 'number' ? Math.max(0, obj.food) : migratedFood,
    fixedTownProblems: stringList(obj.fixedTownProblems),
    miniGamesWon: Math.max(0, Number(obj.miniGamesWon) || 0),
    historiesRead: stringList(obj.historiesRead),
    flewDragon: Boolean(obj.flewDragon),
    nonChessSolved: stringList(obj.nonChessSolved),
    cavesExplored: stringList(obj.cavesExplored),
    homecomingsSeen,
  };
}

export function mergeRealmStates(local: RealmSaveState, remote: RealmSaveState): RealmSaveState {
  const heroLevels: Record<HeroPieceRole, number> = { ...DEFAULT_HERO_LEVELS };
  const heroXp: Record<HeroPieceRole, number> = { ...DEFAULT_HERO_XP };
  (['k', 'q', 'r', 'b', 'n', 'p'] as HeroPieceRole[]).forEach((r) => {
    heroLevels[r] = Math.max(local.heroLevels[r] || 1, remote.heroLevels[r] || 1);
    heroXp[r] = Math.max(local.heroXp[r] || 0, remote.heroXp[r] || 0);
  });

  const highestRealm = Math.max(local.realmLevel, remote.realmLevel);
  const conqueredWars =
    local.realmLevel === remote.realmLevel
      ? Array.from(new Set<number>([...local.conqueredWars, ...remote.conqueredWars]))
      : local.realmLevel > remote.realmLevel
      ? [...local.conqueredWars]
      : [...remote.conqueredWars];

  return {
    realmLevel: highestRealm,
    conqueredWars,
    kingColorId: remote.kingColorId || local.kingColorId,
    heroLevels,
    heroXp,
    castleVisits: Math.max(local.castleVisits, remote.castleVisits),
    tacticDrillsSolved: Math.max(local.tacticDrillsSolved, remote.tacticDrillsSolved),
    used3DLesson: local.used3DLesson || remote.used3DLesson,
    warsLost: Math.max(local.warsLost, remote.warsLost),
    colorsUsed: Array.from(new Set<KingColorId>([...local.colorsUsed, ...remote.colorsUsed])),
    resolvedEpisodes: Array.from(new Set<string>([...local.resolvedEpisodes, ...remote.resolvedEpisodes])),
    gold: Math.max(local.gold, remote.gold),
    stone: Math.max(local.stone, remote.stone),
    food: Math.max(local.food, remote.food),
    fixedTownProblems: Array.from(new Set<string>([...local.fixedTownProblems, ...remote.fixedTownProblems])),
    miniGamesWon: Math.max(local.miniGamesWon, remote.miniGamesWon),
    historiesRead: Array.from(new Set<string>([...local.historiesRead, ...remote.historiesRead])),
    flewDragon: local.flewDragon || remote.flewDragon,
    nonChessSolved: Array.from(new Set<string>([...local.nonChessSolved, ...remote.nonChessSolved])),
    cavesExplored: Array.from(new Set<string>([...local.cavesExplored, ...remote.cavesExplored])),
    homecomingsSeen: Array.from(new Set<number>([...local.homecomingsSeen, ...remote.homecomingsSeen])),
  };
}

export function loadRealmState(accountKey?: string): RealmSaveState {
  try {
    if (accountKey) {
      const normalized = accountKey.toLowerCase().trim();
      const mapObj = JSON.parse(localStorage.getItem(REALM_STATE_BY_ACCOUNT_KEY) || '{}');
      if (mapObj && typeof mapObj === 'object' && mapObj[normalized]) {
        return sanitizeRealmState(mapObj[normalized]);
      }
      // One-time safe migration from legacy single-device key so existing player keeps progress
      const claimed = localStorage.getItem(REALM_LEGACY_CLAIMED_KEY);
      if (!claimed) {
        const legacyRaw = JSON.parse(localStorage.getItem(REALM_STATE_KEY) || 'null');
        if (legacyRaw && typeof legacyRaw === 'object') {
          const migrated = sanitizeRealmState(legacyRaw);
          if (!normalized.startsWith('guest_')) {
            mapObj[normalized] = migrated;
            localStorage.setItem(REALM_STATE_BY_ACCOUNT_KEY, JSON.stringify(mapObj));
            localStorage.setItem(REALM_LEGACY_CLAIMED_KEY, normalized);
          }
          return migrated;
        }
      }
      return getDefaultRealmState();
    }

    const raw = JSON.parse(localStorage.getItem(REALM_STATE_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      return sanitizeRealmState(raw);
    }
  } catch {
    // ignore
  }
  return getDefaultRealmState();
}

export function saveRealmState(state: RealmSaveState, accountKey?: string): void {
  try {
    if (accountKey) {
      const normalized = accountKey.toLowerCase().trim();
      const mapObj = JSON.parse(localStorage.getItem(REALM_STATE_BY_ACCOUNT_KEY) || '{}');
      mapObj[normalized] = state;
      localStorage.setItem(REALM_STATE_BY_ACCOUNT_KEY, JSON.stringify(mapObj));
      if (!localStorage.getItem(REALM_LEGACY_CLAIMED_KEY) && !normalized.startsWith('guest_')) {
        localStorage.setItem(REALM_LEGACY_CLAIMED_KEY, normalized);
      }
      return;
    }
    localStorage.setItem(REALM_STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}
