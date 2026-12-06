import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Board from '../components/Board';
import { Button, Card } from '../components/UI';
import { Mark } from '../components/Marks';
import { colors, font } from '../theme';
import { useAuth } from '../context/AuthContext';
import {
  claimMatchResult,
  forfeitMatch,
  isMyTurn,
  makeMove,
  mySymbol,
  subscribeMatch,
} from '../services/matchService';
import { friendlyError } from '../services/authService';
import { MULTIPLAYER_WIN_POINTS } from '../game/ai';

function PlayerChip({ player, symbol, active }) {
  return (
    <View style={[styles.chip, active && { borderColor: symbol === 'X' ? colors.cross : colors.circle }]}>
      <Mark symbol={symbol} size={18} animated={false} />
      <Text style={font.body} numberOfLines={1}>
        {player?.name ?? '—'}
      </Text>
    </View>
  );
}

export default function MatchScreen({ route, navigation }) {
  const { matchId } = route.params;
  const { user } = useAuth();
  const uid = user.uid;
  const [match, setMatch] = useState(undefined);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const lastTurn = useRef(null);

  useEffect(
    () =>
      subscribeMatch(matchId, setMatch, (err) => setError(friendlyError(err))),
    [matchId]
  );

  useEffect(() => {
    if (!match) return;
    // Vibra quando chega a vez do jogador.
    const mine = isMyTurn(match, uid);
    if (lastTurn.current === false && mine) Haptics.selectionAsync().catch(() => {});
    lastTurn.current = mine;
    // Registra o resultado (e os pontos do vencedor) uma única vez.
    if (match.status === 'finished' && !match.recorded?.[uid]) {
      claimMatchResult(matchId, uid).catch(() => {});
    }
  }, [match]);

  if (match === undefined) {
    return (
      <View style={[styles.safe, { justifyContent: 'center' }]}>
        <ActivityIndicator color={colors.accent} />
      </View>
    );
  }
  if (match === null) {
    return (
      <View style={[styles.safe, { justifyContent: 'center', padding: 20, gap: 12 }]}>
        <Text style={[font.body, { textAlign: 'center' }]}>Essa partida não existe mais.</Text>
        <Button title="Voltar" onPress={() => navigation.goBack()} />
      </View>
    );
  }

  const symbol = mySymbol(match, uid);
  const myTurn = isMyTurn(match, uid);
  const finished = match.status === 'finished';

  async function handlePress(index) {
    if (!myTurn || sending) return;
    setSending(true);
    setError('');
    Haptics.selectionAsync().catch(() => {});
    try {
      await makeMove(matchId, uid, index);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setSending(false);
    }
  }

  function handleForfeit() {
    Alert.alert('Desistir da partida?', 'Seu adversário ganha a partida.', [
      { text: 'Continuar jogando', style: 'cancel' },
      { text: 'Desistir', style: 'destructive', onPress: () => forfeitMatch(matchId, uid) },
    ]);
  }

  let status;
  if (match.status === 'open') status = 'Aguardando alguém entrar...';
  else if (finished) {
    if (match.winner === 'draw') status = 'Empate!';
    else if (match.winnerUid === uid) status = `Você venceu! +${MULTIPLAYER_WIN_POINTS} pts`;
    else status = 'Você perdeu';
    if (match.forfeitBy) status += match.forfeitBy === uid ? ' (desistência)' : ' (adversário desistiu)';
  } else status = myTurn ? 'Sua vez' : 'Vez do adversário';

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.container}>
        <Card style={styles.players}>
          <PlayerChip player={match.playerX} symbol="X" active={!finished && match.turn === 'X'} />
          <Text style={font.muted}>vs</Text>
          <PlayerChip player={match.playerO} symbol="O" active={!finished && match.turn === 'O'} />
        </Card>

        <View style={{ alignItems: 'center', gap: 4 }}>
          <Text
            style={[
              font.h2,
              finished && match.winnerUid === uid && { color: colors.success },
              finished && match.winnerUid && match.winnerUid !== uid && { color: colors.danger },
            ]}
          >
            {status}
          </Text>
          <Text style={font.muted}>
            Você joga com {symbol} · {match.size}×{match.size}
          </Text>
        </View>

        <Board
          board={match.board}
          size={match.size}
          onPress={handlePress}
          disabled={!myTurn || sending}
          winningLine={finished ? match.winningLine ?? [] : null}
        />

        {error ? <Text style={{ color: colors.danger, textAlign: 'center' }}>{error}</Text> : null}

        <View style={{ gap: 10 }}>
          {!finished && match.status === 'active' ? (
            <>
              {!myTurn ? (
                <Text style={[font.muted, { textAlign: 'center' }]}>
                  Você pode sair e jogar outras partidas. Esta aparece em “Sua vez” quando o adversário jogar.
                </Text>
              ) : null}
              <Button title="Desistir" variant="danger" onPress={handleForfeit} />
            </>
          ) : null}
          <Button title="Voltar aos duelos" variant="secondary" onPress={() => navigation.goBack()} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { flex: 1, padding: 20, gap: 20, justifyContent: 'center' },
  players: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  chip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
  },
});
