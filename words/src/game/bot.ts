import {
  BoardMap,
  coordKey,
  evaluatePlacement,
  getPointsForTile,
  parseCoordKey,
  PendingTile,
} from './board';

export type WordsBotDifficulty = 'mansion' | 'museum' | 'vault';

export interface WordsBotMeta {
  id: WordsBotDifficulty;
  name: string;
  subtitle: string;
  themeClass: 'theme-mansion' | 'theme-museum' | 'theme-vault';
}

export const WORDS_BOT_LEVELS: Record<WordsBotDifficulty, WordsBotMeta> = {
  mansion: {
    id: 'mansion',
    name: 'Mansion Scribe',
    subtitle: 'Easy • Casual 2–4 letter words',
    themeClass: 'theme-mansion',
  },
  museum: {
    id: 'museum',
    name: 'Museum Curator',
    subtitle: 'Medium • Clever cross-words',
    themeClass: 'theme-museum',
  },
  vault: {
    id: 'vault',
    name: 'Vault Lexicon',
    subtitle: 'Hard • High-scoring bonus hunter',
    themeClass: 'theme-vault',
  },
};

export interface BotWordMove {
  placements: PendingTile[];
  words: string[];
  score: number;
}

function buildRackCounts(rack: string[]): { counts: Map<string, number>; blanks: number } {
  const counts = new Map<string, number>();
  let blanks = 0;
  for (const ch of rack) {
    if (ch === '?') blanks += 1;
    else counts.set(ch, (counts.get(ch) || 0) + 1);
  }
  return { counts, blanks };
}

/**
 * Checks if `word` can be formed using `rack` letters plus optional fixed letters
 * already present on the board at specific offsets. Returns concrete rack indices if yes.
 */
function matchWordOnLine(
  word: string,
  startX: number,
  startY: number,
  dx: number,
  dy: number,
  board: BoardMap,
  rack: string[]
): PendingTile[] | null {
  // Ensure cells immediately before and after the word are empty
  if (board[coordKey(startX - dx, startY - dy)]) return null;
  if (board[coordKey(startX + dx * word.length, startY + dy * word.length)]) return null;

  const usedRack = new Array<boolean>(rack.length).fill(false);
  const placements: PendingTile[] = [];
  let touchesBoard = false;

  for (let i = 0; i < word.length; i++) {
    const x = startX + dx * i;
    const y = startY + dy * i;
    const key = coordKey(x, y);
    const existing = board[key];
    const targetLetter = word[i];

    if (existing) {
      if (existing.letter.toUpperCase() !== targetLetter) return null;
      touchesBoard = true;
      continue;
    }

    // Try exact letter in rack first, then blank '?'
    let idx = -1;
    let isBlank = false;
    for (let r = 0; r < rack.length; r++) {
      if (!usedRack[r] && rack[r] === targetLetter) {
        idx = r;
        break;
      }
    }
    if (idx === -1) {
      for (let r = 0; r < rack.length; r++) {
        if (!usedRack[r] && rack[r] === '?') {
          idx = r;
          isBlank = true;
          break;
        }
      }
    }
    if (idx === -1) return null;

    usedRack[idx] = true;
    placements.push({
      x,
      y,
      rackIndex: idx,
      letter: targetLetter,
      isBlank,
      points: getPointsForTile(targetLetter, isBlank),
    });

    if (
      board[coordKey(x - 1, y)] ||
      board[coordKey(x + 1, y)] ||
      board[coordKey(x, y - 1)] ||
      board[coordKey(x, y + 1)]
    ) {
      touchesBoard = true;
    }
  }

  if (placements.length === 0) return null;
  if (Object.keys(board).length > 0 && !touchesBoard) return null;
  return placements;
}

/**
 * Finds a legal English word move on the infinite board for Vault Bot.
 * Runs quickly (<200ms) by pre-filtering dictionary words against rack + anchor letters.
 */
export function pickBotWordMove(
  board: BoardMap,
  rack: string[],
  dict: Set<string>,
  difficulty: WordsBotDifficulty
): BotWordMove | null {
  if (rack.length === 0 || dict.size === 0) return null;

  const { counts: rackCounts, blanks } = buildRackCounts(rack);
  const boardKeys = Object.keys(board);
  const maxLen = difficulty === 'mansion' ? 5 : 8;
  const candidates: BotWordMove[] = [];
  const startedAt = Date.now();
  const timeBudgetMs = difficulty === 'vault' ? 240 : 140;

  // Case 1: Empty board — play through (0, 0)
  if (boardKeys.length === 0) {
    for (const word of dict) {
      if (word.length < 2 || word.length > Math.min(maxLen, rack.length)) continue;
      // Fast letter-bag feasibility check
      let missing = 0;
      const temp = new Map<string, number>();
      for (let i = 0; i < word.length; i++) {
        const ch = word[i];
        const used = (temp.get(ch) || 0) + 1;
        temp.set(ch, used);
        if (used > (rackCounts.get(ch) || 0)) {
          missing += 1;
          if (missing > blanks) break;
        }
      }
      if (missing > blanks) continue;

      const startX = -Math.floor(word.length / 2);
      const placements = matchWordOnLine(word, startX, 0, 1, 0, board, rack);
      if (!placements) continue;
      const evalRes = evaluatePlacement(board, placements, dict, true);
      if (evalRes.valid) {
        candidates.push({
          placements,
          words: evalRes.words.map((w) => w.word),
          score: evalRes.totalScore,
        });
        if (candidates.length >= 90 || Date.now() - startedAt > timeBudgetMs) break;
      }
    }
  } else {
    // Case 2: Non-empty board — sample up to 18 anchor tiles (prioritizing recent/outer ones)
    const anchors = boardKeys
      .map((k) => ({ ...parseCoordKey(k), letter: board[k].letter.toUpperCase() }))
      .sort(() => Math.random() - 0.5)
      .slice(0, 16);

    const anchorLetters = new Set(anchors.map((a) => a.letter));

    // Pre-filter dictionary words playable using rack + at most 1 anchor letter
    const feasibleByAnchor = new Map<string, string[]>();
    for (const ch of anchorLetters) feasibleByAnchor.set(ch, []);

    for (const word of dict) {
      if (word.length < 2 || word.length > maxLen) continue;
      // Check how many letters are missing from rack
      let missingCount = 0;
      let missingChar = '';
      const temp = new Map<string, number>();
      for (let i = 0; i < word.length; i++) {
        const ch = word[i];
        const used = (temp.get(ch) || 0) + 1;
        temp.set(ch, used);
        if (used > (rackCounts.get(ch) || 0)) {
          missingCount += 1;
          if (missingCount === 1) missingChar = ch;
          if (missingCount > blanks + 1) break;
        }
      }
      if (missingCount > blanks + 1) continue;

      if (missingCount === blanks + 1) {
        // Must intersect an anchor of `missingChar`
        const bucket = feasibleByAnchor.get(missingChar);
        if (bucket && bucket.length < 180) bucket.push(word);
      } else {
        // Can intersect any anchor letter appearing in the word
        for (const ch of anchorLetters) {
          if (word.includes(ch)) {
            const bucket = feasibleByAnchor.get(ch);
            if (bucket && bucket.length < 180) bucket.push(word);
          }
        }
      }
    }

    for (const anchor of anchors) {
      if (Date.now() - startedAt > timeBudgetMs) break;
      const wordsForAnchor = feasibleByAnchor.get(anchor.letter) || [];
      for (const word of wordsForAnchor) {
        if (Date.now() - startedAt > timeBudgetMs) break;
        for (let pos = 0; pos < word.length; pos++) {
          if (word[pos] !== anchor.letter) continue;

          // Try horizontal & vertical through anchor
          for (const [dx, dy] of [
            [1, 0],
            [0, 1],
          ] as const) {
            const sx = anchor.x - dx * pos;
            const sy = anchor.y - dy * pos;
            const placements = matchWordOnLine(word, sx, sy, dx, dy, board, rack);
            if (!placements) continue;

            const evalRes = evaluatePlacement(board, placements, dict, true);
            if (evalRes.valid) {
              candidates.push({
                placements,
                words: evalRes.words.map((w) => w.word),
                score: evalRes.totalScore,
              });
              if (candidates.length >= 75) break;
            }
          }
          if (candidates.length >= 75) break;
        }
        if (candidates.length >= 75) break;
      }
    }
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => b.score - a.score);

  if (difficulty === 'vault') {
    return candidates[0];
  }
  if (difficulty === 'museum') {
    const idx = Math.min(candidates.length - 1, Math.floor(candidates.length * 0.25));
    return candidates[idx];
  }
  // Mansion (Easy): friendly lower-mid word
  const idx = Math.min(candidates.length - 1, Math.floor(candidates.length * 0.65));
  return candidates[idx];
}
