import { register } from 'node:module';

register(new URL('./ts-test-hooks.mjs', import.meta.url).href, {
  parentURL: import.meta.url,
});
