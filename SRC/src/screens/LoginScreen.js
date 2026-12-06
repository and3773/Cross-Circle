import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Input } from '../components/UI';
import { Logo } from '../components/Marks';
import { colors, font } from '../theme';
import { friendlyError, login, resetPassword } from '../services/authService';

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin() {
    setError('');
    if (!email || !password) {
      setError('Preencha e-mail e senha.');
      return;
    }
    setLoading(true);
    try {
      await login(email, password); // a navegação muda sozinha quando o usuário autentica
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleReset() {
    if (!email) {
      setError('Digite seu e-mail para receber o link de redefinição.');
      return;
    }
    try {
      await resetPassword(email);
      Alert.alert('Pronto', 'Enviamos um link de redefinição de senha para o seu e-mail.');
    } catch (err) {
      setError(friendlyError(err));
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Logo size={44} />
            <Text style={[font.title, { marginTop: 20 }]}>Cross & Circle</Text>
            <Text style={[font.muted, { textAlign: 'center', marginTop: 6 }]}>
              O confronto clássico entre X e O, repensado.
            </Text>
          </View>

          <View style={{ gap: 16 }}>
            <Input
              label="E-mail"
              placeholder="voce@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              value={email}
              onChangeText={setEmail}
            />
            <Input
              label="Senha"
              placeholder="Sua senha"
              secureTextEntry
              autoCapitalize="none"
              value={password}
              onChangeText={setPassword}
              onSubmitEditing={handleLogin}
            />
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Button title="Entrar" onPress={handleLogin} loading={loading} />
            <Button title="Esqueci minha senha" variant="ghost" onPress={handleReset} />
          </View>

          <View style={styles.footer}>
            <Text style={font.muted}>Ainda não tem conta?</Text>
            <Button
              title="Criar conta"
              variant="secondary"
              onPress={() => navigation.navigate('Register')}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { flexGrow: 1, padding: 24, justifyContent: 'center', gap: 32 },
  header: { alignItems: 'center' },
  error: { color: colors.danger, textAlign: 'center' },
  footer: { gap: 10, alignItems: 'stretch' },
});
