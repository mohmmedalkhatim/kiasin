import { Editor } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import clsx from 'clsx'
import {
  IconBold, IconItalic, IconUnderline, IconStrikethrough,
  IconHighlight, IconCode, IconLink, IconX, IconCheck,
  IconH1, IconH2, IconH3,
  IconAlignLeft, IconAlignCenter, IconAlignRight,
  IconPalette,
} from '@tabler/icons-react'
import { useCallback, useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'

const mod = navigator.platform.includes('Mac') ? '⌘' : 'Ctrl'
const shift = navigator.platform.includes('Mac') ? '⇧' : 'Shift'

function kb(label: string, shortcut?: string) {
  return shortcut ? `${label} (${shortcut})` : label
}

const TEXT_COLORS = [
  { label: 'Default', value: '' },
  { label: 'Blue', value: 'var(--color-primary-400)' },
  { label: 'Red', value: 'var(--color-danger-400)' },
  { label: 'Green', value: 'var(--color-success-400)' },
  { label: 'Orange', value: 'var(--color-warning-400)' },
  { label: 'Cyan', value: 'var(--color-info-400)' },
  { label: 'Gray', value: 'var(--color-support-400)' },
  { label: 'Purple', value: '#c084fc' },
  { label: 'Pink', value: '#f472b6' },
]

function BubbleButton({ active, onClick, children, title }: {
  active?: boolean
  onClick: () => void
  children: React.ReactNode
  title: string
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onMouseDown={(e) => { e.preventDefault(); onClick() }}
      className={clsx(
        'size-7 flex items-center justify-center rounded-md cursor-pointer',
        'transition-colors duration-100',
        'text-support-300 hover:text-white hover:bg-white/10 active:scale-95',
        active && 'bg-white/15 text-primary-400'
      )}
    >
      {children}
    </button>
  )
}

function Sep() {
  return <div className="w-px h-4 bg-white/15 mx-0.5" />
}

function ColorPicker({ editor, onClose, anchorRef }: {
  editor: Editor
  onClose: () => void
  anchorRef: React.RefObject<HTMLButtonElement | null>
}) {
  const panelRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ x: 0, y: 0 })

  useEffect(() => {
    if (anchorRef.current) {
      const rect = anchorRef.current.getBoundingClientRect()
      setPos({ x: rect.left + rect.width / 2, y: rect.top - 8 })
    }
  }, [anchorRef])

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node
      if (panelRef.current?.contains(target)) return
      if (anchorRef.current?.contains(target)) return
      onClose()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', onDown, true)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown, true)
      document.removeEventListener('keydown', onKey)
    }
  }, [onClose, anchorRef])

  return createPortal(
    <div
      ref={panelRef}
      style={{ position: 'fixed', left: pos.x, top: pos.y, transform: 'translate(-50%, -100%)' }}
      className="rounded-lg border border-white/10 bg-[#1e1e20] shadow-xl shadow-black/40 p-1.5 z-[9999]"
    >
      <div className="flex gap-1">
        {TEXT_COLORS.map((c) => (
          <button
            key={c.label}
            title={c.label}
            type="button"
            onMouseDown={(e) => {
              e.preventDefault()
              e.stopPropagation()
              if (c.value) {
                editor.chain().focus().setColor(c.value).run()
              } else {
                editor.chain().focus().unsetColor().run()
              }
              onClose()
            }}
            className="size-5 rounded-full border border-white/10 hover:scale-125 transition-transform cursor-pointer"
            style={{ backgroundColor: c.value || 'var(--color-support-200)' }}
          />
        ))}
      </div>
    </div>,
    document.body
  )
}

export default function BubbleToolbar({ editor }: { editor: Editor | null }) {
  const [linkMode, setLinkMode] = useState(false)
  const [linkUrl, setLinkUrl] = useState('')
  const [showColors, setShowColors] = useState(false)
  const colorBtnRef = useRef<HTMLButtonElement>(null)

  const applyLink = useCallback(() => {
    if (!editor) return
    if (linkUrl) {
      editor.chain().focus().extendMarkRange('link').setLink({ href: linkUrl }).run()
    }
    setLinkMode(false)
    setLinkUrl('')
  }, [editor, linkUrl])

  const cancelLink = useCallback(() => {
    setLinkMode(false)
    setLinkUrl('')
  }, [])

  const closeColors = useCallback(() => setShowColors(false), [])

  if (!editor) return null

  return (
    <>
      <BubbleMenu
        editor={editor}
        options={{ placement: 'top', offset: { mainAxis: 8 } }}
        shouldShow={({ editor, from, to }) => from !== to && !editor.isActive('table')}
      >
        <div className="flex items-center gap-0.5 bg-[#1e1e20] border border-white/10 rounded-lg px-1.5 py-1 shadow-xl shadow-black/40">
          {linkMode ? (
            <div className="flex items-center gap-1.5">
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://..."
                className="w-48 h-6 px-2 text-xs bg-white/5 border border-white/10 rounded-md text-white outline-none focus:border-primary-500 placeholder:text-support-600"
                onKeyDown={(e) => { if (e.key === 'Enter') applyLink(); if (e.key === 'Escape') cancelLink() }}
                autoFocus
              />
              <button onMouseDown={(e) => { e.preventDefault(); applyLink() }} className="size-6 flex items-center justify-center text-primary-400 hover:text-primary-300 cursor-pointer rounded-md hover:bg-white/10">
                <IconCheck size={14} />
              </button>
              <button onMouseDown={(e) => { e.preventDefault(); cancelLink() }} className="size-6 flex items-center justify-center text-support-500 hover:text-support-300 cursor-pointer rounded-md hover:bg-white/10">
                <IconX size={14} />
              </button>
            </div>
          ) : (
            <>
              <BubbleButton title={kb('Bold', `${mod}+B`)} active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}>
                <IconBold size={14} />
              </BubbleButton>
              <BubbleButton title={kb('Italic', `${mod}+I`)} active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}>
                <IconItalic size={14} />
              </BubbleButton>
              <BubbleButton title={kb('Underline', `${mod}+U`)} active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}>
                <IconUnderline size={14} />
              </BubbleButton>
              <BubbleButton title={kb('Strikethrough', `${mod}+${shift}+X`)} active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()}>
                <IconStrikethrough size={14} />
              </BubbleButton>
              <BubbleButton title="Inline Code" active={editor.isActive('code')} onClick={() => editor.chain().focus().toggleCode().run()}>
                <IconCode size={14} />
              </BubbleButton>
              <BubbleButton title="Highlight" active={editor.isActive('highlight')} onClick={() => editor.chain().focus().toggleHighlight().run()}>
                <IconHighlight size={14} />
              </BubbleButton>

              <button
                ref={colorBtnRef}
                type="button"
                title="Text Color"
                aria-label="Text Color"
                onMouseDown={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  setShowColors(prev => !prev)
                }}
                className={clsx(
                  'size-7 flex items-center justify-center rounded-md cursor-pointer',
                  'transition-colors duration-100',
                  'text-support-300 hover:text-white hover:bg-white/10 active:scale-95',
                  showColors && 'bg-white/15 text-primary-400'
                )}
              >
                <IconPalette size={14} />
              </button>

              <Sep />

              <BubbleButton title="Heading 1" active={editor.isActive('heading', { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}>
                <IconH1 size={14} />
              </BubbleButton>
              <BubbleButton title="Heading 2" active={editor.isActive('heading', { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
                <IconH2 size={14} />
              </BubbleButton>
              <BubbleButton title="Heading 3" active={editor.isActive('heading', { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}>
                <IconH3 size={14} />
              </BubbleButton>

              <Sep />

              <BubbleButton title="Align Left" active={editor.isActive({ textAlign: 'left' })} onClick={() => editor.chain().focus().setTextAlign('left').run()}>
                <IconAlignLeft size={14} />
              </BubbleButton>
              <BubbleButton title="Align Center" active={editor.isActive({ textAlign: 'center' })} onClick={() => editor.chain().focus().setTextAlign('center').run()}>
                <IconAlignCenter size={14} />
              </BubbleButton>
              <BubbleButton title="Align Right" active={editor.isActive({ textAlign: 'right' })} onClick={() => editor.chain().focus().setTextAlign('right').run()}>
                <IconAlignRight size={14} />
              </BubbleButton>

              <Sep />

              <BubbleButton title={kb('Link', `${mod}+K`)} active={editor.isActive('link')} onClick={() => {
                if (editor.isActive('link')) {
                  editor.chain().focus().unsetLink().run()
                } else {
                  setLinkMode(true)
                }
              }}>
                <IconLink size={14} />
              </BubbleButton>
            </>
          )}
        </div>
      </BubbleMenu>

      {showColors && editor && (
        <ColorPicker editor={editor} onClose={closeColors} anchorRef={colorBtnRef} />
      )}
    </>
  )
}
