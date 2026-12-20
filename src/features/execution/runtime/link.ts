import { parse } from '@babel/parser'
import { transform } from 'sucrase'
import type { Files } from '../model/events'

export function moduleUrl(code: string) {
  return URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
}
export function javascript(code: string, name: string) {
  return name.endsWith('.ts')
    ? transform(code, { transforms: ['typescript'], filePath: name }).code
    : code
}

// Resolve only real static module specifiers and literal worker URL expressions.
export function linker(files: Files, entry: string, core: string, wrap: (code: string) => string) {
  const cache = new Map<string, string>()
  const visiting = new Set([entry])
  function dependency(specifier: string, worker = false): string {
    if (specifier === '@threadlyjs/core' && !worker) return core
    const name = specifier.slice(2)
    if (!specifier.startsWith('./') || !Object.hasOwn(files, name))
      throw Error('Unavailable module ' + specifier + '. Use @threadlyjs/core or a project file.')
    if (visiting.has(name)) throw Error('Circular project import: ' + name)
    const key = worker ? 'worker:' + name : name
    const cached = cache.get(key)
    if (cached) return cached
    visiting.add(name)
    const code = link(javascript(files[name]!, name))
    const url = worker ? wrap(code) : moduleUrl(code)
    visiting.delete(name)
    cache.set(key, url)
    return url
  }
  function link(code: string, generated?: string) {
    const ast = parse(code, { sourceType: 'module' })
    const edits: { start: number; end: number; value: string }[] = []
    for (const node of ast.program.body) {
      if (
        (node.type === 'ImportDeclaration' ||
          node.type === 'ExportNamedDeclaration' ||
          node.type === 'ExportAllDeclaration') &&
        node.source
      ) {
        edits.push({
          start: node.source.start!,
          end: node.source.end!,
          value: JSON.stringify(dependency(node.source.value)),
        })
      }
    }
    function walk(node: unknown) {
      if (!node || typeof node !== 'object') return
      const item = node as import('@babel/types').Node
      if (
        item.type === 'NewExpression' &&
        item.callee.type === 'Identifier' &&
        item.callee.name === 'URL'
      ) {
        const [path, base] = item.arguments
        if (
          path?.type === 'StringLiteral' &&
          base?.type === 'MemberExpression' &&
          code.slice(base.start!, base.end!) === 'import.meta.url'
        ) {
          const url =
            generated && path.value === './threadly-worker.js'
              ? generated
              : dependency(path.value, true)
          edits.push({
            start: item.start!,
            end: item.end!,
            value: 'new URL(' + JSON.stringify(url) + ')',
          })
          return
        }
      }
      for (const child of Object.values(node)) walk(child)
    }
    walk(ast.program)
    for (const e of edits.sort((a, b) => b.start - a.start))
      code = code.slice(0, e.start) + e.value + code.slice(e.end)
    return code
  }
  return link
}
