import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import type { Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import type { ReactElement } from 'react';

interface RichTextEditorProps {
  /** Initial HTML content. Changes after mount are not pushed into the editor. */
  value: string;
  onChange: (html: string) => void;
  disabled?: boolean;
}

interface ToolbarButtonProps {
  label: string;
  icon: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

function ToolbarButton({ label, icon, active = false, disabled = false, onClick }: ToolbarButtonProps): ReactElement {
  return (
    <button
      type="button"
      className={`tool-btn${active ? ' is-active' : ''}`}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active}
      title={label}
    >
      {icon}
    </button>
  );
}

interface ToolbarProps {
  editor: Editor;
}

function Toolbar({ editor }: ToolbarProps): ReactElement {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive('bold'),
      italic: e.isActive('italic'),
      underline: e.isActive('underline'),
      strike: e.isActive('strike'),
      h1: e.isActive('heading', { level: 1 }),
      h2: e.isActive('heading', { level: 2 }),
      bullet: e.isActive('bulletList'),
      ordered: e.isActive('orderedList'),
      quote: e.isActive('blockquote'),
      code: e.isActive('codeBlock'),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });
  const chain = () => editor.chain().focus();

  return (
    <div className="editor-toolbar" role="toolbar" aria-label="Formatting">
      <ToolbarButton label="Bold" icon="B" active={state.bold} onClick={() => chain().toggleBold().run()} />
      <ToolbarButton label="Italic" icon="I" active={state.italic} onClick={() => chain().toggleItalic().run()} />
      <ToolbarButton label="Underline" icon="U" active={state.underline} onClick={() => chain().toggleUnderline().run()} />
      <ToolbarButton label="Strikethrough" icon="S" active={state.strike} onClick={() => chain().toggleStrike().run()} />
      <span className="tool-sep" aria-hidden="true" />
      <ToolbarButton label="Heading 1" icon="H1" active={state.h1} onClick={() => chain().toggleHeading({ level: 1 }).run()} />
      <ToolbarButton label="Heading 2" icon="H2" active={state.h2} onClick={() => chain().toggleHeading({ level: 2 }).run()} />
      <span className="tool-sep" aria-hidden="true" />
      <ToolbarButton label="Bullet list" icon="•" active={state.bullet} onClick={() => chain().toggleBulletList().run()} />
      <ToolbarButton label="Numbered list" icon="1." active={state.ordered} onClick={() => chain().toggleOrderedList().run()} />
      <ToolbarButton label="Quote" icon="❝" active={state.quote} onClick={() => chain().toggleBlockquote().run()} />
      <ToolbarButton label="Code block" icon="</>" active={state.code} onClick={() => chain().toggleCodeBlock().run()} />
      <span className="tool-sep" aria-hidden="true" />
      <ToolbarButton label="Undo" icon="↶" disabled={!state.canUndo} onClick={() => chain().undo().run()} />
      <ToolbarButton label="Redo" icon="↷" disabled={!state.canRedo} onClick={() => chain().redo().run()} />
    </div>
  );
}

export function RichTextEditor({ value, onChange, disabled = false }: RichTextEditorProps): ReactElement {
  const editor = useEditor({
    extensions: [StarterKit.configure({ link: { openOnClick: false } })],
    content: value,
    editable: !disabled,
    editorProps: { attributes: { class: 'editor-content', 'aria-label': 'Note content' } },
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? '' : e.getHTML()),
  });

  return (
    <div className="editor">
      {editor && <Toolbar editor={editor} />}
      <EditorContent editor={editor} />
    </div>
  );
}
