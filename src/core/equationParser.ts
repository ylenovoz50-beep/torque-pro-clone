/**
 * Torque Pro Equation Parser (Safe Recursive-Descent Evaluator)
 * Zero eval() / Function() — safe for sandboxed & Android WebView environments.
 *
 * Supported syntax from Torque Pro 1.12.108 specification:
 *  - Byte variables: A..Z (0..255), multi-frame lowercase k, l, m, q, r (indices 10,11,12,16,17)
 *  - Standard PID references: [0C], [0D], [05], ... (Mode 01 hex PIDs)
 *  - Bit test: {A:n} -> 1 if bit n of byte A is set, else 0
 *  - Named sensor cross-reference: val{Long Name}
 *  - Signed(expr) helper: Signed(A) -> 8-bit signed (-128..127), Signed(x, 16) -> 16-bit signed
 *  - Functions: ABS, MIN, MAX, ROUND, INT, FLOOR, CEIL, SQRT, POW, CLAMP
 *  - Operators: +, -, *, /, %, ^ (power), <<, >>, &, |, parentheses
 */

export interface EquationContext {
  /** Raw response bytes: index 0 = A, 1 = B, 2 = C, ... */
  bytes: number[];
  /** Standard Mode 01 PID values keyed by uppercase 2-char hex e.g. '0C' -> RPM */
  standardPids?: Record<string, number>;
  /** Computed custom/standard sensor values keyed by long name (case-insensitive) */
  namedSensors?: Record<string, number>;
}

const MULTI_FRAME_MAP: Record<string, number> = {
  k: 10,
  l: 11,
  m: 12,
  n: 13,
  o: 14,
  p: 15,
  q: 16,
  r: 17,
  s: 18,
  t: 19,
  u: 20,
  v: 21,
  w: 22,
  x: 23,
  y: 24,
  z: 25
};

function toSigned8(v: number): number {
  const byte = Math.trunc(v) & 0xff;
  return byte >= 128 ? byte - 256 : byte;
}

function toSigned16(v: number): number {
  const word = Math.trunc(v) & 0xffff;
  return word >= 32768 ? word - 65536 : word;
}

function getByte(ctx: EquationContext, token: string): number {
  if (token.length === 1) {
    const code = token.charCodeAt(0);
    if (code >= 65 && code <= 90) {
      const idx = code - 65;
      return ctx.bytes[idx] ?? 0;
    }
    if (token in MULTI_FRAME_MAP) {
      const idx = MULTI_FRAME_MAP[token];
      return ctx.bytes[idx] ?? 0;
    }
  }
  return 0;
}

function preprocess(raw: string, ctx: EquationContext): string {
  let expr = raw.trim();

  // Replace val{Long Name}
  expr = expr.replace(/val\{([^}]+)\}/gi, (_, name: string) => {
    const key = name.trim().toLowerCase();
    const map = ctx.namedSensors ?? {};
    for (const k of Object.keys(map)) {
      if (k.toLowerCase() === key) {
        return String(map[k] ?? 0);
      }
    }
    return '0';
  });

  // Replace {A:n} bit test
  expr = expr.replace(/\{([A-Za-z]):(\d+)\}/g, (_, byteName: string, bitStr: string) => {
    const byteVal = getByte(ctx, byteName);
    const bit = parseInt(bitStr, 10);
    if (Number.isNaN(bit) || bit < 0 || bit > 31) return '0';
    return ((byteVal >> bit) & 1) === 1 ? '1' : '0';
  });

  // Replace [hh] Mode 01 PID reference
  expr = expr.replace(/\[([0-9A-Fa-f]{2})\]/g, (_, hex: string) => {
    const key = hex.toUpperCase();
    const val = ctx.standardPids?.[key];
    return val !== undefined && Number.isFinite(val) ? String(val) : '0';
  });

  // Replace common Torque shorthand: 256*A or A*256 is already standard; handle implicit mul like 2A -> 2*A
  expr = expr.replace(/(\d)([A-Z]\b)/g, '$1*$2');

  return expr;
}

type Token =
  | { type: 'num'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' };

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Two-character operators
    const two = expr.slice(i, i + 2);
    if (two === '<<' || two === '>>' || two === '**') {
      tokens.push({ type: 'op', value: two });
      i += 2;
      continue;
    }

    if ('+-*/%^&|'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i++;
      continue;
    }

    // Hex literal 0xFF
    if (ch === '0' && (expr[i + 1] === 'x' || expr[i + 1] === 'X')) {
      let j = i + 2;
      while (j < expr.length && /[0-9a-fA-F]/.test(expr[j])) j++;
      tokens.push({ type: 'num', value: parseInt(expr.slice(i + 2, j), 16) });
      i = j;
      continue;
    }

    // Decimal number
    if (/[0-9.]/.test(ch)) {
      let j = i;
      while (j < expr.length && /[0-9.]/.test(expr[j])) j++;
      const num = parseFloat(expr.slice(i, j));
      if (Number.isNaN(num)) throw new Error(`Invalid number near "${expr.slice(i, j)}"`);
      tokens.push({ type: 'num', value: num });
      i = j;
      continue;
    }

    // Identifier / byte variable / function
    if (/[A-Za-z_]/.test(ch)) {
      let j = i;
      while (j < expr.length && /[A-Za-z0-9_]/.test(expr[j])) j++;
      tokens.push({ type: 'ident', value: expr.slice(i, j) });
      i = j;
      continue;
    }

    throw new Error(`Unexpected character "${ch}" at position ${i}`);
  }

  return tokens;
}

class Parser {
  private pos = 0;

  constructor(private readonly tokens: Token[], private readonly ctx: EquationContext) {}

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private consume(): Token {
    const t = this.tokens[this.pos++];
    if (!t) throw new Error('Unexpected end of equation');
    return t;
  }

  parse(): number {
    if (this.tokens.length === 0) return 0;
    const val = this.parseBitwiseOr();
    if (this.pos < this.tokens.length) {
      throw new Error(`Unexpected token after expression`);
    }
    return Number.isFinite(val) ? val : 0;
  }

  private parseBitwiseOr(): number {
    let left = this.parseBitwiseAnd();
    while (this.peek()?.type === 'op' && (this.peek() as { value: string }).value === '|') {
      this.consume();
      left = Math.trunc(left) | Math.trunc(this.parseBitwiseAnd());
    }
    return left;
  }

  private parseBitwiseAnd(): number {
    let left = this.parseShift();
    while (this.peek()?.type === 'op' && (this.peek() as { value: string }).value === '&') {
      this.consume();
      left = Math.trunc(left) & Math.trunc(this.parseShift());
    }
    return left;
  }

  private parseShift(): number {
    let left = this.parseAdditive();
    while (
      this.peek()?.type === 'op' &&
      ((this.peek() as { value: string }).value === '<<' ||
        (this.peek() as { value: string }).value === '>>')
    ) {
      const op = (this.consume() as { value: string }).value;
      const right = Math.trunc(this.parseAdditive());
      left = op === '<<' ? Math.trunc(left) << right : Math.trunc(left) >> right;
    }
    return left;
  }

  private parseAdditive(): number {
    let left = this.parseMultiplicative();
    while (
      this.peek()?.type === 'op' &&
      ((this.peek() as { value: string }).value === '+' ||
        (this.peek() as { value: string }).value === '-')
    ) {
      const op = (this.consume() as { value: string }).value;
      const right = this.parseMultiplicative();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  private parseMultiplicative(): number {
    let left = this.parsePower();
    while (
      this.peek()?.type === 'op' &&
      ((this.peek() as { value: string }).value === '*' ||
        (this.peek() as { value: string }).value === '/' ||
        (this.peek() as { value: string }).value === '%')
    ) {
      const op = (this.consume() as { value: string }).value;
      const right = this.parsePower();
      if (op === '*') left *= right;
      else if (op === '/') left = right === 0 ? 0 : left / right;
      else left = right === 0 ? 0 : left % right;
    }
    return left;
  }

  private parsePower(): number {
    const base = this.parseUnary();
    if (
      this.peek()?.type === 'op' &&
      ((this.peek() as { value: string }).value === '^' ||
        (this.peek() as { value: string }).value === '**')
    ) {
      this.consume();
      return Math.pow(base, this.parsePower());
    }
    return base;
  }

  private parseUnary(): number {
    const t = this.peek();
    if (t?.type === 'op' && t.value === '+') {
      this.consume();
      return this.parseUnary();
    }
    if (t?.type === 'op' && t.value === '-') {
      this.consume();
      return -this.parseUnary();
    }
    return this.parsePrimary();
  }

  private parsePrimary(): number {
    const t = this.consume();

    if (t.type === 'num') return t.value;

    if (t.type === 'lparen') {
      const val = this.parseBitwiseOr();
      const close = this.consume();
      if (close.type !== 'rparen') throw new Error('Missing closing parenthesis');
      return val;
    }

    if (t.type === 'ident') {
      // Function call
      if (this.peek()?.type === 'lparen') {
        this.consume();
        const args: number[] = [];
        if (this.peek()?.type !== 'rparen') {
          args.push(this.parseBitwiseOr());
          while (this.peek()?.type === 'comma') {
            this.consume();
            args.push(this.parseBitwiseOr());
          }
        }
        const close = this.consume();
        if (close.type !== 'rparen') throw new Error(`Missing ')' for function ${t.value}`);
        return this.evalFunction(t.value, args);
      }

      // Single-letter byte variable (A..Z or multi-frame k..z)
      if (t.value.length === 1) {
        return getByte(this.ctx, t.value);
      }

      throw new Error(`Unknown identifier "${t.value}"`);
    }

    throw new Error('Invalid syntax in equation');
  }

  private evalFunction(name: string, args: number[]): number {
    const fn = name.toLowerCase();
    const a = args[0] ?? 0;
    const b = args[1] ?? 0;
    const c = args[2] ?? 0;

    switch (fn) {
      case 'signed':
        return b === 16 ? toSigned16(a) : toSigned8(a);
      case 'abs':
        return Math.abs(a);
      case 'min':
        return args.length ? Math.min(...args) : 0;
      case 'max':
        return args.length ? Math.max(...args) : 0;
      case 'round':
        return Math.round(a);
      case 'int':
      case 'floor':
        return Math.floor(a);
      case 'ceil':
        return Math.ceil(a);
      case 'sqrt':
        return a < 0 ? 0 : Math.sqrt(a);
      case 'pow':
        return Math.pow(a, b);
      case 'clamp':
        return Math.min(Math.max(a, b), c);
      default:
        throw new Error(`Unsupported function "${name}"`);
    }
  }
}

export function evaluateEquation(equation: string, ctx: EquationContext): number {
  const prepared = preprocess(equation, ctx);
  const tokens = tokenize(prepared);
  return new Parser(tokens, ctx).parse();
}

export function validateEquation(equation: string): { valid: boolean; error?: string; sample?: number } {
  try {
    const sample = evaluateEquation(equation, {
      bytes: [12, 80, 128, 64, 100, 50, 25, 10, 5, 1, 20, 30, 40, 50, 60, 70, 80, 90],
      standardPids: { '0C': 2400, '0D': 80, '05': 90, '0F': 32, '10': 14.5 },
      namedSensors: { 'Engine RPM': 2400, 'Speed': 80 }
    });
    return { valid: true, sample };
  } catch (err) {
    return { valid: false, error: err instanceof Error ? err.message : 'Invalid equation' };
  }
}
