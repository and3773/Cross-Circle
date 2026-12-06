export const colors = {
  bg: '#0F1117',
  surface: '#181B24',
  surfaceAlt: '#20242F',
  border: '#2A2F3C',
  text: '#F4F5F8',
  textMuted: '#8A90A2',
  cross: '#FF5C7A', // X
  circle: '#3FD8C8', // O
  accent: '#7C8CFF',
  success: '#4ADE80',
  warning: '#FBBF24',
  danger: '#F87171',
};

export const radius = { sm: 10, md: 16, lg: 24 };

export const spacing = (n) => n * 4;

export const font = {
  title: { fontSize: 30, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
  h2: { fontSize: 20, fontWeight: '700', color: colors.text },
  body: { fontSize: 15, color: colors.text },
  muted: { fontSize: 13, color: colors.textMuted },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
};
