// Cria jogadores de demonstração para popular o ranking (opcional).
// Uso:  node --env-file=.env scripts/seed.mjs
//
// Cada jogador é uma conta real (e-mail/senha) com pontuação aleatória.
// Senha de todos: cross123

import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, updateDoc, increment, serverTimestamp } from 'firebase/firestore';

const app = initializeApp({
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
});
const auth = getAuth(app);
const db = getFirestore(app);

const NAMES = [
  'Ana_Velha', 'BrunoX', 'Carla O', 'Davi', 'Eduarda', 'Felipe_99', 'Gabi', 'Heitor',
  'Isis', 'Joao_Pedro', 'Karen', 'Lucas O', 'Marina', 'Nico', 'Olivia', 'Paulo_X',
];
const PASSWORD = 'cross123';

for (const name of NAMES) {
  const key = name.toLowerCase();
  const email = `${key.replace(/\s+/g, '.')}@crosscircle.demo`;
  let cred;
  try {
    cred = await createUserWithEmailAndPassword(auth, email, PASSWORD);
  } catch (err) {
    if (err.code !== 'auth/email-already-in-use') throw err;
    cred = await signInWithEmailAndPassword(auth, email, PASSWORD);
  }
  const uid = cred.user.uid;
  const userRef = doc(db, 'users', uid);

  if (!(await getDoc(userRef)).exists()) {
    await setDoc(doc(db, 'usernames', key), { uid });
    await setDoc(userRef, {
      name, nameLower: key, score: 0, wins: 0, losses: 0, draws: 0, gamesPlayed: 0,
      createdAt: serverTimestamp(),
    });
    // As regras só permitem +100 por atualização, então soma em partes.
    const wins = 2 + Math.floor(Math.random() * 18);
    let remaining = wins * (10 + Math.floor(Math.random() * 30));
    while (remaining > 0) {
      const step = Math.min(100, remaining);
      await updateDoc(userRef, { score: increment(step) });
      remaining -= step;
    }
    const losses = Math.floor(Math.random() * 12);
    const draws = Math.floor(Math.random() * 6);
    await updateDoc(userRef, { wins, losses, draws, gamesPlayed: wins + losses + draws });
    console.log(`✔ ${name} (${email})`);
  } else {
    console.log(`= ${name} já existia`);
  }
  await signOut(auth);
}
console.log(`\nPronto! ${NAMES.length} jogadores de demonstração. Senha: ${PASSWORD}`);
process.exit(0);
