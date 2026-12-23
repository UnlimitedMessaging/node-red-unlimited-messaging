'use strict';

const test = require('node:test');
const assert = require('node:assert');

/** A minimal stand-in for the Node-RED runtime, enough to run the send node. */
function fakeRed(configNode) {
  const types = {};
  const RED = {
    nodes: {
      createNode(node) {
        node.handlers = {};
        node.on = (event, fn) => (node.handlers[event] = fn);
        node.status = (s) => (node.lastStatus = s);
      },
      registerType(name, ctor) {
        types[name] = ctor;
      },
      getNode() {
        return configNode;
      },
    },
  };
  require('../nodes/unlimited-messaging-send.js')(RED);
  return types['unlimited-messaging-send'];
}

function run(Ctor, config, msg) {
  const node = {};
  Ctor.call(node, config);
  return new Promise((resolve) => {
    node.handlers.input(msg, (out) => resolve({ out, node }), (err) => err && resolve({ err, node }));
  });
}

test('posts the recipient and the payload text with the token', async () => {
  const calls = [];
  global.fetch = async (url, init) => {
    calls.push({ url, init });
    return { ok: true, status: 201, text: async () => JSON.stringify({ id: 'msg_1', status: 'PENDING' }) };
  };
  const Send = fakeRed({ baseUrl: 'https://api.example.test', credentials: { apiToken: 'ak_test' } });
  const { out } = await run(Send, { server: 'cfg', recipient: '+33612345678' }, { payload: 'Hello' });

  assert.strictEqual(calls[0].url, 'https://api.example.test/message');
  assert.strictEqual(calls[0].init.headers.Authorization, 'Bearer ak_test');
  assert.strictEqual(calls[0].init.headers['X-UM-Client'], 'node-red');
  assert.deepStrictEqual(JSON.parse(calls[0].init.body), { recipient: '+33612345678', text: 'Hello' });
  assert.deepStrictEqual(out.payload, { id: 'msg_1', status: 'PENDING' });
});

test('the payload fills empty fields and never replaces a node setting', async () => {
  let body;
  global.fetch = async (_url, init) => {
    body = JSON.parse(init.body);
    return { ok: true, status: 201, text: async () => '{}' };
  };
  const Send = fakeRed({ baseUrl: 'https://api.example.test', credentials: { apiToken: 'ak_test' } });
  await run(Send, { server: 'cfg', recipient: '+33600000000', text: 'node text', subject: '' }, {
    payload: { recipient: 'a@example.com', subject: 'Hi' },
  });
  assert.deepStrictEqual(body, { recipient: '+33600000000', text: 'node text', subject: 'Hi' });

  await run(Send, { server: 'cfg', recipient: '+33600000000', accountId: 'acc_1' }, {
    recipient: 'b@example.com',
    payload: { recipient: 'a@example.com', accountId: 'acc_2', text: 'from the payload' },
  });
  assert.deepStrictEqual(body, { recipient: 'b@example.com', text: 'from the payload', accountId: 'acc_1' });
});

test('fails without a token or without a recipient', async () => {
  const NoToken = fakeRed({ baseUrl: 'https://api.example.test', credentials: {} });
  const a = await run(NoToken, { server: 'cfg', recipient: '+33600000000' }, { payload: 'x' });
  assert.match(a.err.message, /API token/);

  const Send = fakeRed({ baseUrl: 'https://api.example.test', credentials: { apiToken: 'ak' } });
  const b = await run(Send, { server: 'cfg' }, { payload: 'x' });
  assert.match(b.err.message, /recipient and a text/);
});

test('reports the API error message', async () => {
  global.fetch = async () => ({ ok: false, status: 400, statusText: 'Bad Request', text: async () => JSON.stringify({ message: ['recipient must be valid'] }) });
  const Send = fakeRed({ baseUrl: 'https://api.example.test', credentials: { apiToken: 'ak' } });
  const { err } = await run(Send, { server: 'cfg', recipient: 'nope' }, { payload: 'x' });
  assert.match(err.message, /400: recipient must be valid/);
});
