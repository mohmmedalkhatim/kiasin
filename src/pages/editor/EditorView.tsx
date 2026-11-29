import { useEditor, EditorContent, ReactNodeViewRenderer } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Highlight from "@tiptap/extension-highlight";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import { Table } from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import Typography from "@tiptap/extension-typography";
import { TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import FontFamily from "@tiptap/extension-font-family";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import { createLowlight, common } from "lowlight";
import Header from "../../components/header";
import BubbleToolbar from "./BubbleToolbar";
import TableToolbar from "./TableToolbar";
import { SlashCommandExtension, SlashMenuComponent } from "./SlashMenu";
import CodeBlockView from "./CodeBlockView";
import { Dialog } from "../../components/Dialog";
import Button from "../../components/Button";
import { useState, useCallback, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Channel, invoke } from "@tauri-apps/api/core";
import type { AppDispatch } from "../../contexts/store";
import { list_note_props } from "../../contexts/notes";
import PropertiesPanel from "./PropertiesPanel";
import {
  IconUpload,
  IconBold, IconItalic, IconUnderline, IconStrikethrough,
  IconHighlight, IconCode,
  IconH1, IconH2, IconH3,
  IconList, IconListNumbers, IconListCheck,
  IconQuote, IconCode as IconCodeBlock, IconSeparator,
  IconPhoto, IconTable,
  IconFileExport, IconMarkdown,
  IconCopy, IconCut, IconClipboard, IconClearFormatting,
  IconArrowBackUp, IconArrowForwardUp,
  IconDeviceFloppy, IconLayoutSidebar, IconLayoutSidebarRight,
} from "@tabler/icons-react";
import "./editor.css";

const lowlight = createLowlight(common);

const FONTS = [
  { label: "Merriweather", value: "Merriweather", category: "Serif" },
  { label: "Lora", value: "Lora", category: "Serif" },
  { label: "Crimson Text", value: "Crimson Text", category: "Serif" },
  { label: "Source Serif 4", value: "Source Serif 4", category: "Serif" },
  { label: "Inter", value: "Inter", category: "Sans" },
  { label: "System Sans", value: "system-ui", category: "Sans" },
  { label: "JetBrains Mono", value: "JetBrains Mono", category: "Mono" },
];

interface Note {
  id: string;
  title: string | null;
  content: string | null;
  area_id: string | null;
  extra_values: any | null;
  created: string;
  updated: string | null;
}

async function fetchNote(id: string): Promise<Note | null> {
  return new Promise((resolve) => {
    const channel = new Channel<Note[]>((res) => resolve(res[0] ?? null));
    invoke("notes_control", {
      payload: { command: "retrieve", id },
      channel,
    }).catch(() => resolve(null));
  });
}

async function saveNote(note: {
  id: string;
  title?: string | null;
  content?: string | null;
  area_id?: string | null;
  extra_values?: any;
}): Promise<void> {
  const channel = new Channel();
  await invoke("notes_control", {
    payload: {
      command: "update",
      item: {
        id: note.id,
        title: note.title ?? null,
        content: note.content ?? null,
        area_id: note.area_id ?? null,
        extra_values: note.extra_values ?? null,
      },
    },
    channel,
  });
}

function EditorPage() {
  const { id: noteId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useDispatch<AppDispatch>();
  const [note, setNote] = useState<Note | null>(null);
  const [title, setTitle] = useState("");
  const [wordCount, setWordCount] = useState({ words: 0, characters: 0 });
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">(
    "idle",
  );
  const [showImageDialog, setShowImageDialog] = useState(false);
  const [imageTab, setImageTab] = useState<"url" | "upload">("url");
  const [imageUrl, setImageUrl] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [showFind, setShowFind] = useState(false);
  const [findText, setFindText] = useState("");
  const [replaceText, setReplaceText] = useState("");
  const [fontSearch, setFontSearch] = useState("");
  const [fontDropdownOpen, setFontDropdownOpen] = useState(false);
  const [findResults, setFindResults] = useState({ current: 0, total: 0 });
  const [headings, setHeadings] = useState<{ level: number; text: string; pos: number }[]>([]);
  const loadedRef = useRef(false);
  const findInputRef = useRef<HTMLInputElement>(null);
  const fontDropdownRef = useRef<HTMLDivElement>(null);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  const readingTime = Math.max(1, Math.ceil(wordCount.words / 238));

  const updateWordCount = useCallback(
    (editor: ReturnType<typeof useEditor>) => {
      if (!editor) return;
      const text = editor.state.doc.textContent;
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      setWordCount({ words, characters: text.length });
    },
    [],
  );

  const extractHeadings = useCallback(
    (editor: ReturnType<typeof useEditor>) => {
      if (!editor) return;
      const items: { level: number; text: string; pos: number }[] = [];
      editor.state.doc.descendants((node, pos) => {
        if (node.type.name === "heading") {
          items.push({ level: node.attrs.level, text: node.textContent, pos });
        }
      });
      setHeadings(items);
    },
    [],
  );

  const persistNote = useCallback(
    async (editor: ReturnType<typeof useEditor>, noteTitle: string) => {
      if (!editor || !loadedRef.current || !note) return;
      const content = JSON.stringify(editor.getJSON());
      await saveNote({ ...note, title: noteTitle, content });
    },
    [note],
  );

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        codeBlock: false,
        link: false,
        underline: false,
      }),
      CodeBlockLowlight.extend({
        addNodeView() {
          return ReactNodeViewRenderer(CodeBlockView);
        },
      }).configure({ lowlight }),
      Underline,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Highlight.configure({ multicolor: true }),
      Link.configure({ openOnClick: false, autolink: true }),
      Image,
      Placeholder.configure({ placeholder: "Once upon a time..." }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Table.configure({ resizable: true }),
      TableRow,
      TableCell,
      TableHeader,
      Typography,
      TextStyle,
      Color,
      FontFamily,
      SlashCommandExtension,
    ],
    editorProps: {
      attributes: {
        class: "tiptap-editor",
      },
      handleDrop: (view, event, _slice, moved) => {
        if (moved) return false;
        const files = event.dataTransfer?.files;
        if (!files?.length) return false;
        const image = Array.from(files).find((f) =>
          f.type.startsWith("image/"),
        );
        if (!image) return false;
        event.preventDefault();
        const reader = new FileReader();
        reader.onload = () => {
          const { schema } = view.state;
          const pos = view.posAtCoords({
            left: event.clientX,
            top: event.clientY,
          });
          if (pos && typeof reader.result === "string") {
            const node = schema.nodes.image.create({ src: reader.result });
            const tr = view.state.tr.insert(pos.pos, node);
            view.dispatch(tr);
          }
        };
        reader.readAsDataURL(image);
        return true;
      },
      handlePaste: (view, event) => {
        const items = event.clipboardData?.items;
        if (!items) return false;
        for (const item of Array.from(items)) {
          if (item.type.startsWith("image/")) {
            event.preventDefault();
            const file = item.getAsFile();
            if (!file) return false;
            const reader = new FileReader();
            reader.onload = () => {
              if (typeof reader.result === "string") {
                const { schema } = view.state;
                const node = schema.nodes.image.create({ src: reader.result });
                const tr = view.state.tr.replaceSelectionWith(node);
                view.dispatch(tr);
              }
            };
            reader.readAsDataURL(file);
            return true;
          }
        }
        return false;
      },
    },
    onUpdate: ({ editor }) => {
      updateWordCount(editor);
      extractHeadings(editor);
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => persistNote(editor, title), 800);
    },
  });

  const scrollToPos = useCallback(
    (pos: number) => {
      if (!editor) return;
      editor.chain().focus().setTextSelection(pos).run();
      const domPos = editor.view.coordsAtPos(pos);
      window.scrollTo({ top: window.scrollY + domPos.top - 200, behavior: "smooth" });
    },
    [editor],
  );

  const findInDocument = useCallback(
    (query: string, direction: "next" | "prev" = "next") => {
      if (!editor || !query) {
        setFindResults({ current: 0, total: 0 });
        return;
      }
      const text = editor.state.doc.textContent.toLowerCase();
      const q = query.toLowerCase();
      const matches: number[] = [];
      let idx = text.indexOf(q);
      while (idx !== -1) {
        matches.push(idx);
        idx = text.indexOf(q, idx + 1);
      }
      if (!matches.length) {
        setFindResults({ current: 0, total: 0 });
        return;
      }
      const cursorPos = editor.state.selection.from;
      let docOffset = 0;
      let cursorTextOffset = 0;
      editor.state.doc.descendants((node, pos) => {
        if (node.isText && pos < cursorPos) {
          cursorTextOffset = docOffset + Math.min(node.nodeSize, cursorPos - pos);
        }
        if (node.isText) docOffset += node.nodeSize;
      });
      let matchIdx: number;
      if (direction === "next") {
        matchIdx = matches.findIndex((m) => m > cursorTextOffset) ?? 0;
        if (matchIdx === -1) matchIdx = 0;
      } else {
        matchIdx = matches.length - 1;
        for (let i = matches.length - 1; i >= 0; i--) {
          if (matches[i] < cursorTextOffset - 1) { matchIdx = i; break; }
        }
      }
      setFindResults({ current: matchIdx + 1, total: matches.length });

      let charCount = 0;
      let targetPos = 0;
      editor.state.doc.descendants((node, pos) => {
        if (targetPos) return false;
        if (node.isText) {
          if (charCount + node.nodeSize > matches[matchIdx]) {
            targetPos = pos + (matches[matchIdx] - charCount);
            return false;
          }
          charCount += node.nodeSize;
        }
      });
      if (targetPos) {
        editor.chain().focus().setTextSelection({ from: targetPos, to: targetPos + query.length }).run();
      }
    },
    [editor],
  );

  const replaceOne = useCallback(() => {
    if (!editor || !findText) return;
    const { from, to } = editor.state.selection;
    const selected = editor.state.doc.textBetween(from, to);
    if (selected.toLowerCase() === findText.toLowerCase()) {
      editor.chain().focus().insertContent(replaceText).run();
      findInDocument(findText, "next");
    }
  }, [editor, findText, replaceText, findInDocument]);

  const replaceAll = useCallback(() => {
    if (!editor || !findText) return;
    const html = editor.getHTML();
    const regex = new RegExp(findText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
    editor.commands.setContent(html.replace(regex, replaceText));
    setFindResults({ current: 0, total: 0 });
  }, [editor, findText, replaceText]);

  const exportMarkdown = useCallback(() => {
    if (!editor) return;
    const json = editor.getJSON();
    const toMd = (nodes: any[]): string => {
      if (!nodes) return "";
      return nodes.map((n: any) => {
        if (n.type === "heading") return `${"#".repeat(n.attrs?.level || 1)} ${toMd(n.content)}\n\n`;
        if (n.type === "paragraph") return `${toMd(n.content)}\n\n`;
        if (n.type === "bulletList") return n.content?.map((li: any) => `- ${toMd(li.content)}`).join("\n") + "\n\n";
        if (n.type === "orderedList") return n.content?.map((li: any, i: number) => `${i + 1}. ${toMd(li.content)}`).join("\n") + "\n\n";
        if (n.type === "listItem") return toMd(n.content);
        if (n.type === "blockquote") return `> ${toMd(n.content)}`;
        if (n.type === "codeBlock") return `\`\`\`${n.attrs?.language || ""}\n${n.content?.[0]?.text || ""}\n\`\`\`\n\n`;
        if (n.type === "horizontalRule") return "---\n\n";
        if (n.type === "image") return `![${n.attrs?.alt || ""}](${n.attrs?.src})\n\n`;
        if (n.type === "taskList") return n.content?.map((li: any) => `- [${li.attrs?.checked ? "x" : " "}] ${toMd(li.content)}`).join("\n") + "\n\n";
        if (n.type === "taskItem") return toMd(n.content);
        if (n.type === "text") {
          let t = n.text || "";
          n.marks?.forEach((m: any) => {
            if (m.type === "bold") t = `**${t}**`;
            if (m.type === "italic") t = `*${t}*`;
            if (m.type === "code") t = `\`${t}\``;
            if (m.type === "link") t = `[${t}](${m.attrs?.href})`;
            if (m.type === "strike") t = `~~${t}~~`;
          });
          return t;
        }
        if (n.content) return toMd(n.content);
        return "";
      }).join("");
    };
    const md = toMd(json.content || []).replace(/\n{3,}/g, "\n\n").trim();
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.toLowerCase().replace(/\s+/g, "-")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }, [editor, title]);

  useEffect(() => {
    if (!noteId || !editor) return;
    (async () => {
      const fetched = await fetchNote(noteId!);
      if (!fetched) {
        navigate("/");
        return;
      }
      setNote(fetched);
      setTitle(fetched.title || "Untitled");
      dispatch(list_note_props(fetched.id));
      if (fetched.content) {
        try {
          editor.commands.setContent(JSON.parse(fetched.content));
        } catch {}
      }
      requestAnimationFrame(() => {
        const editorEl = document.querySelector(".tiptap-editor");
        if (editorEl) editorEl.scrollTop = 0;
        editorEl?.closest(".overflow-auto")?.scrollTo(0, 0);
      });
      loadedRef.current = true;
      updateWordCount(editor);
    })();
  }, [editor, noteId]);

  useEffect(() => {
    if (!loadedRef.current || !editor) return;
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => persistNote(editor, title), 800);
  }, [title]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "f") {
        e.preventDefault();
        setShowFind(true);
        setTimeout(() => findInputRef.current?.focus(), 50);
      }
      if (e.key === "Escape" && showFind) {
        setShowFind(false);
        setFindText("");
        setReplaceText("");
        setFindResults({ current: 0, total: 0 });
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showFind]);

  useEffect(() => {
    if (!fontDropdownOpen) return;
    const handle = (e: MouseEvent) => {
      if (fontDropdownRef.current && !fontDropdownRef.current.contains(e.target as Node)) {
        setFontDropdownOpen(false);
        setFontSearch("");
      }
    };
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, [fontDropdownOpen]);

  const filteredFonts = FONTS.filter((f) =>
    f.label.toLowerCase().includes(fontSearch.toLowerCase()) ||
    f.category.toLowerCase().includes(fontSearch.toLowerCase())
  );
  const currentFont = FONTS.find((f) => editor?.isActive("textStyle", { fontFamily: f.value }))?.label || "Merriweather";

  const handleSave = useCallback(async () => {
    if (!editor) return;
    setSaveState("saving");
    await persistNote(editor, title);
    setSaveState("saved");
    setTimeout(() => setSaveState("idle"), 1500);
  }, [editor, title, persistNote]);

  const exportHTML = useCallback(() => {
    if (!editor) return;
    const html = editor.getHTML();
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.toLowerCase().replace(/\s+/g, "-")}.html`;
    a.click();
    URL.revokeObjectURL(url);
  }, [editor, title]);

  const insertImage = useCallback(
    (src: string) => {
      if (!editor || !src) return;
      editor.chain().focus().setImage({ src }).run();
      setShowImageDialog(false);
      setImageUrl("");
      setImagePreview("");
      setImageTab("url");
    },
    [editor],
  );

  const handleImageUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImagePreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }, []);

  const openImageDialog = useCallback(() => {
    setShowImageDialog(true);
  }, []);

  const [showSidebar, setShowSidebar] = useState(true);
  const [sidebarTab, setSidebarTab] = useState<"controls" | "outline" | "find" | "props">("controls");

  return (
    <div className="flex flex-col overflow-hidden" style={{ height: "calc(100vh - 2.5rem)" }}>
      <Header>
        <div className="flex items-center gap-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="text-[13px] bg-transparent outline-none border-none w-64 placeholder:text-support-600 focus-visible:outline-none text-support-200"
            placeholder="Untitled document..."
          />
          {saveState === "saved" && (
            <span className="text-[10px] text-support-600">Saved</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Undo" onMouseDown={(e) => { e.preventDefault(); editor?.chain().focus().undo().run() }} disabled={!editor?.can().undo()}>
            <IconArrowBackUp size={16} />
          </button>
          <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Redo" onMouseDown={(e) => { e.preventDefault(); editor?.chain().focus().redo().run() }} disabled={!editor?.can().redo()}>
            <IconArrowForwardUp size={16} />
          </button>
          <div className="w-px h-4 bg-border-main mx-1" />
          <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Cut" onClick={() => document.execCommand("cut")}>
            <IconCut size={16} />
          </button>
          <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Copy" onClick={() => document.execCommand("copy")}>
            <IconCopy size={16} />
          </button>
          <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Paste" onClick={() => navigator.clipboard.readText().then((t) => editor?.chain().focus().insertContent(t).run())}>
            <IconClipboard size={16} />
          </button>
          <div className="w-px h-4 bg-border-main mx-1" />
          <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Clear Formatting" onMouseDown={(e) => { e.preventDefault(); editor?.chain().focus().clearNodes().unsetAllMarks().run() }}>
            <IconClearFormatting size={16} />
          </button>
          <div className="w-px h-4 bg-border-main mx-1" />
          <Button
            variant="tonal"
            size="xs"
            onClick={() => setShowSidebar((s) => !s)}
            icon={showSidebar ? <IconLayoutSidebarRight size={16} /> : <IconLayoutSidebar size={16} />}
            title={showSidebar ? "Hide sidebar" : "Show sidebar"}
          />
          <Button
            size="xs"
            onClick={handleSave}
            icon={<IconDeviceFloppy size={16} />}
            title="Save"
          >
            Save
          </Button>
        </div>
      </Header>

      <div className="pt-[72px] flex flex-1 min-h-0">
        {/* Main editor panel */}
        <div className="flex-1 overflow-auto relative">
          <div className="relative min-h-full">
            <BubbleToolbar editor={editor} />
            <TableToolbar editor={editor} />
            <SlashMenuComponent
              editor={editor}
              onInsertImage={openImageDialog}
            />
            <EditorContent editor={editor} />
            <div className="h-[300px] w-full" onClick={() => editor?.commands.focus("end")} />
          </div>

          {/* Wordcraft-style word counter */}
          <div className="fixed bottom-5 z-20 rounded px-2.5 py-0.5 text-[14px] text-support-600 tabular-nums select-none bg-dark-900/90" style={{ right: showSidebar ? "calc(320px + 30px)" : "30px" }}>
            {wordCount.words} {wordCount.words !== 1 ? "words" : "word"}
          </div>
        </div>

        {showSidebar && (
          <aside className="w-[300px] shrink-0 border-l border-border-main bg-dark-900 flex flex-col overflow-hidden">
            <div className="flex border-b border-border-main">
              {(["controls", "outline", "find", "props"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => { setSidebarTab(tab); if (tab === "find") setTimeout(() => findInputRef.current?.focus(), 50); }}
                  className={`flex-1 py-2.5 text-[11px] font-medium uppercase tracking-wide cursor-pointer transition-colors ${
                    sidebarTab === tab
                      ? "text-support-100 border-b-2 border-primary-600 bg-hover-subtle"
                      : "text-support-600 hover:text-support-300 hover:bg-hover-subtle"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {sidebarTab === "controls" && (
                <>
                  <section>
                    <h4 className="text-[10px] font-semibold text-support-500 uppercase tracking-wider mb-2">Format</h4>
                    <div className="flex flex-wrap gap-0.5">
                      <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Bold" onMouseDown={(e) => { e.preventDefault(); editor?.chain().focus().toggleBold().run() }}><IconBold size={16} /></button>
                      <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Italic" onMouseDown={(e) => { e.preventDefault(); editor?.chain().focus().toggleItalic().run() }}><IconItalic size={16} /></button>
                      <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Underline" onMouseDown={(e) => { e.preventDefault(); editor?.chain().focus().toggleUnderline().run() }}><IconUnderline size={16} /></button>
                      <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Strikethrough" onMouseDown={(e) => { e.preventDefault(); editor?.chain().focus().toggleStrike().run() }}><IconStrikethrough size={16} /></button>
                      <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Highlight" onMouseDown={(e) => { e.preventDefault(); editor?.chain().focus().toggleHighlight().run() }}><IconHighlight size={16} /></button>
                      <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Inline Code" onMouseDown={(e) => { e.preventDefault(); editor?.chain().focus().toggleCode().run() }}><IconCode size={16} /></button>
                    </div>
                  </section>

                  <section>
                    <h4 className="text-[10px] font-semibold text-support-500 uppercase tracking-wider mb-2">Structure</h4>
                    <div className="flex flex-wrap gap-0.5">
                      <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Heading 1" onMouseDown={(e) => { e.preventDefault(); editor?.chain().focus().toggleHeading({ level: 1 }).run() }}><IconH1 size={16} /></button>
                      <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Heading 2" onMouseDown={(e) => { e.preventDefault(); editor?.chain().focus().toggleHeading({ level: 2 }).run() }}><IconH2 size={16} /></button>
                      <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Heading 3" onMouseDown={(e) => { e.preventDefault(); editor?.chain().focus().toggleHeading({ level: 3 }).run() }}><IconH3 size={16} /></button>
                      <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Bullet List" onMouseDown={(e) => { e.preventDefault(); editor?.chain().focus().toggleBulletList().run() }}><IconList size={16} /></button>
                      <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Numbered List" onMouseDown={(e) => { e.preventDefault(); editor?.chain().focus().toggleOrderedList().run() }}><IconListNumbers size={16} /></button>
                      <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Task List" onMouseDown={(e) => { e.preventDefault(); editor?.chain().focus().toggleTaskList().run() }}><IconListCheck size={16} /></button>
                      <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Blockquote" onMouseDown={(e) => { e.preventDefault(); editor?.chain().focus().toggleBlockquote().run() }}><IconQuote size={16} /></button>
                      <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Code Block" onMouseDown={(e) => { e.preventDefault(); editor?.chain().focus().toggleCodeBlock().run() }}><IconCodeBlock size={16} /></button>
                      <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Divider" onMouseDown={(e) => { e.preventDefault(); editor?.chain().focus().setHorizontalRule().run() }}><IconSeparator size={16} /></button>
                    </div>
                  </section>

                  <section>
                    <h4 className="text-[10px] font-semibold text-support-500 uppercase tracking-wider mb-2">Insert</h4>
                    <div className="flex flex-wrap gap-0.5">
                      <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Image" onClick={openImageDialog}><IconPhoto size={16} /></button>
                      <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Table" onMouseDown={(e) => { e.preventDefault(); editor?.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() }}><IconTable size={16} /></button>
                    </div>
                  </section>

                  <section>
                    <h4 className="text-[10px] font-semibold text-support-500 uppercase tracking-wider mb-2">Font</h4>
                    <div ref={fontDropdownRef} className="relative">
                      <button
                        onClick={() => setFontDropdownOpen((o) => !o)}
                        className="w-full h-9 px-3 flex items-center justify-between rounded-md bg-hover-subtle border border-border-main text-[13px] text-support-200 cursor-pointer hover:bg-hover-main transition-colors"
                        style={{ fontFamily: currentFont }}
                      >
                        <span className="truncate">{currentFont}</span>
                        <svg width="10" height="6" viewBox="0 0 10 6" className={`shrink-0 text-support-500 transition-transform ${fontDropdownOpen ? "rotate-180" : ""}`}>
                          <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </button>
                      {fontDropdownOpen && (
                        <div className="absolute top-full left-0 right-0 mt-1 rounded-md bg-dark-900 border border-border-main shadow-xl shadow-black/30 z-50 overflow-hidden">
                          <div className="p-1.5 border-b border-border-main">
                            <input
                              type="text"
                              value={fontSearch}
                              onChange={(e) => setFontSearch(e.target.value)}
                              placeholder="Search fonts..."
                              className="w-full h-7 px-2.5 text-[12px] bg-hover-subtle rounded outline-none text-support-200 placeholder:text-support-600 focus:bg-hover-main transition-colors"
                              autoFocus
                            />
                          </div>
                          <div className="max-h-48 overflow-y-auto py-1">
                            {filteredFonts.length === 0 ? (
                              <div className="px-3 py-2 text-[12px] text-support-600 italic">No fonts found</div>
                            ) : (
                              filteredFonts.map((f) => (
                                <button
                                  key={f.value}
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    if (f.value === "system-ui") {
                                      editor?.chain().focus().unsetFontFamily().run();
                                    } else {
                                      editor?.chain().focus().setFontFamily(f.value).run();
                                    }
                                    setFontDropdownOpen(false);
                                    setFontSearch("");
                                  }}
                                  className={`w-full text-left px-3 py-1.5 text-[13px] cursor-pointer transition-colors flex items-center justify-between ${
                                    currentFont === f.label
                                      ? "bg-primary-900/30 text-primary-400"
                                      : "text-support-300 hover:bg-hover-strong hover:text-support-100"
                                  }`}
                                  style={{ fontFamily: f.value }}
                                >
                                  <span>{f.label}</span>
                                  <span className="text-[10px] text-support-600">{f.category}</span>
                                </button>
                              ))
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </section>

                  <section>
                    <h4 className="text-[10px] font-semibold text-support-500 uppercase tracking-wider mb-2">Export</h4>
                    <div className="flex flex-wrap gap-0.5">
                      <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Export HTML" onClick={exportHTML}><IconFileExport size={16} /></button>
                      <button className="size-8 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors" title="Export Markdown" onClick={exportMarkdown}><IconMarkdown size={16} /></button>
                    </div>
                  </section>

                  <div className="text-[11px] text-support-600 italic pt-2">
                    {readingTime} min read &middot; {wordCount.characters} characters
                  </div>
                </>
              )}

              {sidebarTab === "outline" && (
                <>
                  <h4 className="text-[10px] font-semibold text-support-500 uppercase tracking-wider mb-2">Document Outline</h4>
                  {headings.length === 0 ? (
                    <p className="text-[12px] text-support-600 italic">No headings yet</p>
                  ) : (
                    <nav className="space-y-px">
                      {headings.map((h, i) => (
                        <button
                          key={i}
                          onClick={() => scrollToPos(h.pos)}
                          className="block w-full text-left text-[13px] text-support-400 hover:text-support-100 py-1.5 px-2 rounded-md cursor-pointer hover:bg-hover-strong truncate transition-colors"
                          style={{ paddingLeft: `${(h.level - 1) * 12 + 8}px` }}
                        >
                          {h.text || "Untitled"}
                        </button>
                      ))}
                    </nav>
                  )}
                </>
              )}

              {sidebarTab === "find" && (
                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] font-semibold text-support-500 uppercase tracking-wider mb-1.5 block">Find</label>
                    <input
                      ref={findInputRef}
                      type="text"
                      value={findText}
                      onChange={(e) => { setFindText(e.target.value); findInDocument(e.target.value); }}
                      placeholder="Search text..."
                      className="w-full h-9 px-3 text-[13px] bg-hover-subtle rounded-md border border-border-main outline-none text-support-200 placeholder:text-support-600 focus:border-primary-600 transition-colors"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") findInDocument(findText, e.shiftKey ? "prev" : "next");
                      }}
                    />
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-[11px] text-support-500 tabular-nums">
                        {findResults.total > 0 ? `${findResults.current} of ${findResults.total}` : "No results"}
                      </span>
                      <div className="flex-1" />
                      <button className="h-7 px-3 text-[11px] text-support-300 rounded-md hover:bg-hover-strong cursor-pointer transition-colors" onClick={() => findInDocument(findText, "prev")}>Prev</button>
                      <button className="h-7 px-3 text-[11px] text-support-300 rounded-md hover:bg-hover-strong cursor-pointer transition-colors" onClick={() => findInDocument(findText, "next")}>Next</button>
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-semibold text-support-500 uppercase tracking-wider mb-1.5 block">Replace</label>
                    <input
                      type="text"
                      value={replaceText}
                      onChange={(e) => setReplaceText(e.target.value)}
                      placeholder="Replace with..."
                      className="w-full h-9 px-3 text-[13px] bg-hover-subtle rounded-md border border-border-main outline-none text-support-200 placeholder:text-support-600 focus:border-primary-600 transition-colors"
                      onKeyDown={(e) => { if (e.key === "Enter") replaceOne(); }}
                    />
                    <div className="flex gap-2 mt-2">
                      <button className="h-7 px-3 text-[11px] text-support-300 rounded-md hover:bg-hover-strong cursor-pointer transition-colors" onClick={replaceOne}>Replace</button>
                      <button className="h-7 px-3 text-[11px] text-support-300 rounded-md hover:bg-hover-strong cursor-pointer transition-colors" onClick={replaceAll}>Replace All</button>
                    </div>
                  </div>
                </div>
              )}

              {sidebarTab === "props" && note && (
                <PropertiesPanel noteId={note.id} />
              )}
            </div>

            <div className="shrink-0 border-t border-border-main px-4 py-2.5">
              <button className="text-[12px] text-primary-400 hover:text-primary-300 cursor-pointer transition-colors" onClick={handleSave}>
                Save document
              </button>
            </div>
          </aside>
        )}
      </div>

      <Dialog
        open={showImageDialog}
        onClose={() => {
          setShowImageDialog(false);
          setImageUrl("");
          setImagePreview("");
          setImageTab("url");
        }}
        title="Insert Image"
        widthClass="w-[28rem]"
      >
        <div className="px-6">
          <div className="flex gap-2 mb-4">
            <button
              type="button"
              onMouseDown={() => setImageTab("url")}
              className={`wc-btn wc-btn-sm ${imageTab === "url" ? "" : "opacity-50"}`}
            >
              URL
            </button>
            <button
              type="button"
              onMouseDown={() => setImageTab("upload")}
              className={`wc-btn wc-btn-sm ${imageTab === "upload" ? "" : "opacity-50"}`}
            >
              Upload
            </button>
          </div>

          {imageTab === "url" ? (
            <div className="space-y-3">
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://example.com/image.png"
                className="w-full h-8 px-2.5 text-[13px] bg-transparent border border-support-700/40 rounded outline-none focus:border-primary-600 transition-colors"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && imageUrl) insertImage(imageUrl);
                }}
                autoFocus
              />
              {imageUrl && (
                <div className="rounded border border-border-main overflow-hidden">
                  <img
                    src={imageUrl}
                    alt="Preview"
                    className="max-h-40 w-full object-contain"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = "none";
                    }}
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <label
                className="flex flex-col items-center justify-center h-32 rounded border-2 border-dashed border-border-main hover:border-primary-600 transition-colors cursor-pointer"
                onDragOver={(e) => {
                  e.preventDefault();
                  e.currentTarget.classList.add("border-primary-600");
                }}
                onDragLeave={(e) => {
                  e.currentTarget.classList.remove("border-primary-600");
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.currentTarget.classList.remove("border-primary-600");
                  const file = e.dataTransfer.files[0];
                  if (file?.type.startsWith("image/")) handleImageUpload(file);
                }}
              >
                <IconUpload size={24} className="text-support-500 mb-2" />
                <span className="text-xs text-support-500">
                  Drop image here or click to browse
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImageUpload(file);
                  }}
                />
              </label>
              {imagePreview && (
                <div className="rounded border border-border-main overflow-hidden">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="max-h-40 w-full object-contain"
                  />
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 mt-4">
            <button
              className="wc-btn wc-btn-sm"
              onClick={() => {
                setShowImageDialog(false);
                setImageUrl("");
                setImagePreview("");
                setImageTab("url");
              }}
            >
              Cancel
            </button>
            <button
              className="wc-btn wc-btn-sm"
              onClick={() =>
                insertImage(imageTab === "url" ? imageUrl : imagePreview)
              }
              disabled={!(imageTab === "url" ? imageUrl : imagePreview)}
            >
              Insert
            </button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

export default EditorPage;
