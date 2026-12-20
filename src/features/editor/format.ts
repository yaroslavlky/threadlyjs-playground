import { formatWithCursor } from 'prettier/standalone'
import * as babel from 'prettier/plugins/babel'
import * as estree from 'prettier/plugins/estree'

export function formatSource(name: string, source: string, cursorOffset = -1) {
  return formatWithCursor(source, {
    cursorOffset,
    parser: name.endsWith('.ts') ? 'babel-ts' : 'babel',
    plugins: [babel, estree],
    singleQuote: true,
    semi: false,
    printWidth: 64,
  })
}
