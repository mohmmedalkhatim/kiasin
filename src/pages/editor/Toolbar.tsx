import { Editor } from '@tiptap/react'
import clsx from 'clsx'
import {
  IconBold, IconItalic, IconUnderline, IconStrikethrough,
  IconH1, IconH2, IconH3,
  IconList, IconListNumbers, IconListCheck,
  IconAlignLeft, IconAlignCenter, IconAlignRight, IconAlignJustified,
  IconQuote, IconCode, IconLink, IconPhoto,
  IconHighlight, IconArrowBackUp, IconArrowForwardUp,
  IconTable, IconSeparator, IconX,
  IconPalette, IconTypography, IconChevronDown,
} from '@tabler/icons-react'
import { useCallback, useState, useEffect, useRef } from 'react'

const mod = navigator.platform.includes('Mac') ? '⌘' : 'Ctrl'
const shift = navigator.platform.includes('Mac') ? '⇧' : 'Shift'

function kb(label: string, shortcut?: string) {
  return shortcut ? `${label} (${shortcut})` : label
}

const EDITOR_FONTS = [
  { label: 'Merriweather', value: 'Merriweather', style: "'Merriweather', serif" },
  { label: 'Lora', value: 'Lora', style: "'Lora', serif" },
  { label: 'Crimson Text', value: 'Crimson Text', style: "'Crimson Text', serif" },
  { label: 'Source Serif', value: 'Source Serif 4', style: "'Source Serif 4', serif" },
  { label: 'Inter', value: 'Inter', style: "'Inter', sans-serif" },
  { label: 'System Sans', value: '', style: "system-ui, sans-serif" },
  { label: 'Monospace', value: 'JetBrains Mono', style: "'JetBrains Mono', monospace" },
]

const TEXT_COLORS = [
  { label: 'Default', value: '' },
  { label: 'Blue', value: 'var(--color-primary-400)' },
  { label: 'Red', value: 'var(--color-danger-400)' },
  { label: 'Green', value: 'var(--color-success-400)' },
  { label: 'Orange', value: 'var(--color-warning-400)' },
  { label: 'Cyan', value: 'var(--color-info-400)' },
  { label: 'Gray', value: 'var(--color-support-400)' },
  { label: 'Light Blue', value: 'var(--color-primary-200)' },
  { label: 'Purple', value: '#c084fc' },
  { label: 'Pink', value: '#f472b6' },
]

function Btn({ active, onClick, children, title, disabled }: {
  active?: boolean
  onClick: () => void
  children: React.ReactNode
  title: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => { e.preventDefault(); onClick() }}
      className={clsx(
        'size-7 flex items-center justify-center rounded cursor-pointer',
        'transition-all duration-100',
        'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary-500',
        'disabled:opacity-20 disabled:pointer-events-none',
        active
          ? 'bg-primary-800/60 text-primary-300 border border-primary-700/60'
          : 'text-support-500 border border-transparent hover:text-support-200 hover:border-support-700/50 hover:bg-support-800/30'
      )}
    >
      {children}
    </button>
  )
}

function Sep() {
  return <div className="w-px h-5 bg-support-800/60 mx-1" />
}

function Group({ label, children }: { label?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-0.5">
      {label && <span className="text-[9px] uppercase tracking-widest text-support-700 mr-1 select-none">{label}</span>}
      {children}
    </div>
  )
}

export default function Toolbar({ editor, onInsertImage }: { editor: Editor | null; onInsertImage?: () => void }) {
  const [linkUrl, setLinkUrl] = useState('')
  const [showLinkInput, setShowLinkInput] = useState(false)
  const [showColorPicker, setShowColorPicker] = useState(false)
  const [showFontPicker, setShowFontPicker] = useState(false)
  const colorRef = useRef<HTMLDivElement>(null)
  const fontRef = useRef<HTMLDivElement>(null)

  const addLink = useCallback(() => {
    if (!editor) return
    if (linkUrl) {
      editor.chain().focus().extendMarkRange('link').setLink({ href: linkUrl }).run()
    }
    setShowLinkInput(false)
    setLinkUrl('')
  }, [editor, linkUrl])

  const addTable = useCallback(() => {
    if (!editor) return
    editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
  }, [editor])

  useEffect(() => {
    if (!showColorPicker && !showFontPicker) return
    const handle = (e: MouseEvent) => {
      if (showColorPicker && colorRef.current && !colorRef.current.contains(e.target as Node)) {
        setShowColorPicker(false)
      }
      if (showFontPicker && fontRef.current && !fontRef.current.contains(e.target as Node)) {
        setShowFontPicker(false)
      }
    }
    document.addEventListener('mousedown', handle)
    return () => document.removeEventListener('mousedown', handle)
  }, [showColorPicker, showFontPicker])

  if (!editor) return null

  const currentFont = EDITOR_FONTS.find(f => editor.isActive('textStyle', { fontFamily: f.value }))?.label || 'Merriweather'

  return (
    <div
      role="toolbar"
      aria-label="Text formatting"
      className="border-b border-support-800/40 bg-dark-900/95 backdrop-blur-sm"
    >
      <div className="flex items-center gap-1 px-4 py-1.5 overflow-x-auto">
        {/* Font picker */}
        <div ref={fontRef} className="relative">
          <button
            type="button"
            title="Font Family"
            onMouseDown={(e) => { e.preventDefault(); setShowFontPicker(!showFontPicker) }}
            className={clsx(
              'h-7 pl-2 pr-1.5 flex items-center gap-1 rounded cursor-pointer text-[11px]',
              'border transition-all duration-100',
              showFontPicker
                ? 'border-primary-700/60 bg-primary-800/30 text-primary-300'
                : 'border-support-700/40 text-support-400 hover:text-support-200 hover:border-support-600/50'
            )}
          >
            <IconTypography size={13} />
            <span className="max-w-20 truncate font-medium">{currentFont}</span>
            <IconChevronDown size={10} className="opacity-50" />
          </button>
          {showFontPicker && (
            <div className="absolute top-full left-0 mt-1.5 rounded-md border border-support-700/50 bg-dark-900 shadow-2xl shadow-black/40 py-1 z-50 w-52">
              {EDITOR_FONTS.map((f) => (
                <button
                  key={f.label}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault()
                    if (f.value) {
                      editor.chain().focus().setFontFamily(f.value).run()
                    } else {
                      editor.chain().focus().unsetFontFamily().run()
                    }
                    setShowFontPicker(false)
                  }}
                  className={clsx(
                    'w-full text-left px-3 py-1.5 text-[13px] cursor-pointer transition-colors',
                    'hover:bg-support-800/40',
                    editor.isActive('textStyle', { fontFamily: f.value })
                      ? 'text-primary-400'
                      : 'text-support-300'
                  )}
                  style={{ fontFamily: f.style }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <Sep />

        <Group>
          <Btn title={kb('Bold', `${mod}+B`)} active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}>
            <IconBold size={14} />
          </Btn>
          <Btn title={kb('Italic', `${mod}+I`)} active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}>
            <IconItalic size={14} />
          </Btn>
          <Btn title={kb('Underline', `${mod}+U`)} active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}>
            <IconUnderline size={14} />
          </Btn>
          <Btn title={kb('Strikethrough', `${mod}+${shift}+X`)} active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()}>
            <IconStrikethrough size={14} />
          </Btn>
        </Group>

        <Sep />

        <Group>
          <Btn title="Highlight" active={editor.isActive('highlight')} onClick={() => editor.chain().focus().toggleHighlight().run()}>
            <IconHighlight size={14} />
          </Btn>
          <div ref={colorRef} className="relative">
            <Btn title="Text Color" active={showColorPicker} onClick={() => setShowColorPicker(!showColorPicker)}>
              <IconPalette size={14} />
            </Btn>
            {showColorPicker && (
              <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1.5 rounded-md border border-support-700/50 bg-dark-900 shadow-2xl shadow-black/40 p-2 z-50">
                <div className="grid grid-cols-5 gap-1">
                  {TEXT_COLORS.map((c) => (
                    <button
                      key={c.label}
                      title={c.label}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault()
                        if (c.value) {
                          editor.chain().focus().setColor(c.value).run()
                        } else {
                          editor.chain().focus().unsetColor().run()
                        }
                        setShowColorPicker(false)
                      }}
                      className="size-5 rounded border border-white/8 hover:scale-125 transition-transform cursor-pointer"
                      style={{ backgroundColor: c.value || 'var(--color-support-200)' }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </Group>

        <Sep />

        <Group>
          <Btn title="Heading 1" active={editor.isActive('heading', { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}>
            <IconH1 size={14} />
          </Btn>
          <Btn title="Heading 2" active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
            <IconH2 size={14} />
          </Btn>
          <Btn title="Heading 3" active={editor.isActive('heading', { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
            <IconH3 size={14} />
          </Btn>
        </Group>

        <Sep />

        <Group>
          <Btn title="Bullet List" active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}>
            <IconList size={14} />
          </Btn>
          <Btn title="Ordered List" active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
            <IconListNumbers size={14} />
          </Btn>
          <Btn title="Task List" active={editor.isActive('taskList')} onClick={() => editor.chain().focus().toggleTaskList().run()}>
            <IconListCheck size={14} />
          </Btn>
        </Group>

        <Sep />

        <Group>
          <Btn title="Align Left" active={editor.isActive({ textAlign: 'left' })} onClick={() => editor.chain().focus().setTextAlign('left').run()}>
            <IconAlignLeft size={14} />
          </Btn>
          <Btn title="Align Center" active={editor.isActive({ textAlign: 'center' })} onClick={() => editor.chain().focus().setTextAlign('center').run()}>
            <IconAlignCenter size={14} />
          </Btn>
          <Btn title="Align Right" active={editor.isActive({ textAlign: 'right' })} onClick={() => editor.chain().focus().setTextAlign('right').run()}>
            <IconAlignRight size={14} />
          </Btn>
          <Btn title="Justify" active={editor.isActive({ textAlign: 'justify' })} onClick={() => editor.chain().focus().setTextAlign('justify').run()}>
            <IconAlignJustified size={14} />
          </Btn>
        </Group>

        <Sep />

        <Group>
          <Btn title="Blockquote" active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
            <IconQuote size={14} />
          </Btn>
          <Btn title="Code Block" active={editor.isActive('codeBlock')} onClick={() => editor.chain().focus().toggleCodeBlock().run()}>
            <IconCode size={14} />
          </Btn>
          <Btn title="Horizontal Rule" onClick={() => editor.chain().focus().setHorizontalRule().run()}>
            <IconSeparator size={14} />
          </Btn>
        </Group>

        <Sep />

        <Group>
          <Btn title={kb('Link', `${mod}+K`)} active={editor.isActive('link')} onClick={() => {
            if (editor.isActive('link')) {
              editor.chain().focus().unsetLink().run()
            } else {
              setShowLinkInput(true)
            }
          }}>
            <IconLink size={14} />
          </Btn>
          <Btn title="Image" onClick={() => onInsertImage?.()}>
            <IconPhoto size={14} />
          </Btn>
          <Btn title="Table" onClick={addTable}>
            <IconTable size={14} />
          </Btn>
        </Group>

        <Sep />

        <Group>
          <Btn title={kb('Undo', `${mod}+Z`)} onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()}>
            <IconArrowBackUp size={14} />
          </Btn>
          <Btn title={kb('Redo', `${mod}+${shift}+Z`)} onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()}>
            <IconArrowForwardUp size={14} />
          </Btn>
        </Group>
      </div>

      {showLinkInput && (
        <div className="flex items-center gap-2 px-4 py-1.5 border-t border-support-800/30">
          <span className="text-[10px] text-support-600 font-medium uppercase tracking-wider">url</span>
          <input
            type="url"
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://example.com"
            className="flex-1 h-7 px-2.5 text-[13px] bg-transparent border border-support-700/40 rounded outline-none focus:border-primary-600 transition-colors"
            onKeyDown={(e) => { if (e.key === 'Enter') addLink(); if (e.key === 'Escape') { setShowLinkInput(false); setLinkUrl('') } }}
            autoFocus
          />
          <button
            onClick={addLink}
            aria-label="Apply link"
            className="h-7 px-3 text-[11px] font-medium border border-primary-700/60 text-primary-300 rounded hover:bg-primary-800/40 cursor-pointer transition-colors"
          >
            Apply
          </button>
          <button
            onClick={() => { setShowLinkInput(false); setLinkUrl('') }}
            aria-label="Cancel"
            className="size-7 flex items-center justify-center text-support-500 rounded hover:text-support-200 cursor-pointer transition-colors"
          >
            <IconX size={14} />
          </button>
        </div>
      )}
    </div>
  )
}
