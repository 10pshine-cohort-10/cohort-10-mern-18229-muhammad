import { expect } from 'chai';
import { NextFunction, Request, Response } from 'express';
import sinon from 'sinon';
import { authController } from '../../src/controllers/authController';
import { authService } from '../../src/services/authService';
import { AppError } from '../../src/utils/AppError';

const user = { id: 1, name: 'Jane', email: 'jane@example.com', createdAt: new Date(), updatedAt: new Date() };

const mockResponse = (): { res: Response; status: sinon.SinonStub; json: sinon.SinonStub } => {
  const res = {} as Response;
  const status = sinon.stub().returns(res);
  const json = sinon.stub().returns(res);
  Object.assign(res, { status, json });
  return { res, status, json };
};

const authed = (body: unknown = {}): Request =>
  ({ user: { userId: 1, email: user.email }, body }) as unknown as Request;

describe('authController', () => {
  afterEach(() => sinon.restore());

  it('signup responds 201 with token and user', async () => {
    sinon.stub(authService, 'signup').resolves({ token: 'tok', user });
    const { res, status, json } = mockResponse();

    await authController.signup({ body: {} } as Request, res, sinon.spy() as unknown as NextFunction);

    expect(status.calledWith(201)).to.equal(true);
    expect(json.firstCall.args[0].data.token).to.equal('tok');
  });

  it('login forwards a 401 to next', async () => {
    sinon.stub(authService, 'login').rejects(AppError.unauthorized('Invalid email or password'));
    const { res } = mockResponse();
    const next = sinon.spy();

    await authController.login({ body: {} } as Request, res, next as unknown as NextFunction);

    expect((next.firstCall.args[0] as AppError).statusCode).to.equal(401);
  });

  it('logout responds 200 for an authenticated user', () => {
    const { res, status } = mockResponse();
    authController.logout(authed(), res, sinon.spy() as unknown as NextFunction);
    expect(status.calledWith(200)).to.equal(true);
  });

  it('logout forwards 401 when there is no user', () => {
    const { res } = mockResponse();
    const next = sinon.spy();
    authController.logout({} as Request, res, next as unknown as NextFunction);
    expect((next.firstCall.args[0] as AppError).statusCode).to.equal(401);
  });

  it('me and updateMe return the user', async () => {
    sinon.stub(authService, 'getProfile').resolves(user);
    const update = sinon.stub(authService, 'updateProfile').resolves({ ...user, name: 'New' });
    const { res, json } = mockResponse();

    await authController.me(authed(), res, sinon.spy() as unknown as NextFunction);
    await authController.updateMe(authed({ name: 'New' }), res, sinon.spy() as unknown as NextFunction);

    expect(json.firstCall.args[0].data.email).to.equal(user.email);
    expect(update.firstCall.args).to.deep.equal([1, { name: 'New' }]);
    expect(json.secondCall.args[0].data.name).to.equal('New');
  });

  it('me forwards service errors', async () => {
    sinon.stub(authService, 'getProfile').rejects(AppError.notFound('User not found'));
    const { res } = mockResponse();
    const next = sinon.spy();

    await authController.me(authed(), res, next as unknown as NextFunction);

    expect((next.firstCall.args[0] as AppError).statusCode).to.equal(404);
  });
});
