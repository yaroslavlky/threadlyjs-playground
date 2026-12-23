import { readFile, readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import threadly from '@threadlyjs/unplugin/vite'
import { schedulerTrace } from './build/trace.ts'
import react from '@vitejs/plugin-react'
import { build } from 'esbuild'
import { defineConfig, type Plugin } from 'vite'

// A single, self-contained script for each opaque-origin worker. Pin both to the
// same npm release as the declarations used by Monaco.
async function bundle(entry: string) {
  const adapter = resolve('src/features/execution/runtime/node-adapter.ts')
  const result = await build({
    entryPoints: [entry],
    plugins: entry === '@threadlyjs/core' ? [schedulerTrace] : [],
    bundle: true,
    format: entry === '@threadlyjs/core' ? 'esm' : 'iife',
    platform: 'browser',
    target: 'es2022',
    minify: true,
    write: false,
    alias: { 'node:fs': adapter, 'node:path': adapter, 'node:crypto': adapter },
    define: { 'process.env': '{}' },
  })
  return result.outputFiles[0]!.text
}

async function declarations() {
  const libs: Record<string, string> = {}
  for (const name of ['core', 'runtime', 'memory', 'scheduler']) {
    const folder = 'node_modules/@threadlyjs/' + name
    const dist = resolve(folder, 'dist')
    for (const file of await readdir(dist)) {
      if (!file.endsWith('.d.mts')) continue
      const uri = 'file:///' + folder + '/' + file.replace('.d.mts', '.d.ts')
      const code = await readFile(resolve(dist, file), 'utf8')
      libs[uri] = code.replaceAll('.mjs"', '.js"')
    }
  }
  return libs
}

function browserRuntime(): Plugin {
  return {
    name: 'threadly-browser-runtime',
    resolveId(id) {
      if (id === 'virtual:threadly') return '\0' + id
    },
    async load(id) {
      if (id !== '\0virtual:threadly') return
      const entry = 'src/features/execution/runtime/runner.ts'
      this.addWatchFile(resolve(entry))
      const [runner, core, types] = await Promise.all([
        bundle(entry),
        bundle('@threadlyjs/core'),
        declarations(),
      ])
      return 'export default ' + JSON.stringify({ runner, core, types })
    },
  }
}

export default defineConfig({
  base: '/threadlyjs-playground/',
  // Dedicated workers need to fall under the lab service worker scope on Pages.
  worker: {
    rolldownOptions: {
      output: {
        entryFileNames: ({ name }) =>
          name.includes('.threadly-worker')
            ? 'labs/workers/[name]-[hash].js'
            : 'assets/[name]-[hash].js',
      },
    },
  },
  plugins: [
    threadly({ dom: true, crossOriginIsolation: true }),
    react(),
    tailwindcss(),
    browserRuntime(),
  ],
  build: { target: 'es2022', rollupOptions: { input: ['index.html', 'labs/index.html'] } },
})
