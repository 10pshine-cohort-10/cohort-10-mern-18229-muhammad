import { expect } from 'chai';
import request from 'supertest';
import { createApp } from '../../src/app';
import { sequelize } from '../../src/config/database';
import '../../src/models';
import { signupAndGetToken } from '../helpers';

describe('Notes API (integration, in-memory DB)', () => {
  const app = createApp();
  let token: string;
  const auth = (): [string, string] => ['Authorization', `Bearer ${token}`];

  beforeEach(async () => {
    await sequelize.sync({ force: true });
    token = await signupAndGetToken(app);
  });

  const createNote = async (body: Record<string, unknown>) =>
    request(app).post('/api/notes').set(...auth()).send(body);

  it('runs the full CRUD lifecycle', async () => {
    const created = await createNote({ title: 'First', content: '<p>Hello</p>' });
    expect(created.status).to.equal(201);
    const id = created.body.data.id as number;
    expect(created.body.data).to.include({ title: 'First', content: '<p>Hello</p>', pinned: false });

    const fetched = await request(app).get(`/api/notes/${id}`).set(...auth());
    expect(fetched.status).to.equal(200);
    expect(fetched.body.data.title).to.equal('First');

    const updated = await request(app)
      .put(`/api/notes/${id}`)
      .set(...auth())
      .send({ title: 'Renamed', pinned: true });
    expect(updated.status).to.equal(200);
    expect(updated.body.data).to.include({ title: 'Renamed', pinned: true, content: '<p>Hello</p>' });

    const deleted = await request(app).delete(`/api/notes/${id}`).set(...auth());
    expect(deleted.status).to.equal(204);

    const missing = await request(app).get(`/api/notes/${id}`).set(...auth());
    expect(missing.status).to.equal(404);
  });

  it('sanitizes dangerous HTML in note content', async () => {
    const res = await createNote({
      title: 'XSS',
      content: '<p onclick="alert(1)">Hi</p><script>alert(1)</script><a href="javascript:alert(1)">x</a>',
    });
    expect(res.status).to.equal(201);
    const content = res.body.data.content as string;
    expect(content).to.not.contain('<script');
    expect(content).to.not.contain('onclick');
    expect(content).to.not.contain('javascript:');
    expect(content).to.contain('<p>Hi</p>');
  });

  it('isolates notes between users', async () => {
    const created = await createNote({ title: 'Private' });
    const otherToken = await signupAndGetToken(app, 'Other User');

    const list = await request(app).get('/api/notes').set('Authorization', `Bearer ${otherToken}`);
    expect(list.body.data.notes).to.have.length(0);

    const read = await request(app)
      .get(`/api/notes/${created.body.data.id}`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(read.status).to.equal(404);

    const del = await request(app)
      .delete(`/api/notes/${created.body.data.id}`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(del.status).to.equal(404);
  });

  it('searches, filters, sorts and paginates', async () => {
    await createNote({ title: 'Shopping list', content: '<p>milk, eggs</p>' });
    await createNote({ title: 'Work', content: '<p>Finish the report</p>', pinned: true });
    await createNote({ title: 'Ideas', content: '<p>Buy more MILK</p>' });

    const search = await request(app).get('/api/notes?search=milk').set(...auth());
    const titles = (search.body.data.notes as { title: string }[]).map((n) => n.title);
    expect(titles).to.have.members(['Shopping list', 'Ideas']);

    const pinned = await request(app).get('/api/notes?pinned=true').set(...auth());
    expect(pinned.body.data.notes).to.have.length(1);
    expect(pinned.body.data.notes[0].title).to.equal('Work');

    const sorted = await request(app).get('/api/notes?sortBy=title&order=asc').set(...auth());
    // Pinned first, then alphabetical.
    expect((sorted.body.data.notes as { title: string }[]).map((n) => n.title)).to.deep.equal([
      'Work',
      'Ideas',
      'Shopping list',
    ]);

    const paged = await request(app).get('/api/notes?limit=2&page=2').set(...auth());
    expect(paged.body.data.notes).to.have.length(1);
    expect(paged.body.data.pagination).to.deep.equal({ page: 2, limit: 2, total: 3, totalPages: 2 });
  });

  it('rejects invalid input and query params with 400', async () => {
    const noTitle = await createNote({ title: '   ' });
    expect(noTitle.status).to.equal(400);

    const emptyUpdate = await request(app).put('/api/notes/1').set(...auth()).send({});
    expect(emptyUpdate.status).to.equal(400);

    const badQuery = await request(app).get('/api/notes?limit=1000').set(...auth());
    expect(badQuery.status).to.equal(400);
  });

  it('returns 404 for a non-numeric id', async () => {
    const res = await request(app).get('/api/notes/abc').set(...auth());
    expect(res.status).to.equal(404);
  });

  it('exports and re-imports notes', async () => {
    await createNote({ title: 'A', content: '<p>one</p>' });
    await createNote({ title: 'B', content: '<p>two</p>', pinned: true });

    const exported = await request(app).get('/api/notes/export').set(...auth());
    expect(exported.status).to.equal(200);
    expect(exported.headers['content-disposition']).to.match(/attachment; filename="notes-export-/);
    expect(exported.body.version).to.equal(1);
    expect(exported.body.notes).to.have.length(2);

    const otherToken = await signupAndGetToken(app, 'Importer');
    const imported = await request(app)
      .post('/api/notes/import')
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ notes: exported.body.notes });
    expect(imported.status).to.equal(201);
    expect(imported.body.data.imported).to.equal(2);

    const list = await request(app).get('/api/notes').set('Authorization', `Bearer ${otherToken}`);
    expect(list.body.data.pagination.total).to.equal(2);
  });

  it('requires authentication', async () => {
    const res = await request(app).get('/api/notes');
    expect(res.status).to.equal(401);
  });
});
