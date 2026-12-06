// Inteligência artificial do modo solo.
// Fácil: joga quase sempre ao acaso (mas aproveita uma vitória imediata às vezes).
// Médio: mistura jogadas ótimas com jogadas aleatórias.
// Difícil: minimax com poda alfa-beta, com pequena chance de erro para ser vencível.

import { checkWinner, emptyCells, getWinningLines, other } from './logic';

export const DIFFICULTIES = {
  easy: { label: 'Fácil', bestMoveChance: 0.2 },
  medium: { label: 'Médio', bestMoveChance: 0.6 },
  hard: { label: 'Difícil', bestMoveChance: 0.9 },
};

const randomOf = (arr) => arr[Math.floor(Math.random() * arr.length)];

function findImmediate(board, size, symbol) {
  for (const i of emptyCells(board)) {
    const copy = board.slice();
    copy[i] = symbol;
    if (checkWinner(copy, size).winner === symbol) return i;
  }
  return null;
}

// Heurística usada quando a busca é cortada por profundidade (tabuleiro 4x4).
function evaluate(board, size, ai) {
  const human = other(ai);
  let score = 0;
  for (const line of getWinningLines(size)) {
    let a = 0;
    let h = 0;
    for (const i of line) {
      if (board[i] === ai) a++;
      else if (board[i] === human) h++;
    }
    if (a && !h) score += 10 ** a;
    else if (h && !a) score -= 10 ** h;
  }
  return score;
}

// Ordena jogadas do centro para as bordas: melhora a poda alfa-beta.
function orderedMoves(board, size) {
  const c = (size - 1) / 2;
  return emptyCells(board).sort((p, q) => {
    const dp = Math.abs(Math.floor(p / size) - c) + Math.abs((p % size) - c);
    const dq = Math.abs(Math.floor(q / size) - c) + Math.abs((q % size) - c);
    return dp - dq;
  });
}

function minimax(board, size, depth, maxDepth, isMax, ai, alpha, beta) {
  const { winner } = checkWinner(board, size);
  const WIN = 1_000_000;
  if (winner === ai) return WIN - depth;
  if (winner === other(ai)) return -WIN + depth;
  if (winner === 'draw') return 0;
  if (depth >= maxDepth) return evaluate(board, size, ai);

  const symbol = isMax ? ai : other(ai);
  let best = isMax ? -Infinity : Infinity;
  for (const i of orderedMoves(board, size)) {
    board[i] = symbol;
    const value = minimax(board, size, depth + 1, maxDepth, !isMax, ai, alpha, beta);
    board[i] = '';
    if (isMax) {
      best = Math.max(best, value);
      alpha = Math.max(alpha, value);
    } else {
      best = Math.min(best, value);
      beta = Math.min(beta, value);
    }
    if (beta <= alpha) break;
  }
  return best;
}

export function bestMove(board, size, ai) {
  const maxDepth = size === 3 ? 9 : 4;
  const work = board.slice();
  let bestScore = -Infinity;
  let candidates = [];
  for (const i of orderedMoves(work, size)) {
    work[i] = ai;
    const value = minimax(work, size, 1, maxDepth, false, ai, -Infinity, Infinity);
    work[i] = '';
    if (value > bestScore) {
      bestScore = value;
      candidates = [i];
    } else if (value === bestScore) {
      candidates.push(i);
    }
  }
  return randomOf(candidates);
}

export function computeAiMove(board, size, ai, difficulty = 'medium') {
  const cells = emptyCells(board);
  if (cells.length === 0) return null;
  const { bestMoveChance } = DIFFICULTIES[difficulty] ?? DIFFICULTIES.medium;

  if (Math.random() < bestMoveChance) {
    // Abertura no 4x4: evita uma busca longa logo no primeiro lance.
    if (size === 4 && cells.length >= 15) {
      const center = [5, 6, 9, 10].filter((i) => board[i] === '');
      return randomOf(center);
    }
    return bestMove(board, size, ai);
  }

  if (difficulty === 'easy') {
    // Mesmo no fácil, às vezes aproveita uma vitória óbvia.
    const win = findImmediate(board, size, ai);
    if (win !== null && Math.random() < 0.5) return win;
  }
  return randomOf(cells);
}

// ---------- Pontuação ----------

const BASE_POINTS = { easy: 10, medium: 25, hard: 50 };
export const MULTIPLAYER_WIN_POINTS = 30;
export const TIMED_BONUS = 15;

/** Pontos ganhos ao vencer o computador. Empate e derrota não pontuam. */
export function soloWinPoints({ difficulty, size, timed }) {
  let points = BASE_POINTS[difficulty] ?? 10;
  if (size === 4) points = Math.round(points * 1.5);
  if (timed) points += TIMED_BONUS;
  return points;
}

/** Segundos por jogada no modo Relâmpago, por tamanho de tabuleiro. */
export const TIME_LIMITS = { 3: 5, 4: 8 };
