import 'monaco-editor/esm/vs/basic-languages/typescript/typescript.contribution.js'
import { editor, Uri } from 'monaco-editor/esm/vs/editor/editor.api.js'
import 'monaco-editor/esm/vs/editor/contrib/bracketMatching/browser/bracketMatching.js'
import 'monaco-editor/esm/vs/editor/contrib/clipboard/browser/clipboard.js'
import 'monaco-editor/esm/vs/editor/contrib/comment/browser/comment.js'
import 'monaco-editor/esm/vs/editor/contrib/find/browser/findController.js'
import 'monaco-editor/esm/vs/editor/contrib/hover/browser/hoverContribution.js'
import 'monaco-editor/esm/vs/editor/contrib/linesOperations/browser/linesOperations.js'
import 'monaco-editor/esm/vs/editor/contrib/multicursor/browser/multicursor.js'
import 'monaco-editor/esm/vs/editor/contrib/suggest/browser/suggestController.js'
import 'monaco-editor/esm/vs/editor/contrib/wordOperations/browser/wordOperations.js'
import 'monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution.js'
import * as services from 'monaco-editor/esm/vs/language/typescript/monaco.contribution.js'
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker.js?worker'
import LanguageWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker.js?worker'
import runtime from 'virtual:threadly'

self.MonacoEnvironment = {
  getWorker: (_, label) =>
    label === 'typescript' || label === 'javascript' ? new LanguageWorker() : new EditorWorker(),
}

const ts = services as typeof import('monaco-editor').typescript
for (const defaults of [ts.javascriptDefaults, ts.typescriptDefaults]) {
  defaults.setCompilerOptions({
    allowJs: true,
    allowNonTsExtensions: true,
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ESNext,
    moduleResolution: ts.ModuleResolutionKind.NodeJs,
  })
  for (const [uri, text] of Object.entries(runtime.types)) {
    defaults.addExtraLib(text, uri)
  }
}
editor.defineTheme('graphite', {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'comment', foreground: '99A7B7', fontStyle: 'italic' },
    { token: 'keyword', foreground: 'F19BC0' },
    { token: 'identifier', foreground: 'C1DCFF' },
    { token: 'string', foreground: 'A4DBA4' },
    { token: 'number', foreground: 'F4BD82' },
    { token: 'delimiter', foreground: 'CBD1D9' },
  ],
  colors: {
    'editor.background': '#11151c',
    'editor.foreground': '#e5e7eb',
    'editorLineNumber.foreground': '#788497',
    'editorLineNumber.activeForeground': '#dce1e7',
    'editor.lineHighlightBackground': '#191f29',
    'editor.selectionBackground': '#28483e',
    'editorCursor.foreground': '#6de4b5',
    'editorIndentGuide.background1': '#26303e',
    'editorIndentGuide.activeBackground1': '#55595e',
  },
})

export function openEditor(node: HTMLElement, files: Record<string, string>, entry: string) {
  const models = new Map<string, editor.ITextModel>()
  function get(name: string) {
    if (!models.has(name)) {
      const model = editor.createModel(
        files[name] ?? '',
        name.endsWith('.ts') ? 'typescript' : 'javascript',
        Uri.file('/' + name),
      )
      model.updateOptions({ tabSize: 2, insertSpaces: true })
      models.set(name, model)
    }
    return models.get(name)!
  }
  for (const file of Object.keys(files)) get(file)
  const model = get(entry)
  const instance = editor.create(node, {
    model,
    theme: 'graphite',
    ariaLabel: 'JavaScript editor',
    automaticLayout: true,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    fontFamily: '"JetBrains Mono", monospace',
    fontSize: 13.5,
    lineHeight: 23,
    fontLigatures: false,
    lineNumbersMinChars: 3,
    lineDecorationsWidth: 16,
    glyphMargin: false,
    folding: false,
    renderLineHighlight: 'line',
    tabSize: 2,
    padding: { top: 16, bottom: 20 },
    wordWrap: 'on',
    wrappingIndent: 'indent',
    fixedOverflowWidgets: true,
    scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8 },
    stickyScroll: { enabled: false },
    overviewRulerLanes: 0,
    bracketPairColorization: { enabled: false },
  })
  return {
    instance,
    get,
    dispose() {
      instance.dispose()
      for (const model of models.values()) model.dispose()
    },
  }
}
