import { Extension, Editor } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { useState, useEffect, useCallback, useRef } from 'react'
import * as motion from 'motion/react-client'
import { AnimatePresence } from 'motion/react'
import {
  IconH1, IconH2, IconH3,
  IconList, IconListNumbers, IconListCheck,
  IconCode, IconQuote, IconTable, IconSeparator, IconPhoto,
} from '@tabler/icons-react'

interface SlashState {
  open: boolean
  query: string
  from: number
  to: number
}

const DEFAULT_STATE: SlashState = { open: false, query: '', from: 0, to: 0 }

const slashPluginKey = new PluginKey<SlashState>('slashCommand')

export const SlashCommandExtension = Extension.create({
  name: 'slashCommand',

  addProseMirrorPlugins() {
    return [
      new Plugin<SlashState>({
        key: slashPluginKey,
        state: {
          init: () => DEFAULT_STATE,
          apply(_tr, _prev, _oldState, newState) {
            const { selection } = newState
            if (!selection.empty) return DEFAULT_STATE

            const $from = selection.$from
            const textBefore = $from.parent.textBetween(0, $from.parentOffset, undefined, '￼')
            const match = textBefore.match(/(?:^|\s)\/(\w*)$/)
            if (!match) return DEFAULT_STATE

            const matchStart = textBefore.lastIndexOf('/')
            return {
              open: true,
              query: match[1],
              from: $from.start() + matchStart,
              to: $from.pos,
            }
          },
        },
        props: {
          handleKeyDown(view, event) {
            const state = slashPluginKey.getState(view.state)
            if (!state?.open) return false

            if (['ArrowUp', 'ArrowDown', 'Enter', 'Escape'].includes(event.key)) {
              window.dispatchEvent(new CustomEvent('slash-menu-key', { detail: { key: event.key } }))
              return true
            }
            return false
          },
        },
      }),
    ]
  },
})

interface Command {
  id: string
  title: string
  description: string
  icon: React.ComponentType<{ size: number }>
  aliases: string[]
  action: (e: Editor) => void
}

const COMMANDS: Command[] = [
  { id: 'h1', title: 'Heading 1', description: 'Large heading', icon: IconH1, aliases: ['h1', 'heading'], action: (e) => e.chain().focus().toggleHeading({ level: 1 }).run() },
  { id: 'h2', title: 'Heading 2', description: 'Medium heading', icon: IconH2, aliases: ['h2'], action: (e) => e.chain().focus().toggleHeading({ level: 2 }).run() },
  { id: 'h3', title: 'Heading 3', description: 'Small heading', icon: IconH3, aliases: ['h3'], action: (e) => e.chain().focus().toggleHeading({ level: 3 }).run() },
  { id: 'bullet', title: 'Bullet List', description: 'Unordered list', icon: IconList, aliases: ['bullet', 'ul'], action: (e) => e.chain().focus().toggleBulletList().run() },
  { id: 'ordered', title: 'Ordered List', description: 'Numbered list', icon: IconListNumbers, aliases: ['ordered', 'ol', 'number'], action: (e) => e.chain().focus().toggleOrderedList().run() },
  { id: 'task', title: 'Task List', description: 'Checklist', icon: IconListCheck, aliases: ['task', 'todo', 'check'], action: (e) => e.chain().focus().toggleTaskList().run() },
  { id: 'code', title: 'Code Block', description: 'Syntax highlighted', icon: IconCode, aliases: ['code', 'pre'], action: (e) => e.chain().focus().toggleCodeBlock().run() },
  { id: 'quote', title: 'Blockquote', description: 'Quote block', icon: IconQuote, aliases: ['quote', 'blockquote'], action: (e) => e.chain().focus().toggleBlockquote().run() },
  { id: 'table', title: 'Table', description: '3x3 table', icon: IconTable, aliases: ['table'], action: (e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
  { id: 'hr', title: 'Divider', description: 'Horizontal rule', icon: IconSeparator, aliases: ['hr', 'divider', 'line'], action: (e) => e.chain().focus().setHorizontalRule().run() },
  { id: 'image', title: 'Image', description: 'Insert image', icon: IconPhoto, aliases: ['image', 'img', 'photo'], action: () => {} },
]

export function SlashMenuComponent({ editor, onInsertImage }: { editor: Editor | null, onInsertImage?: () => void }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [position, setPosition] = useState({ x: 0, y: 0 })
  const [selectedIndex, setSelectedIndex] = useState(0)
  const rangeRef = useRef({ from: 0, to: 0 })
  const menuRef = useRef<HTMLDivElement>(null)

  const filtered = query
    ? COMMANDS.filter(c =>
        c.title.toLowerCase().includes(query.toLowerCase()) ||
        c.aliases.some(a => a.includes(query.toLowerCase()))
      )
    : COMMANDS

  const selectCommand = useCallback((cmd: Command) => {
    if (!editor) return
    const { from, to } = rangeRef.current
    editor.chain().focus().deleteRange({ from, to }).run()
    if (cmd.id === 'image') {
      onInsertImage?.()
    } else {
      cmd.action(editor)
    }
    setOpen(false)
  }, [editor, onInsertImage])

  useEffect(() => {
    if (!editor) return

    const handler = () => {
      const state = slashPluginKey.getState(editor.state)
      if (!state) return

      if (state.open) {
        const coords = editor.view.coordsAtPos(state.from)
        setPosition({ x: coords.left, y: coords.bottom + 4 })
        setQuery(state.query)
        rangeRef.current = { from: state.from, to: state.to }
        if (!open) setSelectedIndex(0)
        setOpen(true)
      } else {
        setOpen(false)
      }
    }

    editor.on('transaction', handler)
    return () => { editor.off('transaction', handler) }
  }, [editor, open])

  useEffect(() => {
    if (!open) return

    const handler = (e: Event) => {
      const key = (e as CustomEvent).detail?.key
      if (key === 'ArrowDown') setSelectedIndex(i => (i + 1) % Math.max(filtered.length, 1))
      else if (key === 'ArrowUp') setSelectedIndex(i => (i - 1 + filtered.length) % Math.max(filtered.length, 1))
      else if (key === 'Enter' && filtered[selectedIndex]) selectCommand(filtered[selectedIndex])
      else if (key === 'Escape') setOpen(false)
    }

    window.addEventListener('slash-menu-key', handler)
    return () => window.removeEventListener('slash-menu-key', handler)
  }, [open, filtered, selectedIndex, selectCommand])

  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  useEffect(() => {
    if (!open) return
    const item = menuRef.current?.querySelector(`[data-index="${selectedIndex}"]`)
    item?.scrollIntoView({ block: 'nearest' })
  }, [selectedIndex, open])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={menuRef}
          initial={{ opacity: 0, y: -4, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4, scale: 0.97 }}
          transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
          style={{ position: 'fixed', left: position.x, top: position.y }}
          className="w-64 max-h-80 overflow-y-auto rounded-lg border border-border-main bg-dark-900 shadow-xl shadow-black/30 py-1 z-50"
        >
          {filtered.length === 0 ? (
            <div className="px-3 py-4 text-center text-support-600 text-xs">No results</div>
          ) : (
            filtered.map((cmd, i) => (
              <button
                key={cmd.id}
                data-index={i}
                type="button"
                onMouseDown={(e) => { e.preventDefault(); selectCommand(cmd) }}
                onMouseEnter={() => setSelectedIndex(i)}
                className={`w-full px-3 py-2 flex items-center gap-3 cursor-pointer text-sm transition-colors duration-75 ${
                  i === selectedIndex ? 'bg-hover-strong' : ''
                }`}
              >
                <div className="size-8 rounded-lg bg-hover-main flex items-center justify-center text-support-400 shrink-0">
                  <cmd.icon size={16} />
                </div>
                <div className="text-left">
                  <div className="text-support-200 font-medium text-[13px]">{cmd.title}</div>
                  <div className="text-support-600 text-[11px]">{cmd.description}</div>
                </div>
              </button>
            ))
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
