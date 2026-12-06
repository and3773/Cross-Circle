import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { colors, radius } from '../theme';
import { Mark } from './Marks';

/**
 * Tabuleiro genérico N x N.
 * board: array de '', 'X' ou 'O'; winningLine: índices destacados no fim da partida.
 */
export default function Board({ board, size, onPress, disabled, winningLine }) {
  const { width } = useWindowDimensions();
  const boardWidth = Math.min(width - 40, 420);
  const gap = 8;
  const cellSize = (boardWidth - gap * (size - 1)) / size;
  const highlight = new Set(winningLine ?? []);
  const finished = Boolean(winningLine);

  return (
    <View style={[styles.board, { width: boardWidth, gap }]}>
      {board.map((value, i) => {
        const isWin = highlight.has(i);
        return (
          <Pressable
            key={i}
            accessibilityLabel={`Casa ${i + 1}${value ? `, ${value}` : ''}`}
            disabled={disabled || value !== ''}
            onPress={() => onPress?.(i)}
            style={({ pressed }) => [
              styles.cell,
              { width: cellSize, height: cellSize },
              isWin && { borderColor: value === 'X' ? colors.cross : colors.circle, borderWidth: 2 },
              pressed && { backgroundColor: colors.surfaceAlt },
            ]}
          >
            {value ? (
              <Mark symbol={value} size={cellSize * 0.5} dim={finished && !isWin} />
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignSelf: 'center',
  },
  cell: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
