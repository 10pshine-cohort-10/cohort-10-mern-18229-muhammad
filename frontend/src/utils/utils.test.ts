import { formatDate, htmlToText, truncate } from './format';
import { downloadNotesFile, parseNotesFile } from './notesFile';

describe('format utils', () => {
  it('htmlToText strips tags and collapses whitespace', () => {
    expect(htmlToText('<h1>Title</h1>\n<p>Some   <strong>bold</strong> text</p>')).toBe('Title Some bold text');
    expect(htmlToText('<h1>A</h1><p>B</p><ul><li>c</li><li>d</li></ul>')).toBe('A B c d');
    expect(htmlToText('')).toBe('');
  });

  it('truncate shortens long text with an ellipsis', () => {
    expect(truncate('short', 10)).toBe('short');
    expect(truncate('a long sentence here', 8)).toBe('a long…');
  });

  it('formatDate returns a readable string', () => {
    expect(formatDate('2026-01-15T10:00:00.000Z')).toMatch(/2026/);
  });
});

describe('parseNotesFile', () => {
  it('accepts the export format', () => {
    const file = JSON.stringify({ version: 1, notes: [{ title: ' A ', content: '<p>x</p>', pinned: true }] });
    expect(parseNotesFile(file)).toEqual([{ title: 'A', content: '<p>x</p>', pinned: true }]);
  });

  it('accepts a bare array and fills defaults', () => {
    expect(parseNotesFile('[{"title":"B"}]')).toEqual([{ title: 'B', content: '', pinned: false }]);
  });

  it('skips notes without a title', () => {
    expect(parseNotesFile('[{"title":"ok"},{"content":"no title"},{"title":"  "}]')).toHaveLength(1);
  });

  it.each([
    ['not json', 'The file is not valid JSON'],
    ['{"notes": []}', 'No notes found in the file'],
    ['{"foo": 1}', 'No notes found in the file'],
    ['[{"content":"x"}]', 'No valid notes found in the file (each note needs a title)'],
  ])('rejects %s', (input, message) => {
    expect(() => parseNotesFile(input)).toThrow(message);
  });
});

describe('downloadNotesFile', () => {
  it('creates and clicks a download link', () => {
    const createObjectURL = jest.fn().mockReturnValue('blob:url');
    const revokeObjectURL = jest.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    downloadNotesFile({ version: 1, exportedAt: '', notes: [] });

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(click).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:url');
    click.mockRestore();
  });
});
