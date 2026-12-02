import bcrypt from 'bcryptjs';
import { expect } from 'chai';
import sinon from 'sinon';
import { User } from '../../src/models/User';
import { userRepository } from '../../src/repositories/userRepository';
import { authService } from '../../src/services/authService';
import { AppError } from '../../src/utils/AppError';
import { verifyToken } from '../../src/utils/jwt';

const buildUser = (overrides: Partial<User> = {}): User =>
  ({
    id: 1,
    name: 'Jane Doe',
    email: 'jane@example.com',
    passwordHash: bcrypt.hashSync('Secret123', 4),
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }) as User;

describe('authService', () => {
  afterEach(() => sinon.restore());

  describe('signup', () => {
    it('creates a user, hashes the password and returns a token', async () => {
      sinon.stub(userRepository, 'findByEmail').resolves(null);
      const create = sinon.stub(userRepository, 'create').resolves(buildUser());

      const result = await authService.signup({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'Secret123',
      });

      const createArgs = create.firstCall.args[0];
      expect(createArgs.passwordHash).to.not.equal('Secret123');
      expect(await bcrypt.compare('Secret123', createArgs.passwordHash)).to.equal(true);
      expect(result.user).to.not.have.property('passwordHash');
      expect(verifyToken(result.token)).to.deep.equal({ userId: 1, email: 'jane@example.com' });
    });

    it('rejects a duplicate email with 409', async () => {
      sinon.stub(userRepository, 'findByEmail').resolves(buildUser());

      try {
        await authService.signup({ name: 'Jane', email: 'jane@example.com', password: 'Secret123' });
        expect.fail('should have thrown');
      } catch (error) {
        expect(error).to.be.instanceOf(AppError);
        expect((error as AppError).statusCode).to.equal(409);
      }
    });
  });

  describe('login', () => {
    it('returns a token for valid credentials', async () => {
      sinon.stub(userRepository, 'findByEmail').resolves(buildUser());

      const result = await authService.login({ email: 'jane@example.com', password: 'Secret123' });

      expect(result.user.email).to.equal('jane@example.com');
      expect(result.token).to.be.a('string');
    });

    it('rejects a wrong password with 401', async () => {
      sinon.stub(userRepository, 'findByEmail').resolves(buildUser());

      try {
        await authService.login({ email: 'jane@example.com', password: 'WrongPass1' });
        expect.fail('should have thrown');
      } catch (error) {
        expect((error as AppError).statusCode).to.equal(401);
        expect((error as AppError).message).to.equal('Invalid email or password');
      }
    });

    it('rejects an unknown email with the same 401 message', async () => {
      sinon.stub(userRepository, 'findByEmail').resolves(null);

      try {
        await authService.login({ email: 'nobody@example.com', password: 'Secret123' });
        expect.fail('should have thrown');
      } catch (error) {
        expect((error as AppError).statusCode).to.equal(401);
        expect((error as AppError).message).to.equal('Invalid email or password');
      }
    });
  });

  describe('getProfile / updateProfile', () => {
    it('throws 404 when the user does not exist', async () => {
      sinon.stub(userRepository, 'findById').resolves(null);

      try {
        await authService.getProfile(99);
        expect.fail('should have thrown');
      } catch (error) {
        expect((error as AppError).statusCode).to.equal(404);
      }
    });

    it('updates the user name', async () => {
      const user = buildUser();
      sinon.stub(userRepository, 'findById').resolves(user);
      sinon.stub(userRepository, 'updateName').resolves(buildUser({ name: 'New Name' }));

      const result = await authService.updateProfile(1, { name: 'New Name' });

      expect(result.name).to.equal('New Name');
    });
  });
});
