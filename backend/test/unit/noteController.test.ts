import { expect } from 'chai';
import { NextFunction, Request, Response } from 'express';
import sinon from 'sinon';
import { noteController } from '../../src/controllers/noteController';
import { noteService } from '../../src/services/noteService';
import { AppError } from '../../src/utils/AppError';

interface MockResponse {
  res: Response;
  status: sinon.SinonStub;
  json: sinon.SinonStub;
  send: sinon.SinonStub;
  setHeader: sinon.SinonStub;
}

const mockResponse = (): MockResponse => {
  const res = {} as Response;
  const status = sinon.stub().returns(res);
  const json = sinon.stub().returns(res);
  const send = sinon.stub().returns(res);
  const setHeader = sinon.stub().returns(res);
  Object.assign(res, { status, json, send, setHeader });
  return { res, status, json, send, setHeader };
};

const mockRequest = (overrides: Partial<Request> = {}): Request =>
  ({
    user: { userId: 1, email: 'a@b.com' },
    params: {},
    query: {},
    body: {},
    ...overrides,
  }) as unknown as Request;

const note = {
  id: 3,
  title: 'T',
  content: '',
  pinned: false,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('noteController', () => {
  afterEach(() => sinon.restore());

  it('list parses the query and responds 200', async () => {
    const list = sinon
      .stub(noteService, 'list')
      .resolves({ notes: [], pagination: { page: 2, limit: 5, total: 0, totalPages: 1 } });
    const { res, status } = mockResponse();
    const next = sinon.spy();

    await noteController.list(
      mockRequest({ query: { page: '2', limit: '5', pinned: 'true' } as Request['query'] }),
      res,
      next as unknown as NextFunction,
    );

    expect(list.firstCall.args[1]).to.include({ page: 2, limit: 5, pinned: true, sortBy: 'updatedAt' });
    expect(status.calledWith(200)).to.equal(true);
    expect(next.called).to.equal(false);
  });

  it('list forwards validation errors to next', async () => {
    const { res } = mockResponse();
    const next = sinon.spy();

    await noteController.list(
      mockRequest({ query: { sortBy: 'nope' } as Request['query'] }),
      res,
      next as unknown as NextFunction,
    );

    expect((next.firstCall.args[0] as AppError).statusCode).to.equal(400);
  });

  it('create responds 201 with the new note', async () => {
    sinon.stub(noteService, 'create').resolves(note);
    const { res, status, json } = mockResponse();

    await noteController.create(mockRequest({ body: { title: 'T' } }), res, sinon.spy() as unknown as NextFunction);

    expect(status.calledWith(201)).to.equal(true);
    expect(json.firstCall.args[0]).to.deep.equal({ success: true, data: note });
  });

  it('getById / update reject a non-numeric id with 404', async () => {
    const { res } = mockResponse();
    for (const handler of [noteController.getById, noteController.update]) {
      const next = sinon.spy();
      await handler(mockRequest({ params: { id: 'abc' } }), res, next as unknown as NextFunction);
      expect((next.firstCall.args[0] as AppError).statusCode).to.equal(404);
    }
  });

  it('update passes id and body to the service', async () => {
    const update = sinon.stub(noteService, 'update').resolves(note);
    const { res, status } = mockResponse();

    await noteController.update(
      mockRequest({ params: { id: '3' }, body: { pinned: true } }),
      res,
      sinon.spy() as unknown as NextFunction,
    );

    expect(update.firstCall.args).to.deep.equal([1, 3, { pinned: true }]);
    expect(status.calledWith(200)).to.equal(true);
  });

  it('remove responds 204', async () => {
    sinon.stub(noteService, 'remove').resolves();
    const { res, status, send } = mockResponse();

    await noteController.remove(mockRequest({ params: { id: '3' } }), res, sinon.spy() as unknown as NextFunction);

    expect(status.calledWith(204)).to.equal(true);
    expect(send.calledOnce).to.equal(true);
  });

  it('forwards service errors to next', async () => {
    const failure = AppError.notFound('Note not found');
    sinon.stub(noteService, 'remove').rejects(failure);
    const { res } = mockResponse();
    const next = sinon.spy();

    await noteController.remove(mockRequest({ params: { id: '3' } }), res, next as unknown as NextFunction);

    expect(next.calledOnceWithExactly(failure)).to.equal(true);
  });

  it('exportAll sets a download filename', async () => {
    sinon.stub(noteService, 'exportAll').resolves({ version: 1, exportedAt: '', notes: [] });
    const { res, setHeader } = mockResponse();

    await noteController.exportAll(mockRequest(), res, sinon.spy() as unknown as NextFunction);

    expect(setHeader.firstCall.args[0]).to.equal('Content-Disposition');
    expect(setHeader.firstCall.args[1]).to.match(/^attachment; filename="notes-export-\d{4}-\d{2}-\d{2}\.json"$/);
  });

  it('rejects requests without an authenticated user', async () => {
    const { res } = mockResponse();
    const next = sinon.spy();

    await noteController.importMany(
      mockRequest({ user: undefined, body: { notes: [] } }),
      res,
      next as unknown as NextFunction,
    );

    expect((next.firstCall.args[0] as AppError).statusCode).to.equal(401);
  });
});
