import { expect } from 'chai';
import sinon from 'sinon';
import { Note } from '../../src/models/Note';
import { noteRepository } from '../../src/repositories/noteRepository';
import { noteService } from '../../src/services/noteService';
import { AppError } from '../../src/utils/AppError';

const buildNote = (overrides: Partial<Note> = {}): Note =>
  ({
    id: 1,
    title: 'Title',
    content: '<p>Body</p>',
    pinned: false,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-02'),
    ...overrides,
  }) as Note;

describe('noteService', () => {
  afterEach(() => sinon.restore());

  it('list maps page/limit to offset and builds pagination', async () => {
    const findAll = sinon
      .stub(noteRepository, 'findAll')
      .resolves({ rows: [buildNote()], count: 45 });

    const result = await noteService.list(5, {
      search: '',
      sortBy: 'title',
      order: 'asc',
      page: 3,
      limit: 20,
    });

    expect(findAll.firstCall.args[0]).to.include({ userId: 5, offset: 40, limit: 20, search: undefined });
    expect(result.pagination).to.deep.equal({ page: 3, limit: 20, total: 45, totalPages: 3 });
    expect(result.notes[0]).to.not.have.property('userId');
  });

  it('create sanitizes content before saving', async () => {
    const create = sinon.stub(noteRepository, 'create').resolves(buildNote());

    await noteService.create(1, { title: 'T', content: '<img src=x onerror=alert(1)><p>ok</p>', pinned: false });

    expect(create.firstCall.args[1].content).to.equal('<p>ok</p>');
  });

  it('update leaves content alone when it is not provided', async () => {
    sinon.stub(noteRepository, 'findByIdForUser').resolves(buildNote());
    const update = sinon.stub(noteRepository, 'update').resolves(buildNote({ title: 'New' }));

    await noteService.update(1, 1, { title: 'New' });

    expect(update.firstCall.args[1]).to.deep.equal({ title: 'New' });
  });

  it('update/remove throw 404 for notes the user does not own', async () => {
    sinon.stub(noteRepository, 'findByIdForUser').resolves(null);

    for (const action of [
      () => noteService.update(1, 99, { title: 'x' }),
      () => noteService.remove(1, 99),
      () => noteService.getById(1, 99),
    ]) {
      try {
        await action();
        expect.fail('should have thrown');
      } catch (error) {
        expect(error).to.be.instanceOf(AppError);
        expect((error as AppError).statusCode).to.equal(404);
      }
    }
  });

  it('exportAll returns a versioned payload without ids', async () => {
    sinon.stub(noteRepository, 'findAllForExport').resolves([buildNote(), buildNote({ id: 2 })]);

    const result = await noteService.exportAll(1);

    expect(result.version).to.equal(1);
    expect(result.notes).to.have.length(2);
    expect(result.notes[0]).to.not.have.property('id');
  });
});
