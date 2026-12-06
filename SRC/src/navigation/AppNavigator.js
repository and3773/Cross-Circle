import { ActivityIndicator, Text, View } from 'react-native';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { colors, font } from '../theme';
import { useAuth } from '../context/AuthContext';
import { isFirebaseConfigured } from '../config/firebase';
import { logout } from '../services/authService';

import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import HomeScreen from '../screens/HomeScreen';
import SoloGameScreen from '../screens/SoloGameScreen';
import MultiplayerScreen from '../screens/MultiplayerScreen';
import NewMatchScreen from '../screens/NewMatchScreen';
import MatchScreen from '../screens/MatchScreen';
import RankingScreen from '../screens/RankingScreen';
import ProfileScreen from '../screens/ProfileScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.bg,
    card: colors.surface,
    border: colors.border,
    primary: colors.accent,
    text: colors.text,
  },
};

const stackOptions = {
  headerStyle: { backgroundColor: colors.bg },
  headerTintColor: colors.text,
  headerShadowVisible: false,
  contentStyle: { backgroundColor: colors.bg },
  headerBackButtonDisplayMode: 'minimal',
};

const TAB_ICONS = {
  Jogar: 'grid-outline',
  Duelos: 'people-outline',
  Ranking: 'trophy-outline',
  Perfil: 'person-outline',
};

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarIcon: ({ color, size }) => (
          <Ionicons name={TAB_ICONS[route.name]} size={size} color={color} />
        ),
      })}
    >
      <Tab.Screen name="Jogar" component={HomeScreen} />
      <Tab.Screen name="Duelos" component={MultiplayerScreen} />
      <Tab.Screen name="Ranking" component={RankingScreen} />
      <Tab.Screen name="Perfil" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

function Centered({ children }) {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.bg,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        gap: 12,
      }}
    >
      {children}
    </View>
  );
}

export default function AppNavigator() {
  const { user, profile, initializing } = useAuth();

  if (!isFirebaseConfigured) {
    return (
      <Centered>
        <Text style={font.h2}>Firebase não configurado</Text>
        <Text style={[font.muted, { textAlign: 'center' }]}>
          Copie o arquivo .env.example para .env, preencha com as chaves do seu projeto Firebase e
          reinicie o Expo (npx expo start -c).
        </Text>
      </Centered>
    );
  }

  // Espera a autenticação e, se logado, o perfil do Firestore.
  if (initializing || (user && !profile)) {
    return (
      <Centered>
        <ActivityIndicator color={colors.accent} size="large" />
        {user ? (
          <Text style={[font.muted, { marginTop: 24 }]} onPress={logout}>
            Carregando perfil... (toque para sair)
          </Text>
        ) : null}
      </Centered>
    );
  }

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator screenOptions={stackOptions}>
        {user ? (
          <>
            <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
            <Stack.Screen name="SoloGame" component={SoloGameScreen} options={{ title: 'Solo' }} />
            <Stack.Screen name="NewMatch" component={NewMatchScreen} options={{ title: 'Novo duelo' }} />
            <Stack.Screen name="Match" component={MatchScreen} options={{ title: 'Duelo' }} />
          </>
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Register" component={RegisterScreen} options={{ title: '' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
