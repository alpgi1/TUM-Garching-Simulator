// Original practice question for the MI laptop. The input is the body of
// freeSeats. Neither source text nor a compiled answer leaves this tab.
import { compileBody, JavaProblem, maxLength } from './miniJava.js';

const sample = (seats, students) => ({ seats, students, expected: Math.max(0, seats - students) });
export const exercise = {
  title: 'Free seats',
  signature: 'static int freeSeats(int seats, int students)',
  prompt: 'Return the number of empty seats. If the room is full or over capacity, return 0. Both inputs are non-negative.',
  hint: 'Subtract the number of students from the seats, then keep the result at or above zero.',
  supported: 'Use int, boolean, assignments, arithmetic, comparisons, &&, ||, !, if/else, ?:, return and Math.min/max/abs.',
  starter: 'return seats - students;',
  examples: [sample(48, 31), sample(20, 20), sample(16, 21)],
  maxLength,
};

const submission = [
  ...exercise.examples,
  sample(0, 0),
  sample(0, 1),
  sample(1, 0),
  sample(48, 47),
  sample(894, 921),
  sample(120, 45),
  sample(2147483647, 23),
];

export function checkJava(body, submit = false) {
  const cases = submit ? submission : exercise.examples;
  const results = [];
  let passed = 0,
    error = null;
  try {
    const run = compileBody(body);
    for (const test of cases) {
      const row = { ...test, actual: null };
      results.push(row);
      row.actual = run(test.seats, test.students);
      if (row.actual === test.expected) passed++;
    }
  } catch (problem) {
    if (!(problem instanceof JavaProblem)) throw problem;
    const { message, line, column } = problem;
    error = { message, line, column };
  }
  return { ok: !error && passed === cases.length, passed, total: cases.length, results, error };
}
