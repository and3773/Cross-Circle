import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  deleteUser,
} from 'firebase/auth';
import { doc, getDoc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../config/firebase';

export const NAME_REGEX = /^[A-Za-zÀ-ÿ0-9_ ]{3,16}$/;

export function normalizeName(name) {
  return name.trim().replace(/\s+/g, ' ');
}

export function nameKey(name) {
  return normalizeName(name).toLowerCase();
}

export async function isNameAvailable(name) {
  const snap = await getDoc(doc(db, 'usernames', nameKey(name)));
  return !snap.exists();
}

/**
 * Cadastro: apenas nome de jogador (exibido no ranking), e-mail e senha.
 * O nome é único — reservado na coleção "usernames".
 */
export async function registerUser({ name, email, password }) {
  const cleanName = normalizeName(name);
  if (!NAME_REGEX.test(cleanName)) {
    throw new Error('O nome deve ter de 3 a 16 caracteres (letras, números, espaço ou _).');
  }
  if (!(await isNameAvailable(cleanName))) {
    throw new Error('Esse nome de jogador já está em uso.');
  }

  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const uid = cred.user.uid;

  try {
    await runTransaction(db, async (tx) => {
      const nameRef = doc(db, 'usernames', nameKey(cleanName));
      const taken = await tx.get(nameRef);
      if (taken.exists()) throw new Error('Esse nome de jogador já está em uso.');
      tx.set(nameRef, { uid });
      tx.set(doc(db, 'users', uid), {
        name: cleanName,
        nameLower: nameKey(cleanName),
        score: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        gamesPlayed: 0,
        createdAt: serverTimestamp(),
      });
    });
    await updateProfile(cred.user, { displayName: cleanName });
  } catch (err) {
    // Se não deu para criar o perfil, desfaz a conta para não deixar um usuário "órfão".
    await deleteUser(cred.user).catch(() => {});
    throw err;
  }
  return cred.user;
}

export function login(email, password) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export function logout() {
  return signOut(auth);
}

export function resetPassword(email) {
  return sendPasswordResetEmail(auth, email.trim());
}

const MESSAGES = {
  'auth/invalid-email': 'E-mail inválido.',
  'auth/missing-password': 'Informe a senha.',
  'auth/weak-password': 'A senha deve ter pelo menos 6 caracteres.',
  'auth/email-already-in-use': 'Já existe uma conta com esse e-mail.',
  'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/wrong-password': 'E-mail ou senha incorretos.',
  'auth/user-not-found': 'E-mail ou senha incorretos.',
  'auth/too-many-requests': 'Muitas tentativas. Aguarde um pouco e tente de novo.',
  'auth/network-request-failed': 'Sem conexão com a internet.',
  'permission-denied': 'Permissão negada pelo Firestore. Confira as regras de segurança.',
  unavailable: 'Servidor indisponível. Verifique sua conexão.',
};

export function friendlyError(err) {
  if (!err) return 'Erro desconhecido.';
  return MESSAGES[err.code] ?? err.message ?? 'Algo deu errado.';
}
