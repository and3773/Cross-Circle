// Multiplayer por turnos (assíncrono): cada partida é um documento em "matches".
// Um jogador pode ter N partidas ao mesmo tempo; em cada uma, espera a vez do outro.

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  increment,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { checkWinner, createBoard, other } from '../game/logic';
import { MULTIPLAYER_WIN_POINTS } from '../game/ai';

const matchesCol = collection(db, 'matches');

const playerInfo = (profile) => ({ uid: profile.id, name: profile.name });

/** Desafia um jogador específico. Quem desafia é o X e começa. */
export async function createChallenge(me, opponent, size = 3) {
  const ref = await addDoc(matchesCol, {
    size,
    board: createBoard(size),
    turn: 'X',
    status: 'active',
    playerX: playerInfo(me),
    playerO: playerInfo(opponent),
    players: [me.id, opponent.id],
    createdBy: me.id,
    winner: null,
    winnerUid: null,
    winningLine: null,
    forfeitBy: null,
    recorded: {},
    moves: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

/** Cria uma partida aberta, que qualquer jogador pode aceitar. */
export async function createOpenMatch(me, size = 3) {
  const ref = await addDoc(matchesCol, {
    size,
    board: createBoard(size),
    turn: 'X',
    status: 'open',
    playerX: playerInfo(me),
    playerO: null,
    players: [me.id],
    createdBy: me.id,
    winner: null,
    winnerUid: null,
    winningLine: null,
    forfeitBy: null,
    recorded: {},
    moves: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function joinOpenMatch(matchId, me) {
  const ref = doc(db, 'matches', matchId);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error('Partida não encontrada.');
    const m = snap.data();
    if (m.status !== 'open') throw new Error('Essa partida já foi aceita por outro jogador.');
    if (m.playerX.uid === me.id) throw new Error('Você não pode entrar na sua própria partida.');
    tx.update(ref, {
      status: 'active',
      playerO: playerInfo(me),
      players: [m.playerX.uid, me.id],
      updatedAt: serverTimestamp(),
    });
  });
}

export function cancelOpenMatch(matchId) {
  return deleteDoc(doc(db, 'matches', matchId));
}

const withId = (d) => ({ id: d.id, ...d.data() });
const byUpdatedDesc = (a, b) =>
  (b.updatedAt?.toMillis?.() ?? Date.now()) - (a.updatedAt?.toMillis?.() ?? Date.now());

/** Todas as partidas do jogador, em tempo real. */
export function subscribeMyMatches(uid, callback, onError) {
  const q = query(matchesCol, where('players', 'array-contains', uid));
  return onSnapshot(q, (snap) => callback(snap.docs.map(withId).sort(byUpdatedDesc)), onError);
}

/** Partidas abertas criadas por outros jogadores. */
export function subscribeOpenMatches(uid, callback, onError) {
  const q = query(matchesCol, where('status', '==', 'open'), limit(30));
  return onSnapshot(
    q,
    (snap) =>
      callback(
        snap.docs
          .map(withId)
          .filter((m) => m.createdBy !== uid)
          .sort(byUpdatedDesc)
      ),
    onError
  );
}

export function subscribeMatch(matchId, callback, onError) {
  return onSnapshot(
    doc(db, 'matches', matchId),
    (snap) => callback(snap.exists() ? withId(snap) : null),
    onError
  );
}

export function mySymbol(match, uid) {
  if (match.playerX?.uid === uid) return 'X';
  if (match.playerO?.uid === uid) return 'O';
  return null;
}

export function isMyTurn(match, uid) {
  return match.status === 'active' && mySymbol(match, uid) === match.turn;
}

/** Faz uma jogada, validando no servidor (transação) se é a vez do jogador. */
export async function makeMove(matchId, uid, index) {
  const ref = doc(db, 'matches', matchId);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists()) throw new Error('Partida não encontrada.');
    const m = snap.data();
    const symbol = mySymbol(m, uid);
    if (m.status !== 'active') throw new Error('A partida não está em andamento.');
    if (symbol !== m.turn) throw new Error('Aguarde a sua vez.');
    if (m.board[index] !== '') throw new Error('Essa casa já está ocupada.');

    const board = m.board.slice();
    board[index] = symbol;
    const { winner, line } = checkWinner(board, m.size);

    const update = {
      board,
      moves: (m.moves ?? 0) + 1,
      turn: other(symbol),
      updatedAt: serverTimestamp(),
    };
    if (winner) {
      update.status = 'finished';
      update.winner = winner;
      update.winningLine = line;
      update.winnerUid = winner === 'draw' ? null : uid;
    }
    tx.update(ref, update);
  });
}

export async function forfeitMatch(matchId, uid) {
  const ref = doc(db, 'matches', matchId);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    const m = snap.data();
    if (m.status !== 'active') return;
    const symbol = mySymbol(m, uid);
    const winner = other(symbol);
    tx.update(ref, {
      status: 'finished',
      winner,
      winnerUid: winner === 'X' ? m.playerX.uid : m.playerO.uid,
      forfeitBy: uid,
      updatedAt: serverTimestamp(),
    });
  });
}

/**
 * Cada jogador contabiliza o próprio resultado (vitória/derrota/empate) uma única vez.
 * Isso permite que o vencedor receba os pontos mesmo que a partida tenha terminado
 * por desistência do adversário enquanto ele estava fora do app.
 */
export async function claimMatchResult(matchId, uid) {
  const matchRef = doc(db, 'matches', matchId);
  const userRef = doc(db, 'users', uid);
  return runTransaction(db, async (tx) => {
    const snap = await tx.get(matchRef);
    if (!snap.exists()) return null;
    const m = snap.data();
    if (m.status !== 'finished' || m.recorded?.[uid]) return null;

    let result = 'draw';
    if (m.winner !== 'draw') result = m.winnerUid === uid ? 'win' : 'loss';

    const userUpdate = { gamesPlayed: increment(1) };
    if (result === 'win') {
      userUpdate.wins = increment(1);
      userUpdate.score = increment(MULTIPLAYER_WIN_POINTS);
    } else if (result === 'loss') {
      userUpdate.losses = increment(1);
    } else {
      userUpdate.draws = increment(1);
    }
    tx.update(matchRef, { [`recorded.${uid}`]: true });
    tx.update(userRef, userUpdate);
    return result;
  });
}
