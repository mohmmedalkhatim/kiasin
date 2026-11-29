import { Editor } from '@tiptap/react'
import { BubbleMenu } from '@tiptap/react/menus'
import clsx from 'clsx'
import {
  IconRowInsertTop, IconRowInsertBottom, IconRowRemove,
  IconColumnInsertLeft, IconColumnInsertRight, IconColumnRemove,
  IconArrowMerge, IconArrowsSplit, IconTableOff,
  IconLayoutDistributeHorizontal, IconArrowAutofitWidth,
} from '@tabler/icons-react'
import { Node as PMNode } from '@tiptap/pm/model'

function Btn({ onClick, children, title, danger }: {
  onClick: () => void
  children: React.ReactNode
  title: string
  danger?: boolean
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onMouseDown={(e) => { e.preventDefault(); onClick() }}
      className={clsx(
        'size-7 flex items-center justify-center rounded-md cursor-pointer transition-colors duration-100 active:scale-95',
        danger
          ? 'text-danger-400 hover:text-danger-300 hover:bg-danger-900/20'
          : 'text-support-300 hover:text-white hover:bg-white/10'
      )}
    >
      {children}
    </button>
  )
}

function Sep() {
  return <div className="w-px h-4 bg-white/15 mx-0.5" />
}

function getTableInfo(editor: Editor) {
  const { selection } = editor.state
  const $pos = selection.$from
  let tableNode: PMNode | null = null
  let tablePos = 0
  for (let d = $pos.depth; d > 0; d--) {
    if ($pos.node(d).type.name === 'table') {
      tableNode = $pos.node(d)
      tablePos = $pos.before(d)
      break
    }
  }
  if (!tableNode) return null

  const firstRow = tableNode.firstChild
  if (!firstRow) return null

  const colCount = firstRow.childCount
  return { tableNode, tablePos, colCount, firstRow }
}

function distributeColumnsEvenly(editor: Editor) {
  const info = getTableInfo(editor)
  if (!info) return

  const { tableNode, tablePos, colCount } = info
  const evenWidth = Math.floor(100 / colCount)
  const { tr } = editor.state
  let offset = tablePos + 1

  tableNode.forEach((row) => {
    offset += 1
    row.forEach((cell) => {
      const attrs = { ...cell.attrs, colwidth: [evenWidth] }
      tr.setNodeMarkup(offset, undefined, attrs)
      offset += cell.nodeSize
    })
  })

  editor.view.dispatch(tr)
}

function setCurrentColumnWidth(editor: Editor, widthPercent: number) {
  const { selection } = editor.state
  const $pos = selection.$from

  let colIndex = -1
  for (let d = $pos.depth; d > 0; d--) {
    const node = $pos.node(d)
    if (node.type.name === 'tableRow') {
      const cellPos = $pos.before(d + 1)
      let idx = 0
      let pos = $pos.before(d) + 1
      node.forEach((child, _offset) => {
        if (pos === cellPos) colIndex = idx
        pos += child.nodeSize
        idx++
      })
      break
    }
  }

  if (colIndex < 0) return

  const info = getTableInfo(editor)
  if (!info) return

  const { tableNode, tablePos } = info
  const { tr } = editor.state
  let offset = tablePos + 1

  tableNode.forEach((row) => {
    offset += 1
    let ci = 0
    row.forEach((cell) => {
      if (ci === colIndex) {
        const attrs = { ...cell.attrs, colwidth: [widthPercent] }
        tr.setNodeMarkup(offset, undefined, attrs)
      }
      offset += cell.nodeSize
      ci++
    })
  })

  editor.view.dispatch(tr)
}

export default function TableToolbar({ editor }: { editor: Editor | null }) {
  if (!editor) return null

  return (
    <BubbleMenu
      editor={editor}
      options={{ placement: 'top', offset: { mainAxis: 8 } }}
      shouldShow={({ editor }) => editor.isActive('table')}
    >
      <div className="flex items-center gap-0.5 bg-[#1e1e20] border border-white/10 rounded-lg px-1.5 py-1 shadow-xl shadow-black/40">
        <Btn title="Add row above" onClick={() => editor.chain().focus().addRowBefore().run()}>
          <IconRowInsertTop size={14} />
        </Btn>
        <Btn title="Add row below" onClick={() => editor.chain().focus().addRowAfter().run()}>
          <IconRowInsertBottom size={14} />
        </Btn>
        <Btn title="Delete row" onClick={() => editor.chain().focus().deleteRow().run()}>
          <IconRowRemove size={14} />
        </Btn>

        <Sep />

        <Btn title="Add column left" onClick={() => editor.chain().focus().addColumnBefore().run()}>
          <IconColumnInsertLeft size={14} />
        </Btn>
        <Btn title="Add column right" onClick={() => editor.chain().focus().addColumnAfter().run()}>
          <IconColumnInsertRight size={14} />
        </Btn>
        <Btn title="Delete column" onClick={() => editor.chain().focus().deleteColumn().run()}>
          <IconColumnRemove size={14} />
        </Btn>

        <Sep />

        <Btn title="Distribute columns evenly" onClick={() => distributeColumnsEvenly(editor)}>
          <IconLayoutDistributeHorizontal size={14} />
        </Btn>
        <Btn title="Auto-fit column width" onClick={() => setCurrentColumnWidth(editor, 0)}>
          <IconArrowAutofitWidth size={14} />
        </Btn>

        <Sep />

        <Btn title="Merge cells" onClick={() => editor.chain().focus().mergeCells().run()}>
          <IconArrowMerge size={14} />
        </Btn>
        <Btn title="Split cell" onClick={() => editor.chain().focus().splitCell().run()}>
          <IconArrowsSplit size={14} />
        </Btn>

        <Sep />

        <Btn title="Delete table" danger onClick={() => editor.chain().focus().deleteTable().run()}>
          <IconTableOff size={14} />
        </Btn>
      </div>
    </BubbleMenu>
  )
}
