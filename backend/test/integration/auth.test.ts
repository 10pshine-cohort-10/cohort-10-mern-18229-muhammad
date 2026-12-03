import { expect } from 'chai';
import request from 'supertest';
import { createApp } from '../../src/app';
import { sequelize } from '../../src/config/database';
import '../../src/models/User';

describe('Auth API (integration, in-memory DB)', () => {
  const app = createApp();
  const credentials = { name: 'Jane Doe', email: 'Jane@Example.com', password: 'Secret123' };

  beforeEach(async () => {
    await sequelize.sync({ force: true });
  });

  it('signs up, logs in, reads and updates the profile', async () => {
    const signup = await request(app).post('/api/auth/signup').send(credentials);
    expect(signup.status).to.equal(201);
    expect(signup.body.data.user).to.include({ name: 'Jane Doe', email: 'jane@example.com' });
    expect(signup.body.data.user).to.not.have.property('passwordHash');

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'jane@example.com', password: 'Secret123' });
    expect(login.status).to.equal(200);
    const { token } = login.body.data as { token: string };

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(me.status).to.equal(200);
    expect(me.body.data.email).to.equal('jane@example.com');

    const update = await request(app)
      .put('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Jane Smith' });
    expect(update.status).to.equal(200);
    expect(update.body.data.name).to.equal('Jane Smith');

    const logout = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`);
    expect(logout.status).to.equal(200);
  });

  it('rejects a duplicate signup with 409', async () => {
    await request(app).post('/api/auth/signup').send(credentials);
    const res = await request(app).post('/api/auth/signup').send(credentials);
    expect(res.status).to.equal(409);
  });

  it('returns field-level validation errors', async () => {
    const res = await request(app)
      .post('/api/auth/signup')
      .send({ name: 'J', email: 'not-an-email', password: 'short' });
    expect(res.status).to.equal(400);
    expect(res.body.message).to.equal('Validation failed');
    const fields = (res.body.details as { field: string }[]).map((d) => d.field);
    expect(fields).to.include.members(['name', 'email', 'password']);
  });

  it('rejects wrong credentials with 401', async () => {
    await request(app).post('/api/auth/signup').send(credentials);
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'jane@example.com', password: 'Wrong1234' });
    expect(res.status).to.equal(401);
  });

  it('protects /me without a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).to.equal(401);
  });
});
