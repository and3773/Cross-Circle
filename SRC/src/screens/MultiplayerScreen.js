import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/UI';
import { Mark } from '../components/Marks';
import { colors, font, radius } from '../theme';
import { useAuth } from '../context/AuthContext';
import {
  cancelOpenMatch,
  claimMatchResult,
  isMyTurn,
  joinOpenMatch,
  mySymbol,
  subscribeMyMatches,
  subscribeOpenMatches,
} from '../services/matchService';
import { friendlyError } from '../services/authService';

function opponentName(match, uid) {
  const opp = match.playerX?.uid === uid ? match.playerO : match.playerX;
  return opp?.name ?? 'aguardando adversário';
}

function MatchRow({ match, uid, onPress, onCancel, onJoin }) {
  const symbol = mySymbol(match, uid);
  let subtitle;
  let badge = null;
  if (onJoin) {
    subtitle = `Criada por ${match.playerX.name} · ${match.size}×${match.size}`;
    badge = { text: 'Entrar', color: colors.accent };
  } else if (match.status === 'open') {
    subtitle = `Partida aberta · ${match.size}×${match.size}`;
    badge = { text: 'Cancelar', color: colors.danger };
  } else if (match.status === 'active') {
    const mine = isMyTurn(match, uid);
    subtitle = `${match.size}×${match.size} · ${match.moves ?? 0} jogadas`;
    badge = mine
      ? { text: 'Sua vez', color: colors.success }
      : { text: 'Aguardando', color: colors.textMuted };
  } else {
    const won = match.winnerUid === uid;
    const draw = match.winner === 'draw';
    subtitle = match.forfeitBy
      ? match.forfeitBy === uid
        ? 'Você desistiu'
        : 'Adversário desistiu'
      : `${match.size}×${match.size}`;
    badge = draw
      ? { text: 'Empate', color: colors.warning }
      : won
        ? { text: 'Vitória', color: colors.success }
        : { text: 'Derrota', color: colors.danger };
  }

  return (
    <Pressable
      onPress={onJoin ?? (match.status === 'open' ? onCancel : onPress)}
      style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
    >
      <Mark symbol={onJoin ? 'O' : symbol} size={22} animated={false} />
      <View style={{ flex: 1 }}>
        <Text style={font.body} numberOfLines={1}>
          {onJoin ? 'Partida aberta' : `vs ${opponentName(match, uid)}`}
        </Text>
        <Text style={font.muted}>{subtitle}</Text>
      </View>
      <Text style={[styles.badge, { color: badge.color, borderColor: badge.color }]}>
        {badge.text}
      </Text>
    </Pressable>
  );
}

export default function MultiplayerScreen({ navigation }) {
  const { user, profile } = useAuth();
  const uid = user.uid;
  const [matches, setMatches] = useState([]);
  const [openMatches, setOpenMatches] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const onError = (err) => setError(friendlyError(err));
    const u1 = subscribeMyMatches(uid, setMatches, onError);
    const u2 = subscribeOpenMatches(uid, setOpenMatches, onError);
    return () => {
      u1();
      u2();
    };
  }, [uid]);

  // Contabiliza automaticamente resultados de partidas finalizadas (pontos do vencedor).
  useEffect(() => {
    matches
      .filter((m) => m.status === 'finished' && !m.recorded?.[uid])
      .forEach((m) => claimMatchResult(m.id, uid).catch(() => {}));
  }, [matches, uid]);

  const sections = useMemo(() => {
    const myTurn = matches.filter((m) => isMyTurn(m, uid));
    const waiting = matches.filter(
      (m) => m.status === 'open' || (m.status === 'active' && !isMyTurn(m, uid))
    );
    const finished = matches.filter((m) => m.status === 'finished').slice(0, 15);
    return [
      { title: 'Sua vez', data: myTurn, empty: 'Nenhuma partida esperando por você.' },
      { title: 'Vez do adversário', data: waiting, empty: 'Nada por aqui.' },
      { title: 'Partidas abertas para entrar', data: openMatches, join: true, empty: 'Nenhuma partida aberta no momento.' },
      { title: 'Finalizadas', data: finished, empty: 'Você ainda não terminou nenhum duelo.' },
    ];
  }, [matches, openMatches, uid]);

  async function handleJoin(match) {
    try {
      await joinOpenMatch(match.id, { id: uid, name: profile?.name ?? user.displayName ?? 'Jogador' });
      navigation.navigate('Match', { matchId: match.id });
    } catch (err) {
      Alert.alert('Ops', friendlyError(err));
    }
  }

  function handleCancel(match) {
    Alert.alert('Cancelar partida aberta?', 'Ninguém entrou nessa partida ainda.', [
      { text: 'Manter', style: 'cancel' },
      { text: 'Cancelar partida', style: 'destructive', onPress: () => cancelOpenMatch(match.id) },
    ]);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <SectionList
        contentContainerStyle={styles.container}
        sections={sections}
        keyExtractor={(item, index) => item.id ?? String(index)}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={
          <View style={{ gap: 14, marginBottom: 6 }}>
            <Text style={font.title}>Duelos</Text>
            <Text style={font.muted}>
              Jogue várias partidas ao mesmo tempo. Em cada uma, você joga e espera a vez do
              adversário. Vitória vale +30 pts.
            </Text>
            <Button title="Novo duelo" icon="add" onPress={() => navigation.navigate('NewMatch')} />
            {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
          </View>
        }
        renderSectionHeader={({ section }) => (
          <Text style={[font.label, { marginTop: 18, marginBottom: 8 }]}>
            {section.title} {section.data.length ? `(${section.data.length})` : ''}
          </Text>
        )}
        renderSectionFooter={({ section }) =>
          section.data.length === 0 ? <Text style={font.muted}>{section.empty}</Text> : null
        }
        renderItem={({ item, section }) => (
          <MatchRow
            match={item}
            uid={uid}
            onPress={() => navigation.navigate('Match', { matchId: item.id })}
            onCancel={() => handleCancel(item)}
            onJoin={section.join ? () => handleJoin(item) : undefined}
          />
        )}
        ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 20, paddingBottom: 40 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badge: {
    fontSize: 12,
    fontWeight: '700',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    overflow: 'hidden',
  },
});
