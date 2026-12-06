// Exporta todas as coleções do Firestore para arquivos JSON (pasta firebase-export/).
//
// Uso:
//   node scripts/export.mjs "C:\Users\voce\Downloads\chave-firebase.json"
//
// A chave é a "conta de serviço" baixada no Console do Firebase
// (Configurações do projeto > Contas de serviço > Gerar nova chave privada).
// NUNCA coloque essa chave dentro do projeto nem envie ao GitHub.

import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, Timestamp, DocumentReference } from 'firebase-admin/firestore';

const keyPath = process.argv[2];
if (!keyPath) {
  console.error('Informe o caminho da chave: node scripts/export.mjs "C:\\caminho\\chave.json"');
  process.exit(1);
}

const serviceAccount = JSON.parse(readFileSync(keyPath, 'utf8'));
initializeApp({ credential: cert(serviceAccount) });
const db = getFirestore();

// Converte tipos do Firestore em valores legíveis no JSON.
function clean(value) {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (value instanceof DocumentReference) return value.path;
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, clean(v)]));
  }
  return value;
}

const outDir = 'firebase-export';
mkdirSync(outDir, { recursive: true });

const collections = await db.listCollections();
const summary = {};

for (const col of collections) {
  const snap = await col.get();
  let docs = snap.docs.map((d) => ({ id: d.id, ...clean(d.data()) }));
  if (col.id === 'users') docs.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  writeFileSync(join(outDir, `${col.id}.json`), JSON.stringify(docs, null, 2), 'utf8');
  summary[col.id] = docs.length;
  console.log(`✔ ${col.id}: ${docs.length} documentos`);
}

writeFileSync(
  join(outDir, 'README.md'),
  `# Exportação do Firestore – Cross & Circle\n\nGerada em ${new Date().toLocaleString('pt-BR')}.\n\n` +
    Object.entries(summary)
      .map(([name, n]) => `- \`${name}.json\`: ${n} documentos`)
      .join('\n') +
    '\n\n- `users`: perfis e pontuação (ordenados do maior para o menor score)\n' +
    '- `matches`: partidas multiplayer (tabuleiro, jogadores, status, vencedor)\n' +
    '- `usernames`: reserva de nomes únicos de jogador\n',
  'utf8'
);

console.log(`\nPronto! Arquivos salvos na pasta ${outDir}/`);
process.exit(0);
