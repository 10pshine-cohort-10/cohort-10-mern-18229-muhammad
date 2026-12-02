import { expect } from 'chai';
import { sequelize } from '../../src/config/database';
import '../../src/models';
import { noteRepository } from '../../src/repositories/noteRepository';
import { userRepository } from '../../src/repositories/userRepository';

describe('Data access layer (repositories, in-memory DB)', () => {
  let userId: number;
  let otherUserId: number;

  beforeEach(async () => {
    await sequelize.sync({ force: true });
    userId = (await userRepository.create({ name: 'A', email: 'A@Example.com', passwordHash: 'h' })).id;
    otherUserId = (await userRepository.create({ name: 'B', email: 'b@example.com', passwordHash: 'h' })).id;
  });

  describe('userRepository', () => {
    it('stores emails lower-cased and finds them case-insensitively', async () => {
      const found = await userRepository.findByEmail('a@EXAMPLE.com');
      expect(found?.email).to.equal('a@example.com');
    });

    it('finds by id and updates the name', async () => {
      const user = await userRepository.findById(userId);
      expect(user).to.not.equal(null);
      const updated = await userRepository.updateName(user!, 'Alice');
      expect(updated.name).to.equal('Alice');
      expect((await userRepository.findById(userId))?.name).to.equal('Alice');
    });

    it('enforces unique emails', async () => {
      try {
        await userRepository.create({ name: 'Dup', email: 'a@example.com', passwordHash: 'h' });
        expect.fail('should have thrown');
      } catch (error) {
        expect((error as Error).name).to.equal('SequelizeUniqueConstraintError');
      }
    });
  });

  describe('noteRepository', () => {
    const base = { sortBy: 'updatedAt' as const, order: 'desc' as const, limit: 50, offset: 0 };

    beforeEach(async () => {
      await noteRepository.bulkCreate(userId, [
        { title: 'Alpha', content: '<p>first</p>', pinned: false },
        { title: 'Beta', content: '<p>100% done_now</p>', pinned: true },
        { title: 'Gamma', content: '<p>third</p>', pinned: false },
      ]);
      await noteRepository.create(otherUserId, { title: 'Other', content: '', pinned: false });
    });

    it('only returns the given user’s notes, pinned first', async () => {
      const { rows, count } = await noteRepository.findAll({ ...base, userId });
      expect(count).to.equal(3);
      expect(rows[0].title).to.equal('Beta');
    });

    it('filters by pinned and searches title/content', async () => {
      const pinned = await noteRepository.findAll({ ...base, userId, pinned: false });
      expect(pinned.rows.map((n) => n.title)).to.have.members(['Alpha', 'Gamma']);

      const search = await noteRepository.findAll({ ...base, userId, search: 'THIRD' });
      expect(search.rows.map((n) => n.title)).to.deep.equal(['Gamma']);
    });

    it('sorts by title and paginates', async () => {
      const page = await noteRepository.findAll({ ...base, userId, sortBy: 'title', order: 'asc', limit: 1, offset: 1 });
      expect(page.count).to.equal(3);
      expect(page.rows.map((n) => n.title)).to.deep.equal(['Alpha']);
    });

    it('scopes findByIdForUser to the owner', async () => {
      const other = await noteRepository.findAll({ ...base, userId: otherUserId });
      const otherNoteId = other.rows[0].id;
      expect(await noteRepository.findByIdForUser(otherNoteId, userId)).to.equal(null);
      expect(await noteRepository.findByIdForUser(otherNoteId, otherUserId)).to.not.equal(null);
    });

    it('updates, exports and deletes', async () => {
      const [first] = await noteRepository.findAllForExport(userId);
      expect(first.title).to.equal('Alpha');

      const updated = await noteRepository.update(first, { title: 'Alpha 2' });
      expect(updated.title).to.equal('Alpha 2');

      await noteRepository.delete(updated);
      expect(await noteRepository.findByIdForUser(first.id, userId)).to.equal(null);
    });
  });
});
