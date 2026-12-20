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

// Relative worker imports trigger a filesystem walk in the Node compiler.
function unavailable(): never {
  throw new Error('This playground supports a single file with imports from @threadlyjs/core.')
}
export {
  unavailable as readFileSync,
  unavailable as realpathSync,
  unavailable as statSync,
  unavailable as dirname,
  unavailable as extname,
  unavailable as resolve,
}
