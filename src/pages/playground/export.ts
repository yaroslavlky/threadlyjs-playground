import { strToU8, zipSync } from 'fflate'
import { dependencies, devDependencies } from '../../../package.json'
import { labStyle, type Example } from '../../entities/example'
import type { Files } from '../../features/execution/model/events'

export function download(example: Example, files: Files) {
  const archive: Files = { ...files }
  const pkg = {
    private: true,
    type: 'module',
    scripts: { dev: 'vite', build: 'vite build', preview: 'vite preview' },
    dependencies: {
      '@threadlyjs/core': dependencies['@threadlyjs/core'],
      ...(example.id === 'dom'
        ? { '@threadlyjs/browser': dependencies['@threadlyjs/browser'] }
        : {}),
      ...(example.id === 'react'
        ? {
            '@threadlyjs/react': dependencies['@threadlyjs/react'],
            react: dependencies.react,
            'react-dom': dependencies['react-dom'],
          }
        : {}),
    },
    devDependencies: {
      vite: devDependencies.vite,
      '@threadlyjs/unplugin': dependencies['@threadlyjs/unplugin'],
    },
  }
  archive['package.json'] = JSON.stringify(pkg, null, 2)
  archive['vite.config.js'] = `import threadly from '@threadlyjs/unplugin/vite'

export default {
  plugins: [threadly({ ${example.id === 'dom' ? 'dom: true, ' : ''}crossOriginIsolation: true })],
  build: { target: 'es2022' },
}
`
  archive['index.html'] = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Threadly</title>
    <link rel="stylesheet" href="./lab.css" />
  </head>
  <body>
    <div id="root">${example.lab ? '' : 'Open the browser console to see results.'}</div>
    <script type="module" src="./${example.entry}"></script>
  </body>
</html>
`
  archive['lab.css'] = labStyle
  archive['README.md'] =
    '# ' +
    example.title +
    '\n\nReview the code before running it. Use Node.js 24, npm install and npm run dev. Open the localhost URL and the browser console.\n\n' +
    example.docs
  const bytes = zipSync(
    Object.fromEntries(Object.entries(archive).map(([name, value]) => [name, strToU8(value)])),
  )
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'application/zip' }))
  a.download = 'threadly-' + example.id + '.zip'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
