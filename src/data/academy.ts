export interface CoachProfile {
  key: 'daniel' | 'marcus' | 'maya' | 'elena';
  name: string;
  gender: 'male' | 'female';
  role: string;
  message: string;
  accent: 'emerald' | 'gold' | 'sapphire' | 'mint';
  pitch: number;
  rate: number;
}

export interface BoardLesson {
  title: string;
  fen: string;
  marks: string[];
  text: string;
  tip: string;
}

export interface LearnQuizQuestion {
  q: string;
  a: string[];
  correct: number;
  why: string;
}

export interface ThinkingScenario {
  id: string;
  title: string;
  prompt: string;
  options: { label: string; answer: string; tip: string; primary?: boolean }[];
}

export const COACHES: CoachProfile[] = [
  {
    key: 'daniel',
    name: 'Coach Daniel',
    gender: 'male',
    role: 'Beginner Fundamentals · Male Voice',
    message:
      'Welcome! Chess is simple when you learn one piece at a time. Start with the board setup, move your pawns to claim space in the center, and protect your king before you chase captures.',
    accent: 'emerald',
    pitch: 0.9,
    rate: 0.92,
  },
  {
    key: 'marcus',
    name: 'Coach Marcus',
    gender: 'male',
    role: 'Smart Habits & Defense · Male Voice',
    message:
      'Good chess is all about slowing down for three seconds before each move. Ask two easy questions: Is my king safe right now? And can my opponent capture anything for free?',
    accent: 'sapphire',
    pitch: 0.82,
    rate: 0.9,
  },
  {
    key: 'maya',
    name: 'Coach Maya',
    gender: 'female',
    role: 'Opening Ideas & Plans · Female Voice',
    message:
      'In the first ten moves, bring out your knights and bishops so every piece joins the game. Castle early to tuck your king behind safe pawns, and keep the center squares under watch.',
    accent: 'gold',
    pitch: 1.08,
    rate: 0.94,
  },
  {
    key: 'elena',
    name: 'Coach Elena',
    gender: 'female',
    role: 'Tactics & Checkmate · Female Voice',
    message:
      'Look for moves that force your opponent to react: checks, captures, and threats. A fork hits two pieces at once, and checkmate happens when the king is attacked with nowhere left to go.',
    accent: 'mint',
    pitch: 1.15,
    rate: 0.95,
  },
];

export const COACH_BOARD_LESSONS: BoardLesson[] = [
  {
    title: 'Step 1: Meet the chessboard',
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    marks: ['a1', 'h1', 'a8', 'h8'],
    text: 'A chessboard is an 8 by 8 grid with 64 squares. Always place a light square in the bottom-right corner near your right hand. White starts on rows 1 and 2; Black starts on rows 7 and 8.',
    tip: 'White on right: the bottom-right corner must be a light square.',
  },
  {
    title: 'Step 2: Where every piece starts',
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    marks: ['d1', 'e1', 'd8', 'e8', 'a2', 'h2'],
    text: 'Put your 8 pawns across the front row. On the back row, work from the corners inward: rook, knight, bishop. Place the queen on her own color square (light for White, dark for Black) and the king beside her.',
    tip: 'Remember: Queen on her own color.',
  },
  {
    title: 'Step 3: The Pawn',
    fen: '4k3/8/8/8/3P4/8/8/4K3 w - - 0 1',
    marks: ['d4', 'd5', 'c5', 'e5'],
    text: 'Pawns march straight forward one square at a time. On a pawn’s very first move, it may step forward two squares if both squares are empty. To capture an enemy piece, a pawn steps diagonally forward one square.',
    tip: 'Pawns walk straight, capture sideways.',
  },
  {
    title: 'Step 4: The Rook',
    fen: '4k3/8/8/8/3R4/8/8/4K3 w - - 0 1',
    marks: ['d4', 'd1', 'd2', 'd3', 'd5', 'd6', 'd7', 'd8', 'a4', 'b4', 'c4', 'e4', 'f4', 'g4', 'h4'],
    text: 'The rook glides up, down, left, or right in a straight line for as many empty squares as you want. It stops if another piece blocks the road.',
    tip: 'Think of a plus sign (+): forward, back, left, right.',
  },
  {
    title: 'Step 5: The Knight',
    fen: '4k3/8/8/8/3N4/8/8/4K3 w - - 0 1',
    marks: ['d4', 'b3', 'b5', 'c2', 'c6', 'e2', 'e6', 'f3', 'f5'],
    text: 'The knight hops in an L-shape: two squares in one direction, then one square to the side. It is the only piece allowed to jump right over other pieces.',
    tip: 'Two steps one way, one step to the side.',
  },
  {
    title: 'Step 6: The Bishop',
    fen: '4k3/8/8/8/3B4/8/8/4K3 w - - 0 1',
    marks: ['d4', 'a1', 'b2', 'c3', 'e5', 'f6', 'g7', 'h8', 'a7', 'b6', 'c5', 'e3', 'f2', 'g1'],
    text: 'The bishop slides diagonally across the board for as many empty squares as you want. Because it moves diagonally, it always stays on the same square color.',
    tip: 'Think of an X across the board.',
  },
  {
    title: 'Step 7: The Queen',
    fen: '4k3/8/8/8/3Q4/8/8/4K3 w - - 0 1',
    marks: [
      'd4', 'd1', 'd2', 'd3', 'd5', 'd6', 'd7', 'd8',
      'a4', 'b4', 'c4', 'e4', 'f4', 'g4', 'h4',
      'a1', 'b2', 'c3', 'e5', 'f6', 'g7', 'h8',
      'a7', 'b6', 'c5', 'e3', 'f2', 'g1',
    ],
    text: 'The queen is the strongest piece on the board. She combines the rook and bishop, so she can slide in straight lines or diagonals—any of 8 directions—until something gets in her way.',
    tip: 'Rook plus Bishop equals Queen.',
  },
  {
    title: 'Step 8: The King',
    fen: '4k3/8/8/8/3K4/8/8/8 w - - 0 1',
    marks: ['d4', 'c3', 'c4', 'c5', 'd3', 'd5', 'e3', 'e4', 'e5'],
    text: 'The king moves one square in any direction. He is the most important piece—you may never move your king onto a square attacked by the opponent.',
    tip: 'Keep your king safe above everything else.',
  },
  {
    title: 'Step 9: What "Check" means',
    fen: '4k3/8/8/8/8/8/8/4R1K1 b - - 0 1',
    marks: ['e8', 'e1'],
    text: 'When a piece attacks the enemy king, that is check. The player in check must deal with it right away in one of three ways: move the king, block the line, or capture the attacker.',
    tip: 'C-B-R: Capture it, Block it, or Run away.',
  },
  {
    title: 'Step 10: Castling made easy',
    fen: '4k3/8/8/8/8/8/8/4K2R w K - 0 1',
    marks: ['e1', 'f1', 'g1', 'h1'],
    text: 'Castling is a special one-turn move that protects your king and brings out a rook. Slide the king two squares toward the rook, then hop the rook to the square right next to the king. Neither piece can have moved before, and the path must be clear and safe.',
    tip: 'King moves two squares, rook hops beside it.',
  },
  {
    title: 'Step 11: Checkmate vs. Stalemate',
    fen: '7k/6Q1/5K2/8/8/8/8/8 b - - 0 1',
    marks: ['h8', 'g7', 'f6'],
    text: 'Checkmate means the king is in check and has no legal move to escape—you win! Stalemate means the player to move has no legal move at all, yet their king is NOT in check—that is a draw.',
    tip: 'Check + no escape = win. No check + no move = draw.',
  },
];

export const LEARN_QUIZ_QUESTIONS: LearnQuizQuestion[] = [
  {
    q: 'Which piece is the only one that can jump over other pieces?',
    a: ['Rook', 'Knight', 'Bishop', 'Queen'],
    correct: 1,
    why: 'The knight hops in an L-shape and can jump over both friendly and enemy pieces.',
  },
  {
    q: 'Where does each player place their queen at the start?',
    a: ['On her own color', 'Always on a light square', 'Next to the rook', 'In front of the pawns'],
    correct: 0,
    why: 'White queen starts on light d1; Black queen starts on dark d8.',
  },
  {
    q: 'How can you get out of check?',
    a: [
      'Ignore it and take a pawn',
      'Capture the attacker, block it, or move your king',
      'Wait one turn',
      'Castle out of check',
    ],
    correct: 1,
    why: 'You must answer check immediately by capturing, blocking, or moving the king.',
  },
  {
    q: 'Which direction does a pawn capture?',
    a: ['Straight ahead', 'Diagonally forward', 'Straight sideways', 'Backward'],
    correct: 1,
    why: 'Pawns march straight forward but capture one square diagonally forward.',
  },
  {
    q: 'What happens if a player has no legal move and is NOT in check?',
    a: ['They lose immediately', 'They get an extra turn', 'It is stalemate — a draw', 'They win'],
    correct: 2,
    why: 'No legal move with a safe king is called stalemate, which ends the game in a draw.',
  },
];

export const THINKING_SCENARIOS: ThinkingScenario[] = [
  {
    id: 'scenario-one',
    title: 'Your king is in check',
    prompt: 'What is the very first thing you should do?',
    options: [
      {
        label: 'Keep attacking',
        answer: 'Not allowed yet',
        tip: 'Chess rules require you to solve the check on your king before making any other move.',
      },
      {
        label: 'Stop the check',
        answer: 'Correct choice',
        tip: 'Check the three easy escapes: capture the attacker, block the line, or move your king to safety.',
        primary: true,
      },
    ],
  },
  {
    id: 'scenario-two',
    title: 'Your knight is under attack',
    prompt: 'What is the smart habit before moving?',
    options: [
      {
        label: 'Look for a safe square',
        answer: 'Smart move',
        tip: 'Move it somewhere protected, or see if defending it with another piece makes more sense.',
        primary: true,
      },
      {
        label: 'Ignore the threat',
        answer: 'Risky choice',
        tip: 'Leaving pieces undefended lets your opponent win material for free.',
      },
    ],
  },
  {
    id: 'scenario-three',
    title: 'First 5 moves of the game',
    prompt: 'Which plan helps beginners the most?',
    options: [
      {
        label: 'Develop knights, bishops & castle',
        answer: 'Strong opening plan',
        tip: 'Bringing pieces toward the center and castling keeps your king safe while building an attack.',
        primary: true,
      },
      {
        label: 'Move the queen everywhere early',
        answer: 'Too early',
        tip: 'An early queen gets chased around by smaller pieces and wastes valuable turns.',
      },
    ],
  },
  {
    id: 'scenario-four',
    title: 'Opponent king has no moves',
    prompt: 'If the king is NOT in check, what is the result?',
    options: [
      {
        label: 'Stalemate (Draw)',
        answer: 'Exactly right',
        tip: 'Remember: checkmate needs check. Without check, it is a draw.',
        primary: true,
      },
      {
        label: 'Checkmate (Win)',
        answer: 'Not quite',
        tip: 'Always double-check whether the opponent king is actually being attacked before trapping it.',
      },
    ],
  },
];
