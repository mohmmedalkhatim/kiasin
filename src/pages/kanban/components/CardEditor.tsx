import { useEditor, EditorContent } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import Underline from "@tiptap/extension-underline"
import TextAlign from "@tiptap/extension-text-align"
import Highlight from "@tiptap/extension-highlight"
import Link from "@tiptap/extension-link"
import Placeholder from "@tiptap/extension-placeholder"
import TaskList from "@tiptap/extension-task-list"
import TaskItem from "@tiptap/extension-task-item"
import { TextStyle } from "@tiptap/extension-text-style"
import Color from "@tiptap/extension-color"
import { useEffect, useRef, useCallback } from "react"
import BubbleToolbar from "../../editor/BubbleToolbar"
import { SlashCommandExtension, SlashMenuComponent } from "../../editor/SlashMenu"

interface CardEditorProps {
  content: string | null
  onChange: (json: string) => void
}

export default function CardEditor({ content, onChange }: CardEditorProps) {
  const loadedRef = useRef(false)
  const saveTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined)

  const persistContent = useCallback(
    (editor: ReturnType<typeof useEditor>) => {
      if (!editor || !loadedRef.current) return
      onChange(JSON.stringify(editor.getJSON()))
    },
    [onChange]
  )

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        codeBlock: false,
        link: false,
        underline: false,
      }),
      Underline,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Highlight.configure({ multicolor: true }),
      Link.configure({ openOnClick: false, autolink: true }),
      Placeholder.configure({ placeholder: "Write something..." }),
      TaskList,
      TaskItem.configure({ nested: true }),
      TextStyle,
      Color,
      SlashCommandExtension,
    ],
    editorProps: {
      attributes: {
        class: "card-editor-content outline-none text-[13px] text-support-200 leading-relaxed min-h-[120px]",
      },
    },
    onUpdate: ({ editor }) => {
      clearTimeout(saveTimerRef.current)
      saveTimerRef.current = setTimeout(() => persistContent(editor), 600)
    },
  })

  useEffect(() => {
    if (!editor) return
    if (content) {
      try {
        editor.commands.setContent(JSON.parse(content))
      } catch {}
    }
    loadedRef.current = true
  }, [editor])

  useEffect(() => {
    if (!editor || !loadedRef.current) return
    if (!content) return
    const currentJson = JSON.stringify(editor.getJSON())
    if (currentJson !== content) {
      try {
        editor.commands.setContent(JSON.parse(content))
      } catch {}
    }
  }, [content])

  return (
    <div className="relative">
      <BubbleToolbar editor={editor} />
      <SlashMenuComponent editor={editor} />
      <EditorContent editor={editor} />
    </div>
  )
}
