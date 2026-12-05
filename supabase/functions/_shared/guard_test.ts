import { requireEnv, safeEqual } from './guard.ts';

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

Deno.test('safeEqual accepts equal strings', () => {
  assert(safeEqual('local-dev-secret', 'local-dev-secret'), 'equal strings match');
});

Deno.test('safeEqual rejects unequal strings of the same length', () => {
  assert(!safeEqual('local-dev-secret', 'local-dev-secreT'), 'same length still differs');
});

Deno.test('safeEqual rejects unequal strings of different length', () => {
  assert(!safeEqual('short', 'much-longer-secret'), 'different lengths differ');
});

Deno.test('requireEnv returns a value that is set', () => {
  Deno.env.set('PC_GUARD_TEST_PRESENT', 'present');
  try {
    assert(requireEnv('PC_GUARD_TEST_PRESENT') === 'present', 'returns the set value');
  } finally {
    Deno.env.delete('PC_GUARD_TEST_PRESENT');
  }
});

Deno.test('requireEnv throws when the variable is missing', () => {
  Deno.env.delete('PC_GUARD_TEST_MISSING');
  let threw = false;
  try {
    requireEnv('PC_GUARD_TEST_MISSING');
  } catch {
    threw = true;
  }
  assert(threw, 'missing variable throws');
});
