// Bundles an entry module of this directory as an app's build bundles it: from this consumer project, through the kit's
// `exports`, with Vite's app build, since its library mode leaves `process.env` for its own consumers.
// `process.env.NODE_ENV` is defined as an app's build defines it: Vitest sets it to `test` in this process, which
// Vite's build would otherwise take.
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

export async function bundleApp(entry: string, mode: 'production' | 'development'): Promise<{ code: string; moduleIds: string[] }> {
  const result = await build({
    configFile: false,
    logLevel: 'silent',
    root: fileURLToPath(new URL('../..', import.meta.url)),
    mode,
    define: { 'process.env.NODE_ENV': JSON.stringify(mode) },
    build: {
      write: false,
      rolldownOptions: { input: fileURLToPath(new URL(entry, import.meta.url)) },
    },
  })
  const outputs = Array.isArray(result) ? result : [result]
  const chunks = outputs
    .flatMap((output) => ('output' in output ? output.output : []))
    .filter((file) => file.type === 'chunk')
  if (chunks.length === 0) throw new Error('no chunk')
  return {
    code: chunks.map((chunk) => chunk.code).join('\n'),
    // The modules any of whose code is in the bundle
    moduleIds: chunks.flatMap((chunk) => Object.entries(chunk.modules).filter(([, { renderedLength }]) => renderedLength > 0).map(([id]) => id)),
  }
}
