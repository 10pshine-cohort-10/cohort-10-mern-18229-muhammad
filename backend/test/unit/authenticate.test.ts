import { expect } from 'chai';
import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import sinon from 'sinon';
import { authenticate } from '../../src/middleware/authenticate';
import { AppError } from '../../src/utils/AppError';
import { signToken } from '../../src/utils/jwt';

const run = (authorization?: string): { req: Request; next: sinon.SinonSpy } => {
  const req = { headers: authorization ? { authorization } : {} } as Request;
  const next = sinon.spy();
  authenticate(req, {} as Response, next as unknown as NextFunction);
  return { req, next };
};

describe('authenticate middleware', () => {
  it('attaches the user for a valid token', () => {
    const token = signToken({ userId: 7, email: 'a@b.com' });
    const { req, next } = run(`Bearer ${token}`);

    expect(next.calledOnceWithExactly()).to.equal(true);
    expect(req.user).to.deep.equal({ userId: 7, email: 'a@b.com' });
  });

  it('rejects a missing header', () => {
    const { next } = run();
    const err = next.firstCall.args[0] as AppError;
    expect(err.statusCode).to.equal(401);
    expect(err.message).to.equal('Authentication token missing');
  });

  it('rejects a tampered token', () => {
    const { next } = run('Bearer not-a-real-token');
    expect((next.firstCall.args[0] as AppError).statusCode).to.equal(401);
  });

  it('rejects an expired token with a clear message', () => {
    const expired = jwt.sign({ userId: 1, email: 'a@b.com' }, 'test-secret', { expiresIn: -10 });
    const { next } = run(`Bearer ${expired}`);
    expect((next.firstCall.args[0] as AppError).message).to.equal(
      'Session expired, please log in again',
    );
  });
});
