/**
 * Let the test runner resolve `./dates` to `./dates.ts`.
 *
 * Next's bundler fills in the extension; plain Node does not, and the
 * alternative is writing `./dates.ts` throughout the application so the
 * tests can run — which is the tail wagging the dog. Fifteen lines here
 * instead.
 */
export async function resolve(specifier, context, next) {
  if (specifier.startsWith(".") && !/\.[cm]?[jt]sx?$/.test(specifier)) {
    try {
      return await next(`${specifier}.ts`, context);
    } catch {
      // Not a TypeScript module; fall through to the normal resolution.
    }
  }
  return next(specifier, context);
}
