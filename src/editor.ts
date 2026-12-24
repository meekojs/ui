// The light half of `@meekojs/ui/editor`: no Crepe here. The component loads its internal/crepe with `import()`
// in the browser, and the module that registers it is `@meekojs/ui/editor/module`.
export { createMarkdownSplicer, splitMarkdownSource } from './app/components/optional/MarkdownEditor/logic'
export type { MarkdownBlockNode, MarkdownBlockParser, MarkdownSource, MarkdownSplicer } from './app/components/optional/MarkdownEditor/logic'
export type { UIMarkdownEditorMode, UIMarkdownEditorProps } from './app/components/optional/MarkdownEditor/types'
