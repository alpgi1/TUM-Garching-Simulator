// Small, bounded Java subset for a single method with two int parameters.
// The parser builds typed functions over a fresh local Map for each test.
// There are no loops, dynamic calls, imports or access to host objects.
// Decimal int literals, ASCII names, line/block comments, optional braces,
// local int/boolean declarations, assignments, if/else and return are supported.
export const maxLength = 2000;
export class JavaProblem extends Error {
  constructor(source, offset, message) {
    super(message);
    const lines = source.slice(0, offset).split('\n');
    this.line = lines.length;
    this.column = lines.at(-1).length + 1;
  }
}

const words = new Set(
  (
    'abstract assert boolean break byte case catch char class const continue default do double else enum extends ' +
    'false final finally float for goto if implements import instanceof int interface long native new null package private protected ' +
    'public return short static strictfp super switch synchronized this throw throws transient true try void volatile while _'
  ).split(' '),
);
const precedence = [['||'], ['&&'], ['==', '!='], ['<', '<=', '>', '>='], ['+', '-'], ['*', '/', '%']];

function lex(source) {
  const tokens = [];
  const pattern = /\s+|\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|[a-zA-Z_$][\w$]*|\d[\d_]*|&&|\|\||\+\+|--|[=<>!+*\/%-]=|[\s\S]/g;
  for (const { 0: text, index } of source.matchAll(pattern)) {
    if (text.startsWith('/*')) {
      if (text.length < 4 || !text.endsWith('*/')) throw new JavaProblem(source, index, 'Close the comment with */.');
    } else if (!/^\s|^\/\//.test(text)) {
      // Also bounds parser depth for deeply nested parentheses and unary operators.
      if (tokens.length >= 512) throw new JavaProblem(source, index, 'Use at most 512 tokens for this short exercise.');
      tokens.push({ text, index });
    }
  }
  tokens.push({ text: '', index: source.length });
  return tokens;
}

export function compileBody(body) {
  if (typeof body !== 'string') throw new JavaProblem('', 0, 'Write your method body here.');
  if (body.length > maxLength) throw new JavaProblem('', 0, 'Use at most ' + maxLength + ' characters.');
  const source = body.replace(/\r\n?/g, '\n'),
    tokens = lex(source);
  let i = 0;
  const peek = () => tokens[i].text;
  function take(word) {
    if (peek() !== word) return false;
    i++;
    return true;
  }
  function fail(message, token = tokens[i]) {
    throw new JavaProblem(source, token.index, message);
  }
  function need(word) {
    if (!take(word)) fail('Expected “' + word + '” here.');
  }
  function expectType(expr, type, token) {
    if (expr.type !== type) fail('Expected ' + type + ', found ' + expr.type + '.', token);
    return expr.read;
  }
  const integer = read => ({ type: 'int', read });
  const bool = read => ({ type: 'boolean', read });
  let types = new Map([
      ['seats', 'int'],
      ['students', 'int'],
    ]),
    assigned = new Set(types.keys());

  function atom() {
    const token = tokens[i],
      name = token.text;
    if (take('(')) {
      const e = expression();
      need(')');
      return e;
    }
    if (take('!')) {
      const value = expectType(atom(), 'boolean', token);
      return bool(env => !value(env));
    }
    if (take('-') || take('+')) {
      // Java permits the out-of-range magnitude 2^31 only directly after unary minus.
      if (name === '-' && peek().replaceAll('_', '') === '2147483648' && !peek().endsWith('_')) {
        i++;
        return integer(() => -2147483648);
      }
      const value = expectType(atom(), 'int', token);
      return integer(env => (name === '-' ? -value(env) | 0 : value(env)));
    }
    if (/^\d/.test(name)) {
      const n = Number(name.replaceAll('_', ''));
      if (name.endsWith('_') || /^0./.test(name) || n > 2147483647)
        fail('Use a decimal int from 0 to 2147483647 without leading zeros.');
      i++;
      return integer(() => n);
    }
    if (take('true') || take('false')) return bool(() => name === 'true');
    if (types.has(name)) {
      if (!assigned.has(name)) fail('Give “' + name + '” a value before using it.');
      i++;
      return { type: types.get(name), read: env => env.get(name) };
    }
    if (take('Math')) {
      need('.');
      const method = peek();
      if (!['min', 'max', 'abs'].includes(method)) fail('Choose Math.min, Math.max or Math.abs.');
      i++;
      need('(');
      const a = expectType(expression(), 'int', token);
      if (method === 'abs') {
        need(')');
        return integer(env => Math.abs(a(env)) | 0);
      }
      need(',');
      const b = expectType(expression(), 'int', token);
      need(')');
      return integer(env => (method === 'max' ? Math.max(a(env), b(env)) : Math.min(a(env), b(env))));
    }
    fail(
      /^[a-zA-Z_$]/.test(name) ? 'Unknown name “' + name + '”. Check the parameters and local variables.' : 'Expected a value here.',
    );
  }

  function binary(left, token, right) {
    const op = token.text;
    const type = ['&&', '||'].includes(op) ? 'boolean' : ['==', '!='].includes(op) ? left.type : 'int';
    const a = expectType(left, type, token),
      b = expectType(right, type, token);
    // Java short-circuits logical expressions and wraps signed 32-bit arithmetic.
    switch (op) {
      case '&&':
        return bool(env => a(env) && b(env));
      case '||':
        return bool(env => a(env) || b(env));
      case '==':
        return bool(env => a(env) === b(env));
      case '!=':
        return bool(env => a(env) !== b(env));
      case '<':
        return bool(env => a(env) < b(env));
      case '>':
        return bool(env => a(env) > b(env));
      case '<=':
        return bool(env => a(env) <= b(env));
      case '>=':
        return bool(env => a(env) >= b(env));
      case '+':
        return integer(env => (a(env) + b(env)) | 0);
      case '-':
        return integer(env => (a(env) - b(env)) | 0);
      case '*':
        return integer(env => Math.imul(a(env), b(env)));
      case '/':
      case '%':
        return integer(env => {
          const x = a(env),
            y = b(env);
          if (y === 0) fail('Division by zero. Check the divisor in this test.', token);
          return (op === '/' ? x / y : x % y) | 0;
        });
    }
  }

  function expression(min = 0) {
    let left = atom();
    for (;;) {
      const power = precedence.findIndex(group => group.includes(peek()));
      if (power < min) break;
      const op = tokens[i++];
      left = binary(left, op, expression(power + 1));
    }
    const token = tokens[i];
    if (min || !take('?')) return left;
    const condition = expectType(left, 'boolean', token),
      yes = expression();
    need(':');
    const no = expectType(expression(), yes.type, token);
    return { type: yes.type, read: env => (condition(env) ? yes.read(env) : no(env)) };
  }

  const empty = { returns: false, run: () => {} };
  function statement(inBlock) {
    const token = tokens[i];
    if (take(';')) return empty;
    if (take('{')) return block(true);
    if (take('return')) {
      const run = expectType(expression(), 'int', token);
      need(';');
      return { returns: true, run };
    }
    if (take('if')) {
      need('(');
      const condition = expectType(expression(), 'boolean', token);
      need(')');
      // A local is available after a branch only if every path that reaches
      // the next statement assigned it. Returning branches do not reach it.
      const original = assigned;
      assigned = new Set(original);
      const yes = statement(false),
        onTrue = assigned;
      assigned = original;
      const no = take('else') ? statement(false) : empty;
      if (no.returns) assigned = onTrue;
      else if (!yes.returns) for (const key of assigned) if (!onTrue.has(key)) assigned.delete(key);
      return { returns: yes.returns && no.returns, run: env => (condition(env) ? yes.run(env) : no.run(env)) };
    }
    if (
      ['public', 'static', 'class', 'private', 'protected'].includes(peek()) ||
      (peek() === 'int' && tokens[i + 1].text === 'freeSeats' && tokens[i + 2].text === '(')
    )
      fail('Enter only the method body. The signature is already provided.');
    const declare = take('int') || take('boolean');
    const name = peek();
    if (declare) {
      if (!inBlock) fail('Put the declaration inside braces.', token);
      if (!/^[a-zA-Z_$]/.test(name) || words.has(name)) fail('Choose a local variable name.');
      if (types.has(name)) fail('“' + name + '” is already declared.');
      types.set(name, token.text);
      assigned.delete(name);
    } else if (!types.has(name)) {
      fail('Use return, if, a declaration or an assignment here.');
    }
    i++;
    if (declare && take(';')) return empty;
    const op = tokens[i];
    const compound = !declare && ['+=', '-=', '*=', '/=', '%='].includes(op.text);
    if (compound) {
      if (!assigned.has(name)) fail('Give “' + name + '” a value first.', token);
      i++;
    } else need('=');
    let value = expression();
    const type = types.get(name);
    if (compound) value = binary({ type, read: env => env.get(name) }, { ...op, text: op.text[0] }, value);
    const read = expectType(value, type, op);
    need(';');
    assigned.add(name);
    return {
      returns: false,
      run(env) {
        env.set(name, read(env));
      },
    };
  }

  function block(nested) {
    const outer = types,
      steps = [];
    types = new Map(outer);
    let returns = false;
    while (peek() && peek() !== '}') {
      if (returns) fail('This statement is unreachable after return.');
      const step = statement(true);
      steps.push(step.run);
      returns = step.returns;
    }
    if (nested) need('}');
    else if (peek()) fail('Unexpected closing brace.');
    types = outer;
    return {
      returns,
      run(env) {
        for (const step of steps) {
          const value = step(env);
          if (value !== undefined) return value;
        }
      },
    };
  }
  const program = block(false);
  if (!program.returns) fail('Return an int on every path through the method.');
  return (seats, students) =>
    program.run(
      new Map([
        ['seats', seats],
        ['students', students],
      ]),
    );
}
