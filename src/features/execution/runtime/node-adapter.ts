import { sha256 } from 'js-sha256'

// The published compiler uses a synchronous SHA-256 digest for its registry keys.
export function createHash(algorithm: string) {
  if (algorithm !== 'sha256') throw new Error('Unsupported compiler digest')
  return {
    update(source: string) {
      return { digest: () => sha256(source) }
    },
  }
}

// The compiler can inspect the current project's flat virtual directory only.
let files: Record<string, string> = {}
export function mount(input: Record<string, string>) {
  files = input
}
export function resolve(...parts: string[]) {
  return '/' + parts.join('/').replace(/^\/+/, '').replace(/^\.\//, '')
}
export const dirname = () => '/'
export const extname = (path: string) => path.match(/\.[^.\/]+$/)?.[0] ?? ''
export const realpathSync = (path: string) => path
export const statSync = (path: string) =>
  Object.hasOwn(files, path.slice(1)) ? { isFile: () => true } : undefined
export function readFileSync(path: string) {
  if (!statSync(path)) throw Error('Missing module ' + path)
  return files[path.slice(1)]
}
