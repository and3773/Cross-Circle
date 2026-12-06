import {
  collection,
  doc,
  documentId,
  getCountFromServer,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  startAfter,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';

const usersCol = collection(db, 'users');

export function subscribeUser(uid, callback) {
  return onSnapshot(doc(db, 'users', uid), (snap) => {
    callback(snap.exists() ? { id: snap.id, ...snap.data() } : null);
  });
}

/** Registra o resultado de uma partida solo. Só vitórias rendem pontos. */
export function recordSoloResult(uid, result, points = 0) {
  const data = { gamesPlayed: increment(1) };
  if (result === 'win') {
    data.wins = increment(1);
    data.score = increment(points);
  } else if (result === 'loss') {
    data.losses = increment(1);
  } else {
    data.draws = increment(1);
  }
  return updateDoc(doc(db, 'users', uid), data);
}

/**
 * Ranking "janela": 4 jogadores logo acima, o jogador atual e 4 logo abaixo.
 *
 * Ordem total: score decrescente e, em caso de empate, id do documento decrescente.
 * Assim cada jogador tem uma posição única e os cursores do Firestore funcionam.
 * Se o jogador estiver no topo (ou no fim) da lista, completa com mais jogadores
 * do outro lado para mostrar 9 sempre que houver jogadores suficientes.
 */
export async function getRankingWindow(uid, myScore, windowSize = 9) {
  const side = windowSize - 1; // até 8 de cada lado, para poder completar

  const aboveQ = query(
    usersCol,
    orderBy('score', 'asc'),
    orderBy(documentId(), 'asc'),
    startAfter(myScore, uid),
    limit(side)
  );
  const belowQ = query(
    usersCol,
    orderBy('score', 'desc'),
    orderBy(documentId(), 'desc'),
    startAfter(myScore, uid),
    limit(side)
  );
  // Posição = quantos estão à frente (pontuação maior, ou igual com id maior) + 1.
  const aheadByScoreQ = query(usersCol, where('score', '>', myScore));
  const aheadByTieQ = query(usersCol, where('score', '==', myScore), where(documentId(), '>', uid));

  const [aboveSnap, belowSnap, aheadScoreSnap, aheadTieSnap, totalSnap] = await Promise.all([
    getDocs(aboveQ),
    getDocs(belowQ),
    getCountFromServer(aheadByScoreQ),
    getCountFromServer(aheadByTieQ),
    getCountFromServer(usersCol),
  ]);

  const myPosition = aheadScoreSnap.data().count + aheadTieSnap.data().count + 1;
  const above = aboveSnap.docs.map((d) => ({ id: d.id, ...d.data() })); // mais próximo primeiro
  const below = belowSnap.docs.map((d) => ({ id: d.id, ...d.data() })); // mais próximo primeiro

  let nAbove = Math.min(4, above.length);
  let nBelow = Math.min(4, below.length);
  let missing = side - nAbove - nBelow;
  if (missing > 0) {
    const extraBelow = Math.min(missing, below.length - nBelow);
    nBelow += extraBelow;
    missing -= extraBelow;
    nAbove += Math.min(missing, above.length - nAbove);
  }

  const rows = [];
  above
    .slice(0, nAbove)
    .forEach((u, i) => rows.unshift({ ...u, position: myPosition - (i + 1) }));
  rows.push({ id: uid, isMe: true, position: myPosition });
  below.slice(0, nBelow).forEach((u, i) => rows.push({ ...u, position: myPosition + i + 1 }));

  return { rows, total: totalSnap.data().count, myPosition };
}

/** Busca jogadores pelo início do nome (para desafiar no multiplayer). */
export async function searchPlayers(text, myUid) {
  const prefix = text.trim().toLowerCase();
  const q = prefix
    ? query(
        usersCol,
        where('nameLower', '>=', prefix),
        where('nameLower', '<=', prefix + ''),
        orderBy('nameLower'),
        limit(20)
      )
    : query(usersCol, orderBy('score', 'desc'), limit(20));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((u) => u.id !== myUid);
}
