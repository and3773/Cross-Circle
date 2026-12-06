import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, Stat } from '../components/UI';
import { Logo } from '../components/Marks';
import { colors, font } from '../theme';
import { useAuth } from '../context/AuthContext';
import { logout } from '../services/authService';

export default function ProfileScreen() {
  const { user, profile } = useAuth();
  const games = profile?.gamesPlayed ?? 0;
  const winRate = games ? Math.round(((profile?.wins ?? 0) / games) * 100) : 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={font.title}>Perfil</Text>

        <Card style={{ alignItems: 'center', gap: 6 }}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{profile?.name?.[0]?.toUpperCase() ?? '?'}</Text>
          </View>
          <Text style={font.h2}>{profile?.name}</Text>
          <Text style={font.muted}>{user?.email}</Text>
        </Card>

        <Card style={{ flexDirection: 'row' }}>
          <Stat label="Pontos" value={profile?.score ?? 0} color={colors.accent} />
          <Stat label="Partidas" value={games} />
          <Stat label="Aproveit." value={`${winRate}%`} color={colors.success} />
        </Card>

        <Card style={{ flexDirection: 'row' }}>
          <Stat label="Vitórias" value={profile?.wins ?? 0} color={colors.success} />
          <Stat label="Derrotas" value={profile?.losses ?? 0} color={colors.danger} />
          <Stat label="Empates" value={profile?.draws ?? 0} />
        </Card>

        <Card style={{ gap: 8 }}>
          <Text style={font.label}>Como pontuar</Text>
          <Text style={font.muted}>
            Solo: vitória no Fácil +10, Médio +25, Difícil +50. Tabuleiro 4×4 vale 50% a mais e o
            modo Relâmpago dá +15 de bônus.{'\n'}Duelos: cada vitória vale +30.{'\n'}Empates e
            derrotas não tiram pontos.
          </Text>
        </Card>

        <Button title="Sair" icon="log-out-outline" variant="danger" onPress={logout} />

        <View style={{ alignItems: 'center', marginTop: 12, gap: 8 }}>
          <Logo size={18} />
          <Text style={font.muted}>Cross & Circle</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 20, gap: 16, paddingBottom: 40 },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  avatarText: { fontSize: 30, fontWeight: '800', color: colors.text },
});
