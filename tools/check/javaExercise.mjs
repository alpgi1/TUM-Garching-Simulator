import assert from 'node:assert/strict';
import { checkJava, exercise } from '../../src/autumn/javaExercise.js';
import { compileBody } from '../../src/autumn/miniJava.js';

const start = checkJava(exercise.starter);
assert.equal(start.ok, false);
assert.equal(start.total, 3);
assert.equal(start.passed, 2);
assert.equal(start.error, null);
assert.deepEqual(start.results.at(-1), { seats: 16, students: 21, expected: 0, actual: -5 });
const shallow = 'return seats == 48 ? 17 : 0;';
assert.ok(checkJava(shallow).ok);
assert.equal(checkJava(shallow, true).ok, false);

const answers = [
  'return Math.max(0, seats - students);',
  'return seats <= students ? 0 : seats - students;',
  'if (students >= seats) return 0; return seats - students;',
  'int left = seats - students; if (left < 0) { left = 0; } return left;',
  'int n; if (students < seats) n = seats - students; else n = 0; return n;',
  'int n; if (seats > students) n = seats - students; else return 0; return n;',
  'boolean full = students >= seats; if (!full) { seats -= students; return seats; } else return 0;',
  '// Only count students in a seat\nreturn seats - Math.min(seats, /* here */ students);',
  '{ int seatsLeft = seats - students; if (seatsLeft > 0) return seatsLeft; }\nreturn 0;',
  'return students > seats ? 0 : students == seats ? 0 : Math.abs(students - seats);',
];
for (const body of answers) {
  const result = checkJava(body, true);
  assert.ok(result.ok, JSON.stringify({ body, result }));
  assert.equal(result.total, 10);
  assert.equal(result.passed, 10);
  assert.equal(result.error, null);
  const run = compileBody(body);
  for (let s = 0; s <= 80; s++) for (let n = 0; n <= 80; n++) assert.equal(run(s, n), Math.max(0, s - n), body);
}

for (const [expression, expected] of [
  ['1 + 2 * 3 - 10 / 4', 5],
  ['-7 / 3', -2],
  ['-7 % 3', -1],
  ['(2 - 4) * (3 + 2)', -10],
  ['2_147_483_647 + 1', -2147483648],
  ['-2147483648 / -1', -2147483648],
  ['Math.abs(-2147483648)', -2147483648],
  ['2147483647 * 2147483647', 1],
  ['-4 % 2', 0],
  ['false && 1 / 0 == 0 ? 2 : 1', 1],
  ['false || true || 1 / 0 == 0 ? 1 : 0', 1],
  ['(true && !false) == (3 > 2) ? 5 : 1 / 0', 5],
  ['(false || 1 == 2 && 2 != 3) ? 4 : 7', 7],
])
  assert.equal(compileBody('return ' + expression + ';')(0, 0), expected, expression);

const invalid = [
  '',
  null,
  {},
  '   ',
  '// return seats;',
  '/*oops',
  '/*/',
  'return;',
  'class Answer {}',
  'public static int freeSeats(int seats, int students) {return 1;}',
  'return 0',
  'return true;',
  'return 2.5;',
  'return 014;',
  'return 4_;',
  'return 2147483648;',
  'return -(2147483648);',
  'return seats--students;',
  'return seats - foo;',
  'int a; return a;',
  'int b=b; return 0;',
  'int seats = 1; return seats;',
  'int return = 1; return 1;',
  'int z = false; return z;',
  'if (seats) return 1; else return 0;',
  'if (true) int z; return 0;',
  'if (students > seats) return 0;',
  'int x; if (true) x = 1; return x;',
  'if (false) { int z = 1; } return z;',
  'return 0; return 1;',
  'return 1 == true ? 0 : 1;',
  'return seats < 1 ? true : 0;',
  'return seats || false;',
  'return Math.random();',
  'return Math.max(1);',
  'while (true) {}',
  'for (;;) {}',
  'return freeSeats(1,2);',
  'return window.location;',
  'return this;',
  'return process;',
  'return Math.constructor();',
  'return seats + "0";',
  'return Math.abs(1,2);',
  'if (true) {return 1;',
  'return ' + '('.repeat(800) + '1' + ')'.repeat(800) + ';',
  ' '.repeat(exercise.maxLength + 1),
];
for (const body of invalid) {
  const result = checkJava(body, true);
  assert.equal(result.ok, false, String(body));
  assert.equal(result.results.length, 0);
  assert.ok(result.error?.message && result.error.line > 0 && result.error.column > 0, String(body));
}
const typo = checkJava('// First line\r\nreturn seats - student;');
assert.equal(typo.error.line, 2);
assert.equal(typo.error.column, 16);
const zero = checkJava('int n = seats - students;\nreturn 1 / n;');
assert.equal(zero.error.line, 2);
assert.equal(zero.error.column, 10);
assert.equal(zero.results.length, 2);
assert.equal(zero.results.at(-1).actual, null);
assert.ok(checkJava(answers[0], true).ok);
console.log(
  answers.length +
    ' Java solutions × 6,561 pairs, integer and branch semantics, ' +
    invalid.length +
    ' malformed bodies and diagnostics passed',
);
