import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Button, Input, Segmented } from '../components/UI';
import { colors, font, radius } from '../theme';
import { useAuth } from '../context/AuthContext';
import { searchPlayers } from '../services/userService';
import { createChallenge, createOpenMatch } from '../services/matchService';
import { friendlyError } from '../services/authService';

export default function NewMatchScreen({ navigation }) {
  const { user, profile } = useAuth();
  const [size, setSize] = useState(3);
  const [search, setSearch] = useState('');
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);

  // Busca com pequeno atraso enquanto o usuário digita.
  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => {
      searchPlayers(search, user.uid)
        .then(setPlayers)
        .catch((err) => Alert.alert('Erro', friendlyError(err)))
        .finally(() => setLoading(false));
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const me = { id: user.uid, name: profile?.name ?? user.displayName };

  async function challenge(opponent) {
    setCreating(true);
    try {
      const id = await createChallenge(me, opponent, size);
      navigation.replace('Match', { matchId: id });
    } catch (err) {
      Alert.alert('Erro', friendlyError(err));
      setCreating(false);
    }
  }

  async function openMatch() {
    setCreating(true);
    try {
      await createOpenMatch(me, size);
      Alert.alert('Partida aberta criada', 'Ela aparece para os outros jogadores até alguém entrar.');
      navigation.goBack();
    } catch (err) {
      Alert.alert('Erro', friendlyError(err));
      setCreating(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <FlatList
        contentContainerStyle={styles.container}
        data={players}
        keyExtractor={(p) => p.id}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ gap: 16, marginBottom: 8 }}>
            <View style={{ gap: 8 }}>
              <Text style={font.label}>Tabuleiro</Text>
              <Segmented
                value={size}
                onChange={setSize}
                options={[
                  { label: '3 × 3', value: 3 },
                  { label: '4 × 4', value: 4 },
                ]}
              />
            </View>
            <Button
              title="Criar partida aberta"
              icon="globe-outline"
              variant="secondary"
              onPress={openMatch}
              loading={creating}
            />
            <Text style={[font.label, { marginTop: 8 }]}>Ou desafie um jogador</Text>
            <Input
              placeholder="Buscar pelo nome..."
              autoCapitalize="none"
              value={search}
              onChangeText={setSearch}
            />
            {loading ? <ActivityIndicator color={colors.accent} /> : null}
          </View>
        }
        ListEmptyComponent={
          !loading ? <Text style={font.muted}>Nenhum jogador encontrado.</Text> : null
        }
        renderItem={({ item }) => (
          <Pressable
            disabled={creating}
            onPress={() => challenge(item)}
            style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
          >
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{item.name[0]?.toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={font.body}>{item.name}</Text>
              <Text style={font.muted}>{item.score ?? 0} pts</Text>
            </View>
            <Ionicons name="flash-outline" size={20} color={colors.accent} />
          </Pressable>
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
    gap: 12,
    padding: 12,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.text, fontWeight: '800' },
});
