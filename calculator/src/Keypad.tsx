import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Action } from './calculator';
import { colors } from './theme';

type Kind = 'digit' | 'utility' | 'operator' | 'equals';
type Key = { label: string; name?: string; kind: Kind; action: Action };

const digit = (value: string): Key => ({
  label: value,
  kind: 'digit',
  action: { type: 'digit', digit: value },
});

// name — то, что произнесёт программа чтения с экрана вместо символа.
const rows: Key[][] = [
  [
    { label: 'C', name: 'Очистить', kind: 'utility', action: { type: 'clear' } },
    { label: '±', name: 'Сменить знак', kind: 'utility', action: { type: 'sign' } },
    { label: '%', name: 'Процент', kind: 'utility', action: { type: 'percent' } },
    { label: '÷', name: 'Разделить', kind: 'operator', action: { type: 'operator', operator: '÷' } },
  ],
  [
    digit('7'),
    digit('8'),
    digit('9'),
    { label: '×', name: 'Умножить', kind: 'operator', action: { type: 'operator', operator: '×' } },
  ],
  [
    digit('4'),
    digit('5'),
    digit('6'),
    { label: '−', name: 'Минус', kind: 'operator', action: { type: 'operator', operator: '−' } },
  ],
  [
    digit('1'),
    digit('2'),
    digit('3'),
    { label: '+', name: 'Плюс', kind: 'operator', action: { type: 'operator', operator: '+' } },
  ],
  [
    digit('0'),
    { label: ',', name: 'Запятая', kind: 'digit', action: { type: 'decimal' } },
    { label: '⌫', name: 'Стереть', kind: 'digit', action: { type: 'backspace' } },
    { label: '=', name: 'Равно', kind: 'equals', action: { type: 'equals' } },
  ],
];

export function Keypad({ onPress }: { onPress: (action: Action) => void }) {
  return (
    <View style={styles.keypad}>
      {rows.map((row, index) => (
        <View key={index} style={styles.row}>
          {row.map((key) => (
            <Pressable
              key={key.label}
              accessibilityRole="button"
              accessibilityLabel={key.name ?? key.label}
              onPress={() => onPress(key.action)}
              style={({ pressed }) => [
                styles.key,
                { backgroundColor: colors[key.kind] },
                pressed && styles.pressed,
              ]}
            >
              <Text
                maxFontSizeMultiplier={1.3}
                style={[
                  styles.label,
                  (key.kind === 'operator' || key.kind === 'equals') && styles.labelOnAccent,
                ]}
              >
                {key.label}
              </Text>
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  keypad: {
    // Клавиатура занимает до двух третей высоты и сжимается на маленьких экранах.
    flex: 2,
    maxHeight: 500,
    gap: 10,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    gap: 10,
  },
  key: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  pressed: {
    opacity: 0.6,
  },
  label: {
    color: colors.text,
    fontSize: 30,
  },
  labelOnAccent: {
    color: colors.onAccent,
  },
});
