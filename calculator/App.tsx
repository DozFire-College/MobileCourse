import { StatusBar } from 'expo-status-bar';
import { useReducer } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { getDisplay, initialState, reducer } from './src/calculator';
import { Keypad } from './src/Keypad';
import { colors } from './src/theme';

const MAX_WIDTH = 480;

export default function App() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const { expression, value } = getDisplay(state);
  const { width } = useWindowDimensions();
  const fontSize = state.error ? 34 : valueFontSize(value.length, width);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.screen}>
        <StatusBar style="dark" />
        <View style={styles.content}>
          <View style={styles.display}>
            <Text style={styles.expression} numberOfLines={2} ellipsizeMode="head">
              {expression}
            </Text>
            <Text
              testID="display"
              accessibilityLiveRegion="polite"
              style={[styles.value, { fontSize }]}
              numberOfLines={state.error ? 2 : 1}
              adjustsFontSizeToFit
              maxFontSizeMultiplier={1}
            >
              {value}
            </Text>
          </View>
          <Keypad onPress={dispatch} />
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

/** Подбирает размер шрифта так, чтобы число целиком помещалось в строку. */
function valueFontSize(length: number, screenWidth: number): number {
  const available = Math.min(screenWidth, MAX_WIDTH) - 48; // минус отступы по бокам
  const averageDigitWidth = 0.62; // доля от размера шрифта
  return Math.min(72, Math.floor(available / (length * averageDigitWidth)));
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
    padding: 16,
    gap: 20,
  },
  display: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingHorizontal: 8,
  },
  expression: {
    color: colors.muted,
    fontSize: 22,
    lineHeight: 30,
    minHeight: 30,
    textAlign: 'right',
  },
  value: {
    color: colors.text,
    fontWeight: '300',
    textAlign: 'right',
    fontVariant: ['tabular-nums'],
  },
});
