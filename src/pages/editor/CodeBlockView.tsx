import { NodeViewWrapper, NodeViewContent, NodeViewProps } from '@tiptap/react'
import { IconCopy, IconCheck, IconChevronDown } from '@tabler/icons-react'
import { useState, useCallback, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'

const LANGUAGES = [
  'plaintext', 'javascript', 'typescript', 'python', 'rust', 'html', 'css',
  'json', 'sql', 'bash', 'go', 'java', 'c', 'cpp', 'ruby', 'php', 'yaml',
  'toml', 'markdown', 'xml',
]

function CodeBlockView({ node, updateAttributes }: NodeViewProps) {
  const currentLang = node.attrs.language || 'plaintext'
  const [copied, setCopied] = useState(false)
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [pos, setPos] = useState({ top: 0, left: 0 })
  const triggerRef = useRef<HTMLButtonElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const copyCode = useCallback(() => {
    navigator.clipboard.writeText(node.textContent)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }, [node])

  useEffect(() => {
    if (!open) return
    setTimeout(() => searchRef.current?.focus(), 0)
    const handle = (e: MouseEvent) => {
      if (
        dropdownRef.current && !dropdownRef.current.contains(e.target as Node) &&
        triggerRef.current && !triggerRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
        setSearch('')
      }
    }
    document.addEventListener('mousedown', handle)
    return () => document.removeEventListener('mousedown', handle)
  }, [open])

  const openDropdown = useCallback(() => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect()
      setPos({ top: rect.bottom + 4, left: rect.left })
    }
    setOpen((o) => !o)
  }, [])

  const filtered = LANGUAGES.filter((l) => l.includes(search.toLowerCase()))

  return (
    <NodeViewWrapper as="pre" className="code-block-wrapper group">
      <div className="code-block-header" contentEditable={false}>
        <button
          ref={triggerRef}
          onClick={openDropdown}
          className="code-block-lang-btn"
        >
          <span>{currentLang}</span>
          <IconChevronDown size={10} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
        {open && createPortal(
          <div ref={dropdownRef} className="code-block-dropdown" style={{ top: pos.top, left: pos.left }}>
            <div className="code-block-dropdown-search">
              <input
                ref={searchRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter..."
                className="code-block-dropdown-input"
                onKeyDown={(e) => {
                  if (e.key === 'Escape') { setOpen(false); setSearch('') }
                  if (e.key === 'Enter' && filtered.length === 1) {
                    updateAttributes({ language: filtered[0] })
                    setOpen(false)
                    setSearch('')
                  }
                }}
              />
            </div>
            <div className="code-block-dropdown-list">
              {filtered.length === 0 ? (
                <div className="code-block-dropdown-empty">No match</div>
              ) : (
                filtered.map((lang) => (
                  <button
                    key={lang}
                    onMouseDown={(e) => {
                      e.preventDefault()
                      updateAttributes({ language: lang })
                      setOpen(false)
                      setSearch('')
                    }}
                    className={`code-block-dropdown-item ${lang === currentLang ? 'active' : ''}`}
                  >
                    {lang}
                  </button>
                ))
              )}
            </div>
          </div>,
          document.body
        )}
        <button
          onClick={copyCode}
          className="code-block-copy"
          title="Copy code"
        >
          {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
        </button>
      </div>
      <NodeViewContent as={"code" as any} />
    </NodeViewWrapper>
  )
}

export default CodeBlockView
