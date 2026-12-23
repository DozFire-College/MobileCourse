// Логика калькулятора: чистые функции, без React.

export type Operator = '+' | '−' | '×' | '÷';

export type Action =
  | { type: 'digit'; digit: string }
  | { type: 'decimal' }
  | { type: 'operator'; operator: Operator }
  | { type: 'percent' }
  | { type: 'sign' }
  | { type: 'backspace' }
  | { type: 'clear' }
  | { type: 'equals' };

type Step = { value: string; operator: Operator };

export type State = {
  /** Уже введённые числа вместе с оператором, который стоит после них. */
  steps: Step[];
  /** Число, которое вводится сейчас. null — оператор нажат, числа ещё нет. */
  current: string | null;
  /** true, если current — результат вычисления, а не ручной ввод. */
  computed: boolean;
  /** Выражение, которое показываем над результатом после «=». */
  finished: string | null;
  error: string | null;
};

export const initialState: State = {
  steps: [],
  current: '0',
  computed: false,
  finished: null,
  error: null,
};

const MAX_DIGITS = 12;
const DIVISION_BY_ZERO = 'На ноль делить нельзя';
const TOO_LARGE = 'Слишком большое число';

export function reducer(state: State, action: Action): State {
  // После ошибки любая клавиша начинает с чистого листа.
  if (state.error) {
    state = initialState;
  }

  switch (action.type) {
    case 'clear':
      return initialState;

    case 'digit': {
      if (state.current === null || state.computed) {
        return typing(state, action.digit);
      }
      if (state.current === '0') return typing(state, action.digit);
      if (state.current === '-0') return typing(state, '-' + action.digit);
      if (state.current.replace(/\D/g, '').length >= MAX_DIGITS) return state;
      return typing(state, state.current + action.digit);
    }

    case 'decimal': {
      if (state.current === null || state.computed) return typing(state, '0.');
      if (state.current.includes('.')) return state;
      return typing(state, state.current + '.');
    }

    case 'sign': {
      if (state.current === null) return typing(state, '-0');
      const current = state.current.startsWith('-')
        ? state.current.slice(1)
        : '-' + state.current;
      return { ...state, current, finished: null };
    }

    case 'backspace': {
      if (state.current === null) {
        // Стираем оператор и возвращаемся к числу перед ним.
        const last = state.steps[state.steps.length - 1];
        return { ...typing(state, last.value), steps: state.steps.slice(0, -1) };
      }
      if (state.computed) return typing(state, '0');
      const shorter = state.current.slice(0, -1);
      return typing(state, shorter === '' || shorter === '-' ? '0' : shorter);
    }

    case 'operator': {
      if (state.current === null) {
        // Два оператора подряд: последний заменяет предыдущий.
        const steps = state.steps.slice();
        steps[steps.length - 1] = {
          ...steps[steps.length - 1],
          operator: action.operator,
        };
        return { ...state, steps };
      }
      const value = clean(state.current);
      return {
        ...initialState,
        steps: [...state.steps, { value, operator: action.operator }],
        current: null,
      };
    }

    case 'percent': {
      if (state.current === null) return state;
      const last = state.steps[state.steps.length - 1];
      let value = Number(state.current) / 100;
      // 200 + 10 % = 220: при сложении и вычитании процент берётся от суммы слева.
      if (last && (last.operator === '+' || last.operator === '−')) {
        value *= evaluate(state.steps.slice(0, -1), last.value);
      }
      if (!Number.isFinite(value)) return fail(DIVISION_BY_ZERO, null);
      return settle(state, value, null);
    }

    case 'equals': {
      if (state.steps.length === 0) return state;
      let steps = state.steps;
      let lastValue = state.current;
      if (lastValue === null) {
        // «5 + =» считаем как «5 =».
        lastValue = steps[steps.length - 1].value;
        steps = steps.slice(0, -1);
      }
      lastValue = clean(lastValue);
      const expression = formatExpression(steps, lastValue) + ' =';
      if (dividesByZero(steps, lastValue)) return fail(DIVISION_BY_ZERO, expression);
      const value = evaluate(steps, lastValue);
      if (!Number.isFinite(value)) return fail(TOO_LARGE, expression);
      return settle({ ...state, steps: [] }, value, expression);
    }
  }
}

function typing(state: State, current: string): State {
  return { ...state, current, computed: false, finished: null };
}

function settle(state: State, value: number, finished: string | null): State {
  return { ...state, current: toEntry(value), computed: true, finished };
}

function fail(error: string, finished: string | null): State {
  return { ...initialState, error, finished };
}

/** Считает выражение: сначала × и ÷, потом + и −. */
function evaluate(steps: Step[], last: string): number {
  let sum = 0;
  let term = Number(steps.length > 0 ? steps[0].value : last);

  steps.forEach((step, index) => {
    const next = Number(index + 1 < steps.length ? steps[index + 1].value : last);
    switch (step.operator) {
      case '×':
        term *= next;
        break;
      case '÷':
        term /= next;
        break;
      case '+':
        sum += term;
        term = next;
        break;
      case '−':
        sum += term;
        term = -next;
        break;
    }
  });
  return sum + term;
}

function dividesByZero(steps: Step[], last: string): boolean {
  return steps.some((step, index) => {
    const next = index + 1 < steps.length ? steps[index + 1].value : last;
    return step.operator === '÷' && Number(next) === 0;
  });
}

/** Число → строка. Округление до 12 знаков убирает хвосты вида 0.30000000000000004. */
function toEntry(value: number): string {
  const rounded = Number(value.toPrecision(MAX_DIGITS));
  if (rounded === 0) return '0';
  const size = Math.abs(rounded);
  if (size >= 1e12 || size < 1e-6) {
    return String(Number(rounded.toPrecision(8)).toExponential());
  }
  return String(rounded);
}

/** «5.» → «5», «-0» → «0». */
function clean(entry: string): string {
  return toEntry(Number(entry));
}

/** Русская запись числа: 1234.5 → «1 234,5». */
export function formatNumber(entry: string): string {
  const [mantissa, exponent] = entry.split('e');
  const negative = mantissa.startsWith('-');
  const [whole, fraction] = mantissa.replace('-', '').split('.');
  let text = whole.replace(/\B(?=(\d{3})+$)/g, '\u00A0');
  if (fraction !== undefined) text += ',' + fraction;
  if (exponent !== undefined) text += 'e' + exponent.replace('-', '−');
  return (negative ? '−' : '') + text;
}

function formatExpression(steps: Step[], last: string | null): string {
  const parts = steps.flatMap((step) => [formatNumber(step.value), step.operator]);
  if (last !== null) parts.push(formatNumber(last));
  return parts.join(' ');
}

/** Две строки экрана: выражение сверху и крупное число снизу. */
export function getDisplay(state: State): { expression: string; value: string } {
  const expression = state.finished ?? formatExpression(state.steps, null);
  if (state.error) return { expression, value: state.error };
  const entry = state.current ?? state.steps[state.steps.length - 1].value;
  return { expression, value: formatNumber(entry) };
}
