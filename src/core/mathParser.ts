// Safe recursive-descent mathematical expression parser & evaluator.
// Never uses eval() or new Function().

export type TokenType = 'number' | 'ident' | 'op' | 'lparen' | 'rparen' | 'comma' | 'eof';

interface Token {
  type: TokenType;
  value: string;
}

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  π: Math.PI,
  e: Math.E,
  tau: Math.PI * 2,
  τ: Math.PI * 2,
  phi: (1 + Math.sqrt(5)) / 2,
};

const FUNCTIONS: Record<string, (...args: number[]) => number> = {
  sin: (x) => Math.sin(x),
  cos: (x) => Math.cos(x),
  tan: (x) => Math.tan(x),
  csc: (x) => 1 / Math.sin(x),
  sec: (x) => 1 / Math.cos(x),
  cot: (x) => 1 / Math.tan(x),
  asin: (x) => Math.asin(x),
  arcsin: (x) => Math.asin(x),
  acos: (x) => Math.acos(x),
  arccos: (x) => Math.acos(x),
  atan: (x) => Math.atan(x),
  arctan: (x) => Math.atan(x),
  atan2: (y, x) => Math.atan2(y, x),
  sinh: (x) => Math.sinh(x),
  cosh: (x) => Math.cosh(x),
  tanh: (x) => Math.tanh(x),
  sqrt: (x) => Math.sqrt(x),
  cbrt: (x) => Math.cbrt(x),
  abs: (x) => Math.abs(x),
  ln: (x) => Math.log(x),
  log: (x, base) => (base !== undefined ? Math.log(x) / Math.log(base) : Math.log10(x)),
  log10: (x) => Math.log10(x),
  log2: (x) => Math.log2(x),
  exp: (x) => Math.exp(x),
  floor: (x) => Math.floor(x),
  ceil: (x) => Math.ceil(x),
  round: (x) => Math.round(x),
  sign: (x) => Math.sign(x),
  sgn: (x) => Math.sign(x),
  min: (...args) => Math.min(...args),
  max: (...args) => Math.max(...args),
  pow: (a, b) => Math.pow(a, b),
  mod: (a, b) => ((a % b) + b) % b,
  rad: (deg) => (deg * Math.PI) / 180,
  deg: (rad) => (rad * 180) / Math.PI,
};

type ASTNode =
  | { type: 'num'; value: number }
  | { type: 'var'; name: string }
  | { type: 'unary'; op: string; arg: ASTNode }
  | { type: 'binary'; op: string; left: ASTNode; right: ASTNode }
  | { type: 'call'; name: string; args: ASTNode[] };

function normalizeUnicode(raw: string): string {
  return raw
    .replace(/×/g, '*')
    .replace(/·/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/√\(/g, 'sqrt(')
    .replace(/√([0-9a-zA-Z.]+)/g, 'sqrt($1)')
    .replace(/π/g, 'pi')
    .replace(/τ/g, 'tau');
}

function tokenize(input: string): Token[] {
  const s = normalizeUnicode(input);
  const raw: Token[] = [];
  let i = 0;

  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(s[i + 1] ?? ''))) {
      let num = '';
      while (i < s.length && /[0-9.]/.test(s[i])) {
        num += s[i++];
      }
      if ((s[i] === 'e' || s[i] === 'E') && /[0-9+-]/.test(s[i + 1] ?? '')) {
        num += s[i++];
        if (s[i] === '+' || s[i] === '-') num += s[i++];
        while (i < s.length && /[0-9]/.test(s[i])) num += s[i++];
      }
      raw.push({ type: 'number', value: num });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let id = '';
      while (i < s.length && /[a-zA-Z0-9_]/.test(s[i])) {
        id += s[i++];
      }
      raw.push({ type: 'ident', value: id });
      continue;
    }
    if ('+-*/^%!'.includes(ch)) {
      raw.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (ch === '(') {
      raw.push({ type: 'lparen', value: ch });
      i++;
      continue;
    }
    if (ch === ')') {
      raw.push({ type: 'rparen', value: ch });
      i++;
      continue;
    }
    if (ch === ',') {
      raw.push({ type: 'comma', value: ch });
      i++;
      continue;
    }
    throw new Error(`Unexpected character: "${ch}"`);
  }

  // Insert implicit multiplication tokens (e.g. 2x, 3sin(x), (x+1)(x-1), x(x+1))
  const tokens: Token[] = [];
  for (let idx = 0; idx < raw.length; idx++) {
    const cur = raw[idx];
    const prev = tokens[tokens.length - 1];
    if (prev) {
      const prevEndsValue =
        prev.type === 'number' ||
        prev.type === 'rparen' ||
        (prev.type === 'op' && prev.value === '!') ||
        (prev.type === 'ident' && !(cur.type === 'lparen' && FUNCTIONS[prev.value.toLowerCase()]));
      const curStartsValue =
        cur.type === 'number' || cur.type === 'ident' || cur.type === 'lparen';
      if (prevEndsValue && curStartsValue) {
        // Avoid turning "x (" into "x * (" if x is a known function
        const prevIsFunc = prev.type === 'ident' && cur.type === 'lparen' && Boolean(FUNCTIONS[prev.value.toLowerCase()]);
        if (!prevIsFunc) {
          tokens.push({ type: 'op', value: '*' });
        }
      }
    }
    tokens.push(cur);
  }
  tokens.push({ type: 'eof', value: '' });
  return tokens;
}

class Parser {
  private pos = 0;
  constructor(private tokens: Token[]) {}

  private peek(): Token {
    return this.tokens[this.pos] ?? { type: 'eof', value: '' };
  }

  private consume(): Token {
    return this.tokens[this.pos++] ?? { type: 'eof', value: '' };
  }

  parse(): ASTNode {
    const node = this.parseAddSub();
    if (this.peek().type !== 'eof') {
      throw new Error(`Unexpected token: "${this.peek().value}"`);
    }
    return node;
  }

  private parseAddSub(): ASTNode {
    let left = this.parseMulDiv();
    while (this.peek().type === 'op' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.consume().value;
      const right = this.parseMulDiv();
      left = { type: 'binary', op, left, right };
    }
    return left;
  }

  private parseMulDiv(): ASTNode {
    let left = this.parseUnary();
    while (
      this.peek().type === 'op' &&
      (this.peek().value === '*' || this.peek().value === '/' || this.peek().value === '%')
    ) {
      const op = this.consume().value;
      const right = this.parseUnary();
      left = { type: 'binary', op, left, right };
    }
    return left;
  }

  private parseUnary(): ASTNode {
    if (this.peek().type === 'op' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.consume().value;
      const arg = this.parseUnary();
      return { type: 'unary', op, arg };
    }
    return this.parsePower();
  }

  private parsePower(): ASTNode {
    const base = this.parsePostfix();
    if (this.peek().type === 'op' && this.peek().value === '^') {
      this.consume();
      // Right associative: 2^3^2 = 2^(3^2), and -x^2 is handled in parseUnary above
      const exp = this.parseUnary();
      return { type: 'binary', op: '^', left: base, right: exp };
    }
    return base;
  }

  private parsePostfix(): ASTNode {
    let node = this.parsePrimary();
    while (this.peek().type === 'op' && this.peek().value === '!') {
      this.consume();
      node = { type: 'unary', op: '!', arg: node };
    }
    return node;
  }

  private parsePrimary(): ASTNode {
    const tok = this.peek();
    if (tok.type === 'number') {
      this.consume();
      const val = parseFloat(tok.value);
      if (!Number.isFinite(val)) throw new Error(`Invalid number: "${tok.value}"`);
      return { type: 'num', value: val };
    }
    if (tok.type === 'ident') {
      this.consume();
      if (this.peek().type === 'lparen') {
        this.consume();
        const args: ASTNode[] = [];
        if (this.peek().type !== 'rparen') {
          args.push(this.parseAddSub());
          while (this.peek().type === 'comma') {
            this.consume();
            args.push(this.parseAddSub());
          }
        }
        if (this.peek().type !== 'rparen') {
          throw new Error(`Missing closing parenthesis for ${tok.value}(...)`);
        }
        this.consume();
        return { type: 'call', name: tok.value.toLowerCase(), args };
      }
      return { type: 'var', name: tok.value };
    }
    if (tok.type === 'lparen') {
      this.consume();
      const inner = this.parseAddSub();
      if (this.peek().type !== 'rparen') {
        throw new Error('Missing closing parenthesis ")"');
      }
      this.consume();
      return inner;
    }
    throw new Error(`Unexpected token: "${tok.value || 'end of input'}"`);
  }
}

function factorial(n: number): number {
  if (n < 0 || !Number.isFinite(n)) return NaN;
  if (n > 170) return Infinity;
  if (Math.abs(n - Math.round(n)) > 1e-9) {
    // Lanczos approximation for non-integers (Gamma(n+1))
    return gamma(n + 1);
  }
  const k = Math.round(n);
  let res = 1;
  for (let i = 2; i <= k; i++) res *= i;
  return res;
}

function gamma(z: number): number {
  const g = 7;
  const p = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012,
    9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
  z -= 1;
  let x = p[0];
  for (let i = 1; i < g + 2; i++) x += p[i] / (z + i);
  const t = z + g + 0.5;
  return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x;
}

function evalNode(node: ASTNode, scope: Record<string, number>): number {
  switch (node.type) {
    case 'num':
      return node.value;
    case 'var': {
      if (node.name in scope) return scope[node.name];
      const lower = node.name.toLowerCase();
      if (lower in CONSTANTS) return CONSTANTS[lower];
      if (lower in scope) return scope[lower];
      return NaN;
    }
    case 'unary': {
      const v = evalNode(node.arg, scope);
      if (node.op === '-') return -v;
      if (node.op === '+') return v;
      if (node.op === '!') return factorial(v);
      return NaN;
    }
    case 'binary': {
      const l = evalNode(node.left, scope);
      const r = evalNode(node.right, scope);
      switch (node.op) {
        case '+':
          return l + r;
        case '-':
          return l - r;
        case '*':
          return l * r;
        case '/':
          return l / r;
        case '%':
          return l % r;
        case '^':
          return Math.pow(l, r);
        default:
          return NaN;
      }
    }
    case 'call': {
      const fn = FUNCTIONS[node.name];
      if (!fn) return NaN;
      const args = node.args.map((a) => evalNode(a, scope));
      return fn(...args);
    }
  }
}

export interface CompiledExpression {
  evaluate: (scope: Record<string, number>) => number;
  source: string;
}

const compileCache = new Map<string, { compiled?: CompiledExpression; error?: string }>();

export function compileExpression(raw: string): { compiled?: CompiledExpression; error?: string } {
  const key = raw.trim();
  if (!key) return { error: 'Empty expression' };
  const cached = compileCache.get(key);
  if (cached) return cached;

  try {
    const tokens = tokenize(key);
    const ast = new Parser(tokens).parse();
    const compiled: CompiledExpression = {
      source: key,
      evaluate: (scope) => evalNode(ast, scope),
    };
    const result = { compiled };
    if (compileCache.size > 300) compileCache.clear();
    compileCache.set(key, result);
    return result;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Syntax error';
    const result = { error: msg };
    compileCache.set(key, result);
    return result;
  }
}

export function evaluateExpression(raw: string, scope: Record<string, number> = {}): number {
  const { compiled } = compileExpression(raw);
  if (!compiled) return NaN;
  return compiled.evaluate(scope);
}

/** Central-difference numerical derivative f'(x) */
export function numericalDerivative(
  fn: (x: number) => number,
  x: number,
  h = 1e-5
): number {
  const y1 = fn(x + h);
  const y2 = fn(x - h);
  if (!Number.isFinite(y1) || !Number.isFinite(y2)) return NaN;
  return (y1 - y2) / (2 * h);
}

/** Composite Simpson's rule numerical definite integral ∫_a^b f(x) dx */
export function numericalIntegral(
  fn: (x: number) => number,
  a: number,
  b: number,
  subdivisions = 200
): number | null {
  if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(b - a) < 1e-12) return 0;
  const sign = b >= a ? 1 : -1;
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const n = subdivisions % 2 === 0 ? subdivisions : subdivisions + 1;
  const h = (hi - lo) / n;
  let sum = 0;
  for (let i = 0; i <= n; i++) {
    const x = lo + i * h;
    const y = fn(x);
    if (!Number.isFinite(y)) return null;
    const weight = i === 0 || i === n ? 1 : i % 2 === 1 ? 4 : 2;
    sum += weight * y;
  }
  return sign * (h / 3) * sum;
}

/** Scan & refine real roots of f(x) in [xMin, xMax] using sign-change bisection */
export function findRoots(
  fn: (x: number) => number,
  xMin: number,
  xMax: number,
  samples = 400
): number[] {
  const roots: number[] = [];
  const dx = (xMax - xMin) / samples;
  let prevX = xMin;
  let prevY = fn(prevX);

  const pushRoot = (r: number) => {
    const clean = Math.abs(r) < 1e-9 ? 0 : r;
    if (!roots.some((existing) => Math.abs(existing - clean) < Math.max(1e-3, dx * 0.6))) {
      roots.push(clean);
    }
  };

  for (let i = 1; i <= samples; i++) {
    const x = xMin + i * dx;
    const y = fn(x);
    if (Number.isFinite(y) && Math.abs(y) < 1e-10) {
      pushRoot(x);
    } else if (
      Number.isFinite(prevY) &&
      Number.isFinite(y) &&
      Math.abs(prevY) < 1e5 &&
      Math.abs(y) < 1e5 &&
      prevY * y < 0
    ) {
      let lo = prevX;
      let hi = x;
      let flo = prevY;
      for (let iter = 0; iter < 30; iter++) {
        const mid = (lo + hi) * 0.5;
        const fmid = fn(mid);
        if (!Number.isFinite(fmid)) break;
        if (Math.abs(fmid) < 1e-10) {
          lo = mid;
          hi = mid;
          break;
        }
        if (flo * fmid < 0) {
          hi = mid;
        } else {
          lo = mid;
          flo = fmid;
        }
      }
      const root = (lo + hi) * 0.5;
      if (Math.abs(fn(root)) < 0.05) {
        pushRoot(root);
      }
    }
    prevX = x;
    prevY = y;
  }
  return roots.slice(0, 16);
}

/** Find approximate local extrema (where f'(x) changes sign) */
export function findExtrema(
  fn: (x: number) => number,
  xMin: number,
  xMax: number,
  samples = 300
): Array<{ x: number; y: number; kind: 'min' | 'max' }> {
  const df = (x: number) => numericalDerivative(fn, x, Math.max(1e-4, (xMax - xMin) * 1e-4));
  const xs = findRoots(df, xMin, xMax, samples);
  const results: Array<{ x: number; y: number; kind: 'min' | 'max' }> = [];
  const h = Math.max(1e-3, (xMax - xMin) * 1e-3);
  for (const x of xs) {
    const y = fn(x);
    if (!Number.isFinite(y) || Math.abs(y) > 1e6) continue;
    const left = df(x - h);
    const right = df(x + h);
    if (!Number.isFinite(left) || !Number.isFinite(right)) continue;
    if (left < 0 && right > 0) results.push({ x, y, kind: 'min' });
    else if (left > 0 && right < 0) results.push({ x, y, kind: 'max' });
  }
  return results.slice(0, 10);
}

/** Parse high-level command bar inputs into structured intents */
export type ParsedCommand =
  | { kind: 'point'; name?: string; x: number; y: number }
  | { kind: 'point3d'; name?: string; x: number; y: number; z: number }
  | { kind: 'slider'; name: string; value: number }
  | { kind: 'function'; name?: string; expression: string }
  | { kind: 'surface3d'; name?: string; expression: string }
  | { kind: 'circleEq'; name?: string; cx: number; cy: number; r: number }
  | { kind: 'command'; action: string; args: string[] }
  | { kind: 'error'; message: string };

export function parseAlgebraInput(raw: string, scope: Record<string, number> = {}): ParsedCommand {
  const s = raw.trim();
  if (!s) return { kind: 'error', message: 'Empty input' };

  // 1. Named 3D point: P = (1, 2, 3)
  const pt3Match = s.match(/^(?:([A-Za-z]\w*)\s*=\s*)?\(\s*([^,]+)\s*,\s*([^,]+)\s*,\s*([^,]+)\s*\)$/);
  if (pt3Match) {
    const x = evaluateExpression(pt3Match[2], scope);
    const y = evaluateExpression(pt3Match[3], scope);
    const z = evaluateExpression(pt3Match[4], scope);
    if ([x, y, z].every(Number.isFinite)) {
      return { kind: 'point3d', name: pt3Match[1], x, y, z };
    }
    return { kind: 'error', message: 'Invalid 3D point coordinates' };
  }

  // 2. Named or anonymous 2D point: A = (2, 3) or (2, 3)
  const pt2Match = s.match(/^(?:([A-Za-z]\w*)\s*=\s*)?\(\s*([^,]+)\s*,\s*([^,]+)\s*\)$/);
  if (pt2Match) {
    const x = evaluateExpression(pt2Match[2], scope);
    const y = evaluateExpression(pt2Match[3], scope);
    if (Number.isFinite(x) && Number.isFinite(y)) {
      return { kind: 'point', name: pt2Match[1], x, y };
    }
    return { kind: 'error', message: 'Invalid point coordinates' };
  }

  // 3. Geometric commands: segment(A, B), line(A, B), circle(A, 3), midpoint(A, B), angle(A, B, C), distance(A, B), polygon(A, B, C)
  const cmdMatch = s.match(/^(segment|line|ray|vector|circle|midpoint|perp|parallel|angle|distance|polygon|sphere|cube|cone|cylinder)\s*\((.+)\)$/i);
  if (cmdMatch) {
    const action = cmdMatch[1].toLowerCase();
    const args = cmdMatch[2].split(',').map((t) => t.trim()).filter(Boolean);
    return { kind: 'command', action, args };
  }

  // 4. 3D Surface: z = expr or g(x, y) = expr
  const surfMatch = s.match(/^(?:z|([A-Za-z]\w*)\s*\(\s*x\s*,\s*y\s*\))\s*=\s*(.+)$/i);
  if (surfMatch) {
    const expr = surfMatch[2].trim();
    const { error } = compileExpression(expr);
    if (error) return { kind: 'error', message: error };
    return { kind: 'surface3d', name: surfMatch[1], expression: expr };
  }

  // 5. Explicit function: f(x) = expr or y = expr
  const fnMatch = s.match(/^(?:y|([A-Za-z]\w*)\s*\(\s*x\s*\))\s*=\s*(.+)$/i);
  if (fnMatch) {
    const expr = fnMatch[2].trim();
    const { error } = compileExpression(expr);
    if (error) return { kind: 'error', message: error };
    return { kind: 'function', name: fnMatch[1], expression: expr };
  }

  // 6. Slider / constant assignment: a = 2.5
  const sliderMatch = s.match(/^([A-Za-z]\w*)\s*=\s*(.+)$/);
  if (sliderMatch) {
    const name = sliderMatch[1];
    const rhs = sliderMatch[2].trim();
    const val = evaluateExpression(rhs, scope);
    if (Number.isFinite(val) && !/\b[xy]\b/i.test(rhs)) {
      return { kind: 'slider', name, value: val };
    }
    const { error } = compileExpression(rhs);
    if (!error) {
      return { kind: 'function', name, expression: rhs };
    }
    return { kind: 'error', message: error };
  }

  // 7. Bare expression: check if it contains x and y -> surface3d, or x -> function, else numeric slider/error
  const { error } = compileExpression(s);
  if (error) return { kind: 'error', message: error };
  if (/\by\b/.test(s) && /\bx\b/.test(s)) {
    return { kind: 'surface3d', expression: s };
  }
  return { kind: 'function', expression: s };
}
