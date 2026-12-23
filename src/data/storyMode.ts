export type StoryChapterId = 'pawn' | 'knight' | 'bishop' | 'rook' | 'queen' | 'king';

export interface StoryBeat {
  speaker: string;
  line: string;
}

export interface StoryMove {
  from: string;
  to: string;
  promotion?: 'q' | 'r' | 'b' | 'n';
}

export interface StoryMission {
  id: number;
  chapterId: StoryChapterId;
  chapterOrder: number;
  title: string;
  goalLabel: string;
  fen: string;
  validMoves: StoryMove[];
  needsPromotion?: boolean;
  storyBeats: StoryBeat[];
  victoryLine: string;
  hint: string;
  solutionNote: string;
}

export interface StoryChapter {
  id: StoryChapterId;
  number: number;
  pieceName: string;
  glyph: string;
  heroName: string;
  title: string;
  tagline: string;
  image: string;
  accentHex: string;
  introSummary: string;
  voiceGender: 'male' | 'female';
}

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'pawn',
    number: 1,
    pieceName: 'Pawn',
    glyph: '♙',
    heroName: 'Pip',
    title: 'Small Steps, Big Dream',
    tagline: 'The smallest piece holds the biggest secret.',
    image: '/src/assets/images/story_pawn_dawn_1798036982905.jpg',
    accentHex: '#c9a45c',
    introSummary:
      'Every morning, Pip watched knights soar and rooks thunder past. Everyone told him pawns only march forward — nobody mentioned what happens at the final square.',
    voiceGender: 'male',
  },
  {
    id: 'knight',
    number: 2,
    pieceName: 'Knight',
    glyph: '♘',
    heroName: 'Gallant',
    title: 'Over the Courtyard Wall',
    tagline: 'When straight roads close, take the L-shaped leap.',
    image: '/src/assets/images/story_knight_rooftops_1798036983013.jpg',
    accentHex: '#7cb8eb',
    introSummary:
      'Gallant never walked in a straight line — which made him terrible at parades, and unstoppable at surprising the twilight kingdom.',
    voiceGender: 'male',
  },
  {
    id: 'bishop',
    number: 3,
    pieceName: 'Bishop',
    glyph: '♗',
    heroName: 'Sora',
    title: 'Keeper of the Diagonal Light',
    tagline: 'Some paths only appear when you look sideways.',
    image: '/src/assets/images/story_bishop_cathedral_1798036983647.jpg',
    accentHex: '#6ee7b7',
    introSummary:
      'Inside the emerald glass conservatory, Sora spots slanted shafts of sunlight that slip past every wall on the board.',
    voiceGender: 'female',
  },
  {
    id: 'rook',
    number: 4,
    pieceName: 'Rook',
    glyph: '♖',
    heroName: 'Bastion',
    title: 'Guardian of the Straight Road',
    tagline: 'Steady patience breaks open the tallest gate.',
    image: '/src/assets/images/story_rook_citadel_1798036984244.jpg',
    accentHex: '#e6cd8d',
    introSummary:
      'Bastion doesn’t boast or sprint. He clears one open highway, stands tall beside his friends, and waits for the exact right moment to roll forward.',
    voiceGender: 'male',
  },
  {
    id: 'queen',
    number: 5,
    pieceName: 'Queen',
    glyph: '♕',
    heroName: 'Aurora',
    title: 'Under the Starlit Balcony',
    tagline: 'Courage learned from every friend along the way.',
    image: '/src/assets/images/story_queen_observatory_1798036984865.jpg',
    accentHex: '#7cb8eb',
    introSummary:
      'Aurora moves straight like Bastion and diagonally like Sora — yet she knows even the brightest star shines stronger with loyal allies.',
    voiceGender: 'female',
  },
  {
    id: 'king',
    number: 6,
    pieceName: 'King',
    glyph: '♔',
    heroName: 'Alder',
    title: 'The Crown Worth Protecting',
    tagline: 'A true leader steps calmly when everyone unites.',
    image: '/src/assets/images/story_king_thronehall_1798036985005.jpg',
    accentHex: '#e6cd8d',
    introSummary:
      'When morning reaches the grand hall, Alder steps into the light — bringing all six heroes together for one unforgettable finale.',
    voiceGender: 'male',
  },
];

export const STORY_MISSIONS: StoryMission[] = [
  // ==================== CHAPTER 1: PAWN (PIP) ====================
  {
    id: 1,
    chapterId: 'pawn',
    chapterOrder: 1,
    title: 'First Brave Capture',
    goalLabel: 'Capture the guarding pawn on d5',
    fen: '4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1',
    validMoves: [{ from: 'e4', to: 'd5' }],
    storyBeats: [
      { speaker: 'Pip', line: 'Uh oh — a rival pawn is holding the bridge right next to me!' },
      { speaker: 'Alder', line: 'Remember the pawn’s secret, Pip. You march straight, but you strike sideways.' },
      { speaker: 'Pip', line: 'Sideways, huh? Deep breath… here goes nothing!' },
    ],
    victoryLine: 'One crisp diagonal step cleared the road. The whole sunlit terrace cheered for Pip.',
    hint: 'Click Pip on e4, then capture diagonally on d5.',
    solutionNote: 'Pawns move straight ahead, but capture one square diagonally forward (exd5).',
  },
  {
    id: 2,
    chapterId: 'pawn',
    chapterOrder: 2,
    title: 'Across the Final Line',
    goalLabel: 'Promote Pip on e8 to a Queen',
    fen: '6k1/4P3/8/8/8/8/8/4K3 w - - 0 1',
    validMoves: [{ from: 'e7', to: 'e8', promotion: 'q' }],
    needsPromotion: true,
    storyBeats: [
      { speaker: 'Pip', line: 'I actually made it to the seventh row! My little boots are shaking.' },
      { speaker: 'Aurora', line: 'One more step, Pip. Any pawn who reaches the far edge earns a brand-new crown.' },
      { speaker: 'Pip', line: 'Wait… I can become a Queen?! Watch me shine!' },
    ],
    victoryLine: 'Golden light burst across the eighth rank — humble Pip rose as a shining Queen!',
    hint: 'Move the pawn from e7 to e8 and pick the Queen.',
    solutionNote: 'Reaching the 8th rank promotes a pawn into a Queen (e8=Q+).',
  },
  {
    id: 3,
    chapterId: 'pawn',
    chapterOrder: 3,
    title: 'The Little Hero’s Mate',
    goalLabel: 'Deliver checkmate with Pip on g7',
    fen: '6bk/4R1r1/5P2/8/8/8/8/4K2R w - - 0 1',
    validMoves: [{ from: 'f6', to: 'g7' }],
    storyBeats: [
      { speaker: 'Bastion', line: 'I’ll guard the seventh row and seal the h-file so the King has nowhere to slip!' },
      { speaker: 'Pip', line: 'Me? Finishing a real checkmate? With one little sideways hop?' },
      { speaker: 'Alder', line: 'Go ahead, little hero. Capture on g7 and make history.' },
    ],
    victoryLine: 'Checkmate! The crowd couldn’t believe a single pawn sealed the dawn victory.',
    hint: 'Capture the Rook on g7 with your pawn on f6.',
    solutionNote: 'fxg7# is defended by the Rook on e7 while the Rook on h1 cuts off the h-file.',
  },

  // ==================== CHAPTER 2: KNIGHT (GALLANT) ====================
  {
    id: 4,
    chapterId: 'knight',
    chapterOrder: 1,
    title: 'Over the Garden Wall',
    goalLabel: 'Fork the King and Rook with one leap',
    fen: 'r3k3/8/8/3N4/8/8/8/4K3 w - - 0 1',
    validMoves: [{ from: 'd5', to: 'c7' }],
    storyBeats: [
      { speaker: 'Gallant', line: 'See that rook guarding the far corner? Nobody thinks I can cause trouble from here.' },
      { speaker: 'Sora', line: 'You’re the only piece who can jump in an L-shape and hit both targets at once!' },
      { speaker: 'Gallant', line: 'Watch this rooftop landing… c7!' },
    ],
    victoryLine: 'One nimble leap hit both the King and the Rook at the exact same moment!',
    hint: 'Jump the knight from d5 to c7 to attack both e8 and a8.',
    solutionNote: 'Nc7+ is a classic fork — the King must move, leaving the Rook on a8 ready to win.',
  },
  {
    id: 5,
    chapterId: 'knight',
    chapterOrder: 2,
    title: 'Royal Fork at Midnight',
    goalLabel: 'Fork the Black King and Queen',
    fen: '4k3/8/q7/3N4/8/8/8/4K3 w - - 0 1',
    validMoves: [{ from: 'd5', to: 'c7' }],
    storyBeats: [
      { speaker: 'Gallant', line: 'Whoa — the Black King is on e8 and the Queen is resting right on a6.' },
      { speaker: 'Pip', line: 'How can one horse possibly surprise both of them at once?' },
      { speaker: 'Gallant', line: 'By landing right between them where nobody expects a shadow!' },
    ],
    victoryLine: 'The famous royal fork! Even the moonlight seemed to cheer for Gallant.',
    hint: 'Leap the knight from d5 to c7 to fork e8 and a6.',
    solutionNote: 'Nc7+ attacks the King and Queen simultaneously — the most thrilling trick in chess.',
  },
  {
    id: 6,
    chapterId: 'knight',
    chapterOrder: 3,
    title: 'The Smothered Surprise',
    goalLabel: 'Deliver smothered checkmate in one move',
    fen: '6rk/6pp/7N/8/8/8/8/4K3 w - - 0 1',
    validMoves: [{ from: 'h6', to: 'f7' }],
    storyBeats: [
      { speaker: 'Gallant', line: 'Look at that fortress corner — his own rook and pawns hugged the King too tightly!' },
      { speaker: 'Bastion', line: 'No straight piece could ever squeeze past that wall.' },
      { speaker: 'Gallant', line: 'Good thing I don’t use doors!' },
    ],
    victoryLine: 'Pure chess magic — a lone knight leaped straight over the wall for smothered checkmate!',
    hint: 'Jump the knight from h6 to f7 to check the boxed-in King.',
    solutionNote: 'Nf7# traps the King completely behind its own pieces with zero escape squares.',
  },

  // ==================== CHAPTER 3: BISHOP (SORA) ====================
  {
    id: 7,
    chapterId: 'bishop',
    chapterOrder: 1,
    title: 'The Hidden Sunbeam',
    goalLabel: 'Deliver diagonal checkmate on g7',
    fen: '6nk/4R1p1/6K1/8/8/2B5/8/8 w - - 0 1',
    validMoves: [{ from: 'c3', to: 'g7' }],
    storyBeats: [
      { speaker: 'Sora', line: 'Sunlight doesn’t bend around corners — it slices cleanly across matching tiles.' },
      { speaker: 'Gallant', line: 'Wait… I only see a pawn sitting in the corner!' },
      { speaker: 'Sora', line: 'Watch what happens when I follow the dark diagonal.' },
    ],
    victoryLine: 'Golden glass light swept across the conservatory straight onto g7 — checkmate!',
    hint: 'Slide Sora from c3 to capture the pawn on g7.',
    solutionNote: 'Bxg7# is guarded by Alder on g6 while the Rook on e7 cuts off the escape rank.',
  },
  {
    id: 8,
    chapterId: 'bishop',
    chapterOrder: 2,
    title: 'Capture the Corner Rook',
    goalLabel: 'Sweep across the board to capture a8',
    fen: 'r5k1/8/8/8/4B3/8/8/6K1 w - - 0 1',
    validMoves: [{ from: 'e4', to: 'a8' }],
    storyBeats: [
      { speaker: 'Sora', line: 'A quiet observer spots treasures waiting five squares away.' },
      { speaker: 'Pip', line: 'Hold on… is that corner Rook really unguarded?' },
      { speaker: 'Sora', line: 'All the way from e4 to a8 in a single blink.' },
    ],
    victoryLine: 'Clean and effortless — Sora glided across the emerald diagonal to claim the corner rook!',
    hint: 'Slide the bishop diagonally from e4 all the way to a8.',
    solutionNote: 'Bishops dominate long open diagonals from one side of the board to the other (Bxa8).',
  },
  {
    id: 9,
    chapterId: 'bishop',
    chapterOrder: 3,
    title: 'Twin Beams of Light',
    goalLabel: 'Checkmate with the Bishop pair',
    fen: '7k/8/4B1K1/8/8/8/1B6/8 w - - 0 1',
    validMoves: [{ from: 'b2', to: 'd4' }, { from: 'b2', to: 'e5' }, { from: 'b2', to: 'f6' }],
    storyBeats: [
      { speaker: 'Sora', line: 'One bishop owns the light squares. Her twin owns the dark squares.' },
      { speaker: 'Aurora', line: 'Together, nowhere in the entire hall stays safe.' },
      { speaker: 'Sora', line: 'Cross the beams!' },
    ],
    victoryLine: 'Both stained-glass beams crossed at once — a breathtaking twin-bishop checkmate!',
    hint: 'Move the dark-square bishop on b2 onto the long diagonal toward h8.',
    solutionNote: 'Moving the dark-square bishop up the a1–h8 diagonal delivers mate while the light-square bishop seals g8.',
  },

  // ==================== CHAPTER 4: ROOK (BASTION) ====================
  {
    id: 10,
    chapterId: 'rook',
    chapterOrder: 1,
    title: 'Open the Highway',
    goalLabel: 'Deliver a classic Back-Rank Checkmate',
    fen: '6k1/5ppp/8/8/8/8/8/4R1K1 w - - 0 1',
    validMoves: [{ from: 'e1', to: 'e8' }],
    storyBeats: [
      { speaker: 'Bastion', line: 'Those three pawns think they built a cozy wall around their King.' },
      { speaker: 'Sora', line: 'Actually… they locked the exit door from the inside!' },
      { speaker: 'Bastion', line: 'Straight ahead to the eighth rank. Clearing the highway.' },
    ],
    victoryLine: 'Thunder echoed down the straight stone road — Bastion sealed a textbook Back-Rank Mate!',
    hint: 'Slide the rook from e1 straight up to e8.',
    solutionNote: 'When pawns block their own King’s escape, a single rook on the back rank seals checkmate (Re8#).',
  },
  {
    id: 11,
    chapterId: 'rook',
    chapterOrder: 2,
    title: 'Side by Side',
    goalLabel: 'Complete the Ladder Checkmate',
    fen: '3k4/R7/1R6/8/8/8/8/6K1 w - - 0 1',
    validMoves: [{ from: 'b6', to: 'b8' }],
    storyBeats: [
      { speaker: 'Bastion', line: 'One rook guards the seventh step so the King can’t run downward.' },
      { speaker: 'Pip', line: 'And the second rook rolls right over the top!' },
      { speaker: 'Bastion', line: 'Step by step. Teamwork wins every time.' },
    ],
    victoryLine: 'Click — clack! The two rooks worked like clockwork for a spotless Ladder Checkmate!',
    hint: 'Move the b6 rook straight up to b8.',
    solutionNote: 'Two rooks team up on neighboring ranks to finish the King on the edge (Rb8#).',
  },
  {
    id: 12,
    chapterId: 'rook',
    chapterOrder: 3,
    title: 'The Royal Swap',
    goalLabel: 'Castle kingside to protect the King',
    fen: '4k3/8/8/8/8/8/5PPP/4K2R w K - 0 1',
    validMoves: [{ from: 'e1', to: 'g1' }],
    storyBeats: [
      { speaker: 'Alder', line: 'The middle of the valley feels windy tonight, Bastion.' },
      { speaker: 'Bastion', line: 'Ready for our favorite trick, Your Majesty? Two pieces moving in a single turn.' },
      { speaker: 'Alder', line: 'Let’s trade places — castle kingside!' },
    ],
    victoryLine: 'Whoosh! Alder slipped behind his warm pawn shield while Bastion took center guard.',
    hint: 'Click the King on e1, then click g1 to castle kingside.',
    solutionNote: 'Castling (O-O) tucks the King safely into the corner and brings the Rook right into play.',
  },

  // ==================== CHAPTER 5: QUEEN (AURORA) ====================
  {
    id: 13,
    chapterId: 'queen',
    chapterOrder: 1,
    title: 'Starlight Diagonal',
    goalLabel: 'Deliver checkmate on f7',
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    validMoves: [{ from: 'h5', to: 'f7' }],
    storyBeats: [
      { speaker: 'Aurora', line: 'Sora’s bishop and I are both gazing straight at that sleepy square on f7.' },
      { speaker: 'Pip', line: 'Wait — that’s the most famous surprise in chess!' },
      { speaker: 'Aurora', line: 'One graceful glide from h5 to f7.' },
    ],
    victoryLine: 'Brilliant! Sora guarded Aurora from afar while the Queen finished the duel in classic style.',
    hint: 'Move the Queen from h5 to capture on f7.',
    solutionNote: 'Qxf7# (Scholar’s Mate) works because the bishop on c4 defends the Queen on f7.',
  },
  {
    id: 14,
    chapterId: 'queen',
    chapterOrder: 2,
    title: 'Harmony in the Courtyard',
    goalLabel: 'Team up with Gallant for mate in one',
    fen: '6k1/5ppp/6N1/8/8/4Q3/8/6K1 w - - 0 1',
    validMoves: [{ from: 'e3', to: 'e8' }],
    storyBeats: [
      { speaker: 'Aurora', line: 'Even the strongest piece shouldn’t do everything alone.' },
      { speaker: 'Gallant', line: 'I’ll guard the front door from g6 — go take the crown!' },
      { speaker: 'Aurora', line: 'Together on three.' },
    ],
    victoryLine: 'Queen and Knight harmony — one smooth glide straight into checkmate!',
    hint: 'Slide the Queen from e3 straight up to e8.',
    solutionNote: 'Qe8# is unstoppable while the Knight on g6 prevents the King from escaping to h8 or f8.',
  },
  {
    id: 15,
    chapterId: 'queen',
    chapterOrder: 3,
    title: 'All Eight Directions',
    goalLabel: 'Checkmate the King across the hall',
    fen: '3k4/8/3K4/8/8/8/8/Q7 w - - 0 1',
    validMoves: [{ from: 'a1', to: 'a8' }],
    storyBeats: [
      { speaker: 'Alder', line: 'I’m holding the squares right in front of him, Aurora.' },
      { speaker: 'Aurora', line: 'And I’ll sweep all the way to the top row.' },
      { speaker: 'Alder', line: 'Show them how the starlit balcony shines.' },
    ],
    victoryLine: 'Straight up the open hall — Aurora and Alder sealed a textbook royal finish!',
    hint: 'Glide the Queen from a1 straight up to a8.',
    solutionNote: 'Qa8# traps the King along the top edge while the White King on d6 blocks every escape.',
  },

  // ==================== CHAPTER 6: KING (ALDER) ====================
  {
    id: 16,
    chapterId: 'king',
    chapterOrder: 1,
    title: 'Step to Calm Water',
    goalLabel: 'Find the one safe escape square',
    fen: '4k3/3r4/8/8/8/5b2/8/4K2r w - - 0 1',
    validMoves: [{ from: 'e1', to: 'f2' }],
    storyBeats: [
      { speaker: 'Alder', line: 'A good king doesn’t panic when trouble arrives.' },
      { speaker: 'Bastion', line: 'Easy, Your Majesty — every square looks covered except one!' },
      { speaker: 'Alder', line: 'One calm step forward saves the whole kingdom.' },
    ],
    victoryLine: 'Steady nerves saved the day — Alder found the single safe square on the entire board!',
    hint: 'Look at which square beside e1 is NOT covered by the rooks or bishop.',
    solutionNote: 'Kf2 is the only legal escape out of check from the Rook on h1.',
  },
  {
    id: 17,
    chapterId: 'king',
    chapterOrder: 2,
    title: 'The Escort Home',
    goalLabel: 'Step beside Pip to guard his path',
    fen: '8/4k3/8/4P3/4K3/8/8/8 w - - 0 1',
    validMoves: [{ from: 'e4', to: 'd5' }, { from: 'e4', to: 'f5' }],
    storyBeats: [
      { speaker: 'Pip', line: 'The enemy King is right in front of me! Should I rush ahead?' },
      { speaker: 'Alder', line: 'No, my friend. Stand right behind me — kings lead pawns home.' },
      { speaker: 'Pip', line: 'We’ve come a long way since that first sunrise.' },
    ],
    victoryLine: 'Shoulder to shoulder! Alder stepped ahead to clear Pip’s royal road.',
    hint: 'Step the White King forward to d5 or f5 to lead the pawn.',
    solutionNote: 'In endgames, your King leads from the front to escort pawns safely to promotion.',
  },
  {
    id: 18,
    chapterId: 'king',
    chapterOrder: 3,
    title: 'The Grand Finale',
    goalLabel: 'Unite the kingdom for the final checkmate',
    fen: '6rk/5N1p/6p1/8/8/8/5Q2/6K1 w - - 0 1',
    validMoves: [{ from: 'f2', to: 'f6' }],
    storyBeats: [
      { speaker: 'Pip', line: 'Every single friend is here — from the smallest pawn to the royal crown.' },
      { speaker: 'Gallant', line: 'Look at the light pouring through the grand hall!' },
      { speaker: 'Alder', line: 'Take the final move together — and remember why every square matters.' },
    ],
    victoryLine:
      'Victory! Golden morning filled the grand hall as all six pieces cheered together. You completed Chronicles of the Sixty-Four!',
    hint: 'Glide the Queen from f2 up to f6 to deliver checkmate.',
    solutionNote: 'Qf6# seals the corner cleanly — proving that when every piece works together, chess becomes unforgettable.',
  },
];
