import { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { colors } from '../theme';

/** X desenhado com duas barras, com animação de entrada. */
export function CrossMark({ size = 48, animated = true, dim = false }) {
  const scale = useRef(new Animated.Value(animated ? 0.3 : 1)).current;
  useEffect(() => {
    if (animated) Animated.spring(scale, { toValue: 1, friction: 5, useNativeDriver: true }).start();
  }, []);
  const thickness = Math.max(4, size * 0.16);
  const bar = {
    position: 'absolute',
    width: size,
    height: thickness,
    borderRadius: thickness / 2,
    backgroundColor: colors.cross,
  };
  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: dim ? 0.35 : 1,
        transform: [{ scale }],
      }}
    >
      <View style={[bar, { transform: [{ rotate: '45deg' }] }]} />
      <View style={[bar, { transform: [{ rotate: '-45deg' }] }]} />
    </Animated.View>
  );
}

/** O desenhado como um anel, com animação de entrada. */
export function CircleMark({ size = 48, animated = true, dim = false }) {
  const scale = useRef(new Animated.Value(animated ? 0.3 : 1)).current;
  useEffect(() => {
    if (animated) Animated.spring(scale, { toValue: 1, friction: 5, useNativeDriver: true }).start();
  }, []);
  const thickness = Math.max(4, size * 0.16);
  return (
    <Animated.View
      style={{
        width: size * 0.92,
        height: size * 0.92,
        borderRadius: size,
        borderWidth: thickness,
        borderColor: colors.circle,
        opacity: dim ? 0.35 : 1,
        transform: [{ scale }],
      }}
    />
  );
}

export function Mark({ symbol, ...props }) {
  if (symbol === 'X') return <CrossMark {...props} />;
  if (symbol === 'O') return <CircleMark {...props} />;
  return null;
}

export function Logo({ size = 40 }) {
  return (
    <View style={{ flexDirection: 'row', gap: size * 0.35, alignItems: 'center' }}>
      <CrossMark size={size} />
      <CircleMark size={size} />
    </View>
  );
}
