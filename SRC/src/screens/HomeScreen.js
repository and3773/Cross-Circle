import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, Segmented, Stat } from '../components/UI';
import { Logo } from '../components/Marks';
import { colors, font } from '../theme';
import { useAuth } from '../context/AuthContext';
import { soloWinPoints, TIME_LIMITS } from '../game/ai';

export default function HomeScreen({ navigation }) {
  const { profile } = useAuth();
  const [difficulty, setDifficulty] = useState('medium');
  const [size, setSize] = useState(3);
  const [timed, setTimed] = useState(false);

  const points = soloWinPoints({ difficulty, size, timed });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <View>
            <Text style={font.muted}>Olá,</Text>
            <Text style={font.h2}>{profile?.name ?? '...'}</Text>
          </View>
          <Logo size={26} />
        </View>

        <Card style={{ flexDirection: 'row' }}>
          <Stat label="Pontos" value={profile?.score ?? 0} color={colors.accent} />
          <Stat label="Vitórias" value={profile?.wins ?? 0} color={colors.success} />
          <Stat label="Derrotas" value={profile?.losses ?? 0} color={colors.danger} />
          <Stat label="Empates" value={profile?.draws ?? 0} />
        </Card>

        <Text style={[font.h2, { marginTop: 8 }]}>Solo contra a IA</Text>

        <View style={styles.group}>
          <Text style={font.label}>Dificuldade</Text>
          <Segmented
            value={difficulty}
            onChange={setDifficulty}
            options={[
              { label: 'Fácil', value: 'easy' },
              { label: 'Médio', value: 'medium' },
              { label: 'Difícil', value: 'hard' },
            ]}
          />
        </View>

        <View style={styles.group}>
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

        <View style={styles.group}>
          <Text style={font.label}>Modo</Text>
          <Segmented
            value={timed}
            onChange={setTimed}
            options={[
              { label: 'Clássico', value: false },
              { label: `Relâmpago ${TIME_LIMITS[size]}s`, value: true },
            ]}
          />
          {timed ? (
            <Text style={font.muted}>
              Você tem {TIME_LIMITS[size]} segundos por jogada. Se o tempo acabar, você perde.
            </Text>
          ) : null}
        </View>

        <Card style={styles.pointsCard}>
          <Text style={font.muted}>Vitória neste modo vale</Text>
          <Text style={styles.points}>+{points} pts</Text>
        </Card>

        <Button
          title="Jogar"
          icon="play"
          onPress={() => navigation.navigate('SoloGame', { difficulty, size, timed })}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { padding: 20, gap: 18, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  group: { gap: 8 },
  pointsCard: { alignItems: 'center', gap: 2 },
  points: { fontSize: 28, fontWeight: '800', color: colors.accent },
});
