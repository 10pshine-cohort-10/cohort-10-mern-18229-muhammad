import { expect } from 'chai';
import http from 'http';
import { AddressInfo } from 'net';
import { io as connect, Socket } from 'socket.io-client';
import { closeSocket, emitToUser, initSocket } from '../../src/socket';
import { signToken } from '../../src/utils/jwt';

describe('Socket.IO real-time updates', () => {
  let server: http.Server;
  let url: string;
  const clients: Socket[] = [];

  before((done) => {
    server = http.createServer();
    initSocket(server);
    server.listen(0, () => {
      url = `http://localhost:${(server.address() as AddressInfo).port}`;
      done();
    });
  });

  after(async () => {
    clients.forEach((c) => c.disconnect());
    await closeSocket();
  });

  const open = (token?: string): Socket => {
    const client = connect(url, { auth: token ? { token } : {}, transports: ['websocket'] });
    clients.push(client);
    return client;
  };

  it('rejects connections without a token', (done) => {
    const client = open();
    client.on('connect_error', (err: Error) => {
      expect(err.message).to.equal('Authentication token missing');
      done();
    });
  });

  it("delivers events only to the owning user's sockets", (done) => {
    const alice = open(signToken({ userId: 1, email: 'alice@example.com' }));
    const bob = open(signToken({ userId: 2, email: 'bob@example.com' }));
    let bobGotEvent = false;
    bob.on('note:deleted', () => {
      bobGotEvent = true;
    });

    alice.on('note:deleted', (payload: { id: number }) => {
      expect(payload).to.deep.equal({ id: 42 });
      // Give Bob's socket a moment to (wrongly) receive the event.
      setTimeout(() => {
        expect(bobGotEvent).to.equal(false);
        done();
      }, 50);
    });

    let connected = 0;
    const onConnect = (): void => {
      connected += 1;
      if (connected === 2) {
        emitToUser(1, 'note:deleted', { id: 42 });
      }
    };
    alice.on('connect', onConnect);
    bob.on('connect', onConnect);
  });
});
