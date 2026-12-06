// Regras do jogo da velha para tabuleiros N x N (3x3 ou 4x4).
// Em qualquer tamanho, vence quem completar uma linha, coluna ou diagonal inteira.

const linesCache = {};

export function getWinningLines(size) {
  if (linesCache[size]) return linesCache[size];
  const lines = [];
  for (let r = 0; r < size; r++) {
    lines.push(Array.from({ length: size }, (_, c) => r * size + c));
  }
  for (let c = 0; c < size; c++) {
    lines.push(Array.from({ length: size }, (_, r) => r * size + c));
  }
  lines.push(Array.from({ length: size }, (_, i) => i * size + i));
  lines.push(Array.from({ length: size }, (_, i) => i * size + (size - 1 - i)));
  linesCache[size] = lines;
  return lines;
}

export function createBoard(size) {
  return Array(size * size).fill('');
}

/**
 * Retorna { winner: 'X' | 'O' | 'draw' | null, line: number[] | null }
 */
export function checkWinner(board, size) {
  for (const line of getWinningLines(size)) {
    const first = board[line[0]];
    if (first && line.every((i) => board[i] === first)) {
      return { winner: first, line };
    }
  }
  if (board.every((cell) => cell !== '')) return { winner: 'draw', line: null };
  return { winner: null, line: null };
}

export function emptyCells(board) {
  const cells = [];
  board.forEach((v, i) => {
    if (v === '') cells.push(i);
  });
  return cells;
}

export const other = (symbol) => (symbol === 'X' ? 'O' : 'X');
