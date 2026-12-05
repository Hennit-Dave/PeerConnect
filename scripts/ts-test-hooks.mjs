// Lets `npm test` run src/**/*.test.ts in plain Node: resolves the `@/` alias and
// extensionless relative imports to .ts files, so no test-runner dependency is needed.
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const srcRoot = fileURLToPath(new URL('../src/', import.meta.url));

function withTsExtension(specifier) {
  if (path.extname(specifier)) return specifier;
  return `${specifier}.ts`;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('@/')) {
    const file = path.join(srcRoot, withTsExtension(specifier.slice(2)));
    return nextResolve(pathToFileURL(file).href, context);
  }
  if (specifier.startsWith('./') || specifier.startsWith('../')) {
    return nextResolve(withTsExtension(specifier), context);
  }
  return nextResolve(specifier, context);
}
