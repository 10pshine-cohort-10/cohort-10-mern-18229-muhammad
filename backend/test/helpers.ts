import { Application } from 'express';
import request from 'supertest';

let counter = 0;

/** Registers a fresh user and returns their JWT. */
export const signupAndGetToken = async (app: Application, name = 'Test User'): Promise<string> => {
  counter += 1;
  const res = await request(app)
    .post('/api/auth/signup')
    .send({ name, email: `user${counter}-${Date.now()}@example.com`, password: 'Secret123' });
  if (res.status !== 201) {
    throw new Error(`Signup failed in test helper: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return (res.body.data as { token: string }).token;
};
