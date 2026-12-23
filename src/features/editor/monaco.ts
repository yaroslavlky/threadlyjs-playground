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
    { token: 'comment', foreground: '999CA6', fontStyle: 'italic' },
    { token: 'keyword', foreground: 'FF7B72' },
    { token: 'identifier', foreground: 'E6EDF3' },
    { token: 'type.identifier', foreground: 'FFBD86' },
    { token: 'string', foreground: 'A5D6FF' },
    { token: 'number', foreground: '79C0FF' },
    { token: 'delimiter', foreground: 'C9D1D9' },
  ],
  colors: {
    'editorWidget.background': '#1b1b1b',
    'editorWidget.border': '#383838',
    'editorSuggestWidget.selectedBackground': '#463020',
    'editor.background': '#121212',
    'editor.foreground': '#E6EDF3',
    'editorBracketHighlight.foreground1': '#C9D1D9',
    'editorBracketHighlight.foreground2': '#D2A8FF',
    'editorBracketHighlight.foreground3': '#A5D6FF',
    'editorLineNumber.foreground': '#858585',
    'editorLineNumber.activeForeground': '#f5f5f5',
    'editor.lineHighlightBackground': '#1e1e1e',
    'editor.selectionBackground': '#583824',
    'editorCursor.foreground': '#ff955d',
    'editorIndentGuide.background1': '#292929',
    'editorIndentGuide.activeBackground1': '#555555',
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
    fontFamily: '"Geist Mono Variable", monospace',
    fontSize: 14,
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
