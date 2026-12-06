import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { colors, font, radius } from '../theme';
import { useAuth } from '../context/AuthContext';
import { getRankingWindow } from '../services/userService';
import { friendlyError } from '../services/authService';

const MEDALS = { 1: '#FFD54A', 2: '#C9D1DC', 3: '#E0A16B' };

function Row({ item }) {
  return (
    <View style={[styles.row, item.isMe && styles.meRow]}>
      <View style={styles.position}>
        {MEDALS[item.position] ? (
          <Ionicons name="trophy" size={18} color={MEDALS[item.position]} />
        ) : null}
        <Text style={[styles.positionText, item.isMe && { color: colors.accent }]}>
          {item.position}º
        </Text>
      </View>
      <Text style={[font.body, { flex: 1 }, item.isMe && { fontWeight: '800' }]} numberOfLines={1}>
        {item.name}
        {item.isMe ? '  (você)' : ''}
      </Text>
      <Text style={[styles.score, item.isMe && { color: colors.accent }]}>{item.score} pts</Text>
    </View>
  );
}

export default function RankingScreen() {
  const { user, profile } = useAuth();
  const [data, setData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!profile) return;
    setError('');
    try {
      const result = await getRankingWindow(user.uid, profile.score ?? 0);
      result.rows = result.rows.map((r) =>
        r.isMe ? { ...r, name: profile.name, score: profile.score ?? 0 } : r
      );
      setData(result);
    } catch (err) {
      setError(friendlyError(err));
    }
  }, [user.uid, profile?.score, profile?.name]);

  // Recarrega sempre que a aba ganha foco (pontuação pode ter mudado).
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        contentContainerStyle={styles.container}
        data={data?.rows ?? []}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.accent} />
        }
        ListHeaderComponent={
          <View style={{ gap: 6, marginBottom: 16 }}>
            <Text style={font.title}>Ranking</Text>
            <Text style={font.muted}>
              Sua posição entre os 4 jogadores logo acima e os 4 logo abaixo de você.
            </Text>
            {data ? (
              <Text style={[font.body, { marginTop: 8 }]}>
                Você está em <Text style={{ color: colors.accent, fontWeight: '800' }}>{data.myPosition}º</Text>{' '}
                de {data.total} jogadores
              </Text>
            ) : null}
            {error ? <Text style={{ color: colors.danger }}>{error}</Text> : null}
          </View>
        }
        ListEmptyComponent={!error ? <ActivityIndicator color={colors.accent} /> : null}
        renderItem={({ item }) => <Row item={item} />}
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
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  meRow: { borderColor: colors.accent, backgroundColor: '#1D2140' },
  position: { width: 56, flexDirection: 'row', alignItems: 'center', gap: 4 },
  positionText: { color: colors.textMuted, fontWeight: '800', fontSize: 16 },
  score: { color: colors.text, fontWeight: '700' },
});
