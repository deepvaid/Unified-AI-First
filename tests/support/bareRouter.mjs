// Gives a test of the app's composables a router with the app's page names and nothing behind them: the real one
// needs Vite. Register it after appImports.mjs:
//   register('../support/bareRouter.mjs', import.meta.url)
const ROUTER = new URL('./router.ts', import.meta.url).href

export async function resolve(specifier, context, next) {
  return specifier === '@/router' ? { url: ROUTER, shortCircuit: true } : next(specifier, context)
}
