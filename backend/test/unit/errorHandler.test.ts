import { expect } from 'chai';
import { NextFunction, Request, Response } from 'express';
import sinon from 'sinon';
import { errorHandler } from '../../src/middleware/errorHandler';
import { AppError } from '../../src/utils/AppError';

const run = (err: unknown, nodeEnv = 'test') => {
  const original = process.env.NODE_ENV;
  process.env.NODE_ENV = nodeEnv;
  const res = {} as Response;
  const status = sinon.stub().returns(res);
  const json = sinon.stub().returns(res);
  Object.assign(res, { status, json });
  try {
    errorHandler(err, { method: 'GET', originalUrl: '/x' } as Request, res, sinon.spy() as unknown as NextFunction);
  } finally {
    process.env.NODE_ENV = original;
  }
  return { status: status.firstCall.args[0] as number, body: json.firstCall.args[0] };
};

describe('errorHandler middleware', () => {
  it('uses the status, message and details of an AppError', () => {
    const { status, body } = run(AppError.badRequest('Validation failed', [{ field: 'title', message: 'Required' }]));
    expect(status).to.equal(400);
    expect(body).to.deep.equal({
      success: false,
      message: 'Validation failed',
      details: [{ field: 'title', message: 'Required' }],
    });
  });

  it('hides the message of unexpected errors', () => {
    const { status, body } = run(new Error('DB password is hunter2'));
    expect(status).to.equal(500);
    expect(body.message).to.equal('Something went wrong. Please try again later.');
    expect(body).to.not.have.property('stack');
  });

  it('includes the stack for 500s in development only', () => {
    const { body } = run(new Error('boom'), 'development');
    expect(body.stack).to.contain('boom');
  });

  it('handles non-Error throwables', () => {
    const { status } = run('a string was thrown');
    expect(status).to.equal(500);
  });

  it('exposes AppError helpers with the right status codes', () => {
    expect(AppError.forbidden().statusCode).to.equal(403);
    expect(AppError.conflict('dup').statusCode).to.equal(409);
    expect(new AppError('x').statusCode).to.equal(500);
  });
});
