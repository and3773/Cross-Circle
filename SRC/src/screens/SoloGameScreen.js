import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Board from '../components/Board';
import { Button, Card, Stat } from '../components/UI';
import { Mark } from '../components/Marks';
import { colors, font, radius } from '../theme';
import { useAuth } from '../context/AuthContext';
import { checkWinner, createBoard, other } from '../game/logic';
import { DIFFICULTIES, TIME_LIMITS, computeAiMove, soloWinPoints } from '../game/ai';
import { recordSoloResult } from '../services/userService';

const PLAYER = 'X';
const CPU = 'O';

export default function SoloGameScreen({ route, navigation }) {
  const { difficulty, size, timed } = route.params;
  const { user } = useAuth();
  const limitMs = TIME_LIMITS[size] * 1000;

  const [round, setRound] = useState(1);
  const [board, setBoard] = useState(() => createBoard(size));
  const [turn, setTurn] = useState(PLAYER);
  const [result, setResult] = useState(null); // { winner, line, timeout }
  const [session, setSession] = useState({ player: 0, cpu: 0, draws: 0 });
  const [timeLeft, setTimeLeft] = useState(limitMs);
  const [earned, setEarned] = useState(0);
  const [saveError, setSaveError] = useState('');
  const recordedRound = useRef(0);

  useEffect(() => {
    navigation.setOptions({
      title: `${DIFFICULTIES[difficulty].label} · ${size}×${size}${timed ? ' · Relâmpago' : ''}`,
    });
  }, []);

  const finish = useCallback(
    (winner, line, timeout = false) => {
      setResult({ winner, line, timeout });
      if (recordedRound.current === round) return;
      recordedRound.current = round;

      let outcome = 'draw';
      if (winner === PLAYER) outcome = 'win';
      else if (winner === CPU) outcome = 'loss';

      const points = outcome === 'win' ? soloWinPoints({ difficulty, size, timed }) : 0;
      setEarned(points);
      setSession((s) => ({
        player: s.player + (outcome === 'win' ? 1 : 0),
        cpu: s.cpu + (outcome === 'loss' ? 1 : 0),
        draws: s.draws + (outcome === 'draw' ? 1 : 0),
      }));
      Haptics.notificationAsync(
        outcome === 'win'
          ? Haptics.NotificationFeedbackType.Success
          : outcome === 'loss'
            ? Haptics.NotificationFeedbackType.Error
            : Haptics.NotificationFeedbackType.Warning
      ).catch(() => {});

      setSaveError('');
      recordSoloResult(user.uid, outcome, points).catch(() =>
        setSaveError('Não foi possível salvar o resultado. Verifique sua conexão.')
      );
    },
    [round, difficulty, size, timed, user.uid]
  );

  function play(index, symbol) {
    if (board[index] !== '' || result) return;
    const next = board.slice();
    next[index] = symbol;
    setBoard(next);
    const { winner, line } = checkWinner(next, size);
    if (winner) finish(winner, line);
    else setTurn(other(symbol));
  }

  // Jogada do computador.
  useEffect(() => {
    if (turn !== CPU || result) return undefined;
    const t = setTimeout(() => {
      const move = computeAiMove(board, size, CPU, difficulty);
      if (move !== null) play(move, CPU);
    }, 450);
    return () => clearTimeout(t);
  }, [turn, result, board]);

  // Cronômetro do modo Relâmpago (só corre na vez do jogador).
  useEffect(() => {
    if (!timed || turn !== PLAYER || result) return undefined;
    const deadline = Date.now() + limitMs;
    setTimeLeft(limitMs);
    const id = setInterval(() => {
      const left = deadline - Date.now();
      if (left <= 0) {
        clearInterval(id);
        setTimeLeft(0);
        finish(CPU, null, true);
      } else {
        setTimeLeft(left);
      }
    }, 100);
    return () => clearInterval(id);
  }, [timed, turn, result, round]);

  function handlePress(index) {
    if (turn !== PLAYER || result) return;
    Haptics.selectionAsync().catch(() => {});
    play(index, PLAYER);
  }

  function newRound() {
    const nextRound = round + 1;
    setRound(nextRound);
    setBoard(createBoard(size));
    setResult(null);
    setEarned(0);
    // Alterna quem começa a cada rodada.
    setTurn(nextRound % 2 === 1 ? PLAYER : CPU);
  }

  let status;
  if (result) {
    if (result.timeout) status = 'Tempo esgotado!';
    else if (result.winner === PLAYER) status = 'Você venceu!';
    else if (result.winner === CPU) status = 'O computador venceu';
    else status = 'Empate';
  } else {
    status = turn === PLAYER ? 'Sua vez' : 'Computador pensando...';
  }

  const timerRatio = Math.max(0, timeLeft / limitMs);
  const timerColor = timerRatio > 0.5 ? colors.success : timerRatio > 0.25 ? colors.warning : colors.danger;

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.container}>
        <Card style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Mark symbol={PLAYER} size={22} animated={false} />
          <Stat label="Você" value={session.player} color={colors.cross} />
          <Stat label="Empates" value={session.draws} />
          <Stat label="CPU" value={session.cpu} color={colors.circle} />
          <Mark symbol={CPU} size={22} animated={false} />
        </Card>

        <View style={{ alignItems: 'center', gap: 10 }}>
          <Text style={[font.h2, result?.winner === PLAYER && { color: colors.success }]}>{status}</Text>
          {timed ? (
            <View style={styles.timerTrack}>
              <View
                style={[
                  styles.timerFill,
                  {
                    width: `${(turn === PLAYER && !result ? timerRatio : result?.timeout ? 0 : 1) * 100}%`,
                    backgroundColor: timerColor,
                  },
                ]}
              />
            </View>
          ) : null}
        </View>

        <Board
          key={round}
          board={board}
          size={size}
          onPress={handlePress}
          disabled={turn !== PLAYER || Boolean(result)}
          winningLine={result ? result.line ?? [] : null}
        />

        {result ? (
          <View style={{ gap: 10 }}>
            {earned > 0 ? <Text style={styles.earned}>+{earned} pontos</Text> : null}
            {saveError ? <Text style={styles.error}>{saveError}</Text> : null}
            <Button title="Jogar de novo" icon="refresh" onPress={newRound} />
            <Button title="Mudar modo" variant="secondary" onPress={() => navigation.goBack()} />
          </View>
        ) : (
          <Text style={[font.muted, { textAlign: 'center' }]}>
            Rodada {round} · {turn === PLAYER ? 'toque em uma casa vazia' : 'aguarde'}
          </Text>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { flex: 1, padding: 20, gap: 20, justifyContent: 'center' },
  timerTrack: {
    width: '100%',
    height: 8,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceAlt,
    overflow: 'hidden',
  },
  timerFill: { height: '100%', borderRadius: radius.sm },
  earned: { textAlign: 'center', fontSize: 22, fontWeight: '800', color: colors.accent },
  error: { color: colors.danger, textAlign: 'center' },
});
