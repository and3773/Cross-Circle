import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Input } from '../components/UI';
import { colors, font } from '../theme';
import { NAME_REGEX, friendlyError, normalizeName, registerUser } from '../services/authService';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Campos estritamente necessários: nome de jogador (aparece no ranking e nos duelos),
// e-mail e senha (autenticação).
export default function RegisterScreen({ navigation }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [generalError, setGeneralError] = useState('');

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  function validate() {
    const e = {};
    if (!NAME_REGEX.test(normalizeName(form.name)))
      e.name = 'De 3 a 16 caracteres: letras, números, espaço ou _.';
    if (!EMAIL_REGEX.test(form.email.trim())) e.email = 'E-mail inválido.';
    if (form.password.length < 6) e.password = 'Mínimo de 6 caracteres.';
    if (form.confirm !== form.password) e.confirm = 'As senhas não conferem.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleRegister() {
    setGeneralError('');
    if (!validate()) return;
    setLoading(true);
    try {
      await registerUser(form); // ao concluir, o app entra automaticamente
    } catch (err) {
      setGeneralError(friendlyError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View>
            <Text style={font.title}>Criar conta</Text>
            <Text style={[font.muted, { marginTop: 6 }]}>
              Seu nome de jogador aparece no ranking e nos duelos.
            </Text>
          </View>

          <View style={{ gap: 16 }}>
            <Input
              label="Nome de jogador"
              placeholder="ex.: Maria_X"
              autoCapitalize="none"
              maxLength={16}
              value={form.name}
              onChangeText={set('name')}
              error={errors.name}
            />
            <Input
              label="E-mail"
              placeholder="voce@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              value={form.email}
              onChangeText={set('email')}
              error={errors.email}
            />
            <Input
              label="Senha"
              placeholder="Mínimo de 6 caracteres"
              secureTextEntry
              autoCapitalize="none"
              value={form.password}
              onChangeText={set('password')}
              error={errors.password}
            />
            <Input
              label="Confirmar senha"
              placeholder="Repita a senha"
              secureTextEntry
              autoCapitalize="none"
              value={form.confirm}
              onChangeText={set('confirm')}
              error={errors.confirm}
            />
            {generalError ? <Text style={styles.error}>{generalError}</Text> : null}
            <Button title="Cadastrar" onPress={handleRegister} loading={loading} />
            <Button title="Já tenho conta" variant="ghost" onPress={() => navigation.goBack()} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  container: { flexGrow: 1, padding: 24, gap: 28 },
  error: { color: colors.danger, textAlign: 'center' },
});
