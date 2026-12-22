import { Chess, Color, Move, PieceSymbol } from 'chess.js';

export type BotDifficulty = 'mansion' | 'museum' | 'vault';

export interface BotMeta {
  id: BotDifficulty;
  name: string;
  subtitle: string;
  themeClass: string;
  depth: number;
  noise: number;
}

export const BOT_LEVELS: Record<BotDifficulty, BotMeta> = {
  mansion: {
    id: 'mansion',
    name: 'Mansion Guard',
    subtitle: 'Easy • Relaxed tactics',
    themeClass: 'theme-mansion',
    depth: 1,
    noise: 90,
  },
  museum: {
    id: 'museum',
    name: 'Museum Tactician',
    subtitle: 'Medium • Sharp forks & pins',
    themeClass: 'theme-museum',
    depth: 2,
    noise: 24,
  },
  vault: {
    id: 'vault',
    name: 'Vault Master',
    subtitle: 'Hard • Deep tactical calculation',
    themeClass: 'theme-vault',
    depth: 3,
    noise: 6,
  },
};

const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-square tables from White's perspective (rank 8 at index 0, rank 1 at index 7)
const PAWN_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5, 5, 10, 26, 26, 10, 5, 5],
  [0, 0, 0, 22, 22, 0, 0, 0],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [5, 10, 10, -20, -20, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const KNIGHT_PST = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-30, 0, 10, 15, 15, 10, 0, -30],
  [-30, 5, 15, 20, 20, 15, 5, -30],
  [-30, 0, 15, 20, 20, 15, 0, -30],
  [-30, 5, 10, 15, 15, 10, 5, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const BISHOP_PST = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 6, 10, 10, 6, 0, -10],
  [-10, 5, 5, 10, 10, 5, 5, -10],
  [-10, 0, 10, 10, 10, 10, 0, -10],
  [-10, 10, 10, 10, 10, 10, 10, -10],
  [-10, 5, 0, 0, 0, 0, 5, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

const ROOK_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [5, 10, 10, 10, 10, 10, 10, 5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [0, 0, 0, 6, 6, 0, 0, 0],
];

const QUEEN_PST = [
  [-20, -10, -10, -5, -5, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 5, 5, 5, 0, -10],
  [-5, 0, 5, 5, 5, 5, 0, -5],
  [0, 0, 5, 5, 5, 5, 0, -5],
  [-10, 5, 5, 5, 5, 5, 0, -10],
  [-10, 0, 5, 0, 0, 0, 0, -10],
  [-20, -10, -10, -5, -5, -10, -10, -20],
];

const KING_MID_PST = [
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-20, -30, -30, -40, -40, -30, -30, -20],
  [-10, -20, -20, -20, -20, -20, -20, -10],
  [20, 20, 0, 0, 0, 0, 20, 20],
  [20, 30, 10, 0, 0, 10, 30, 20],
];

function getPstBonus(type: PieceSymbol, color: Color, row: number, col: number): number {
  const r = color === 'w' ? row : 7 - row;
  switch (type) {
    case 'p':
      return PAWN_PST[r][col];
    case 'n':
      return KNIGHT_PST[r][col];
    case 'b':
      return BISHOP_PST[r][col];
    case 'r':
      return ROOK_PST[r][col];
    case 'q':
      return QUEEN_PST[r][col];
    case 'k':
      return KING_MID_PST[r][col];
  }
}

/**
 * Evaluates the board from White's perspective (+ = Ice-Silver better, - = Crimson-Obsidian better).
 */
export function evaluateBoard(chess: Chess): number {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -100000 : 100000;
  }
  if (chess.isDraw() || chess.isStalemate() || chess.isThreefoldRepetition()) {
    return 0;
  }

  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (!sq) continue;
      const val = PIECE_VALUES[sq.type] + getPstBonus(sq.type, sq.color, r, c);
      score += sq.color === 'w' ? val : -val;
    }
  }
  return score;
}

function moveOrderScore(move: Move): number {
  let s = 0;
  if (move.captured) {
    s += 10 * PIECE_VALUES[move.captured] - PIECE_VALUES[move.piece];
  }
  if (move.promotion) {
    s += PIECE_VALUES[move.promotion];
  }
  if (move.san.includes('+')) {
    s += 60;
  }
  if (move.san.includes('#')) {
    s += 50000;
  }
  return s;
}

function alphaBeta(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizingWhite: boolean
): number {
  if (depth === 0 || chess.isGameOver()) {
    const raw = evaluateBoard(chess);
    // Prefer faster mates
    if (raw > 90000) return raw + depth * 100;
    if (raw < -90000) return raw - depth * 100;
    return raw;
  }

  const moves = chess.moves({ verbose: true });
  moves.sort((a, b) => moveOrderScore(b) - moveOrderScore(a));

  if (maximizingWhite) {
    let best = -Infinity;
    for (const m of moves) {
      chess.move(m);
      const val = alphaBeta(chess, depth - 1, alpha, beta, false);
      chess.undo();
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const m of moves) {
      chess.move(m);
      const val = alphaBeta(chess, depth - 1, alpha, beta, true);
      chess.undo();
      if (val < best) best = val;
      if (best < beta) beta = best;
      if (beta <= alpha) break;
    }
    return best;
  }
}

export interface BotMoveChoice {
  from: string;
  to: string;
  promotion?: PieceSymbol;
  san: string;
}

/**
 * Picks a legal move for the current side to move at the requested Vault Bot level.
 */
export function pickBotMove(fen: string, difficulty: BotDifficulty): BotMoveChoice | null {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return null;

  // Immediate checkmate check so even Easy bots don't pass up a mate-in-1
  for (const m of moves) {
    if (m.san.endsWith('#')) {
      return { from: m.from, to: m.to, promotion: m.promotion, san: m.san };
    }
  }

  const meta = BOT_LEVELS[difficulty];
  const isWhite = chess.turn() === 'w';
  moves.sort((a, b) => moveOrderScore(b) - moveOrderScore(a));

  let bestMove = moves[0];
  let bestScore = isWhite ? -Infinity : Infinity;

  for (const m of moves) {
    chess.move(m);
    const baseScore = alphaBeta(
      chess,
      Math.max(0, meta.depth - 1),
      -Infinity,
      Infinity,
      !isWhite
    );
    chess.undo();

    // Add tiny controlled noise for variety (larger on Mansion Guard)
    const jitter = (Math.random() * 2 - 1) * meta.noise;
    const score = baseScore + jitter;

    if (isWhite ? score > bestScore : score < bestScore) {
      bestScore = score;
      bestMove = m;
    }
  }

  return {
    from: bestMove.from,
    to: bestMove.to,
    promotion: bestMove.promotion,
    san: bestMove.san,
  };
}

export interface CaptureSummary {
  /** Pieces captured BY White (these are Black pieces) */
  capturedByWhite: PieceSymbol[];
  /** Pieces captured BY Black (these are White pieces) */
  capturedByBlack: PieceSymbol[];
  /** Positive means White leads in material; negative means Black leads */
  materialDiff: number;
}

const START_COUNTS: Record<Exclude<PieceSymbol, 'k'>, number> = {
  q: 1,
  r: 2,
  b: 2,
  n: 2,
  p: 8,
};

const DISPLAY_ORDER: Exclude<PieceSymbol, 'k'>[] = ['q', 'r', 'b', 'n', 'p'];
const SIMPLE_VAL: Record<Exclude<PieceSymbol, 'k'>, number> = {
  q: 9,
  r: 5,
  b: 3,
  n: 3,
  p: 1,
};

/**
 * Computes captured pieces and material balance directly from any FEN position.
 */
export function computeMaterialAndCaptures(fen: string): CaptureSummary {
  const chess = new Chess(fen);
  const onBoard: Record<Color, Record<Exclude<PieceSymbol, 'k'>, number>> = {
    w: { q: 0, r: 0, b: 0, n: 0, p: 0 },
    b: { q: 0, r: 0, b: 0, n: 0, p: 0 },
  };

  for (const row of chess.board()) {
    for (const sq of row) {
      if (!sq || sq.type === 'k') continue;
      onBoard[sq.color][sq.type] += 1;
    }
  }

  const capturedByWhite: PieceSymbol[] = [];
  const capturedByBlack: PieceSymbol[] = [];
  let whitePts = 0;
  let blackPts = 0;

  for (const type of DISPLAY_ORDER) {
    whitePts += onBoard.w[type] * SIMPLE_VAL[type];
    blackPts += onBoard.b[type] * SIMPLE_VAL[type];

    const missingBlack = Math.max(0, START_COUNTS[type] - onBoard.b[type]);
    for (let i = 0; i < missingBlack; i++) capturedByWhite.push(type);

    const missingWhite = Math.max(0, START_COUNTS[type] - onBoard.w[type]);
    for (let i = 0; i < missingWhite; i++) capturedByBlack.push(type);
  }

  return {
    capturedByWhite,
    capturedByBlack,
    materialDiff: whitePts - blackPts,
  };
}
