import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RichTextEditor } from './RichTextEditor';

// ProseMirror measures the DOM; jsdom has no layout, so stub the APIs it uses.
beforeAll(() => {
  const rect = { x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0, toJSON: () => ({}) };
  Range.prototype.getBoundingClientRect = () => rect as DOMRect;
  Range.prototype.getClientRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] }) as unknown as DOMRectList;
  document.elementFromPoint = () => null;
});

describe('RichTextEditor', () => {
  it('renders the initial content and a formatting toolbar', async () => {
    render(<RichTextEditor value="<p>Hello <strong>world</strong></p>" onChange={jest.fn()} />);

    expect(await screen.findByText('world')).toBeInTheDocument();
    expect(screen.getByRole('toolbar', { name: 'Formatting' })).toBeInTheDocument();
    for (const label of ['Bold', 'Italic', 'Underline', 'Heading 1', 'Bullet list', 'Numbered list', 'Undo']) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
    }
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
  });

  it('applies formatting from the toolbar and reports HTML changes', async () => {
    const onChange = jest.fn();
    render(<RichTextEditor value="<p>Hello</p>" onChange={onChange} />);
    await screen.findByText('Hello');

    const toolbarActions = [
      ['Heading 1', '<h1>'],
      ['Heading 2', '<h2>'],
      ['Bullet list', '<ul>'],
      ['Numbered list', '<ol>'],
      ['Quote', '<blockquote>'],
      ['Code block', '<pre>'],
    ] as const;

    for (const [label, tag] of toolbarActions) {
      await userEvent.click(screen.getByRole('button', { name: label }));
      await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(expect.stringContaining(tag)));
      // Toggle back off so each check starts from a paragraph.
      await userEvent.click(screen.getByRole('button', { name: label }));
    }

    for (const label of ['Bold', 'Italic', 'Underline', 'Strikethrough']) {
      await userEvent.click(screen.getByRole('button', { name: label }));
      expect(screen.getByRole('button', { name: label })).toHaveAttribute('aria-pressed', 'true');
    }

    await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
    await userEvent.click(screen.getByRole('button', { name: 'Redo' }));
  });
});
