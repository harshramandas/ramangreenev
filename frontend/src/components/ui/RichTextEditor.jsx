import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { useEffect } from "react";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Heading1,
  Heading2,
  Undo2,
  Redo2,
} from "lucide-react";

export default function RichTextEditor({ value, onChange }) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: "Write a model description...",
      }),
    ],
    content: value || "",
    editorProps: {
      attributes: {
        class:
          "prose prose-sm max-w-none min-h-[220px] focus:outline-none p-4",
      },
    },
    onUpdate({ editor }) {
      onChange(editor.getHTML());
    },
  });

  useEffect(() => {
    if (!editor) return;

    if (editor.getHTML() !== (value || "")) {
      editor.commands.setContent(value || "", false);
    }
  }, [value, editor]);

  if (!editor) return null;

  const Btn = ({ onClick, active, children }) => (
    <button
      type="button"
      onClick={onClick}
      className={`h-9 w-9 rounded-lg flex items-center justify-center transition
        ${
          active
            ? "bg-emerald-600 text-white"
            : "hover:bg-emerald-100 text-slate-700"
        }`}
    >
      {children}
    </button>
  );

  return (
    <div className="border border-emerald-900/10 rounded-xl overflow-hidden bg-white">

      {/* Toolbar */}

      <div className="flex flex-wrap gap-2 border-b bg-slate-50 p-2">

        <Btn
          active={editor.isActive("bold")}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold size={16} />
        </Btn>

        <Btn
          active={editor.isActive("italic")}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic size={16} />
        </Btn>

        <div className="w-px bg-slate-300 mx-1" />

        <Btn
          active={editor.isActive("heading", { level: 1 })}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 1 }).run()
          }
        >
          <Heading1 size={16} />
        </Btn>

        <Btn
          active={editor.isActive("heading", { level: 2 })}
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
        >
          <Heading2 size={16} />
        </Btn>

        <div className="w-px bg-slate-300 mx-1" />

        <Btn
          active={editor.isActive("bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List size={16} />
        </Btn>

        <Btn
          active={editor.isActive("orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered size={16} />
        </Btn>

        <div className="w-px bg-slate-300 mx-1" />

        <Btn
          onClick={() => editor.chain().focus().undo().run()}
        >
          <Undo2 size={16} />
        </Btn>

        <Btn
          onClick={() => editor.chain().focus().redo().run()}
        >
          <Redo2 size={16} />
        </Btn>
      </div>

      {/* Editor */}

      <EditorContent editor={editor} />

    </div>
  );
}