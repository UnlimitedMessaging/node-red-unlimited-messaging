'use strict';

/**
 * Sends one message through POST /message. The channel follows the
 * recipient: a phone number goes out on WhatsApp or SMS (whichever account
 * is linked, or the one given in accountId), an email address goes out by
 * email. Every field can come from the node settings or from the message.
 *
 * msg.payload is often what a stranger sent (the body of an http in, an MQTT
 * message): it only fills what the node leaves empty, so it can never
 * redirect a message or pick another account. msg.recipient and the like are
 * set by the flow itself, and win.
 */
const FIELDS = ['recipient', 'text', 'accountId', 'subject', 'html', 'fromName'];

function pick(node, msg, key) {
  const payload = msg.payload && typeof msg.payload === 'object' ? msg.payload : {};
  for (const candidate of [msg[key], node[key], payload[key]]) {
    const value = typeof candidate === 'string' ? candidate.trim() : candidate;
    if (value !== undefined && value !== null && value !== '') return value;
  }
  return undefined;
}

module.exports = function (RED) {
  function UnlimitedMessagingSendNode(config) {
    RED.nodes.createNode(this, config);
    const node = this;
    for (const key of FIELDS) node[key] = config[key];
    node.server = RED.nodes.getNode(config.server);

    node.on('input', async (msg, send, done) => {
      const token = node.server && node.server.credentials && node.server.credentials.apiToken;
      if (!token) {
        node.status({ fill: 'red', shape: 'ring', text: 'no API token' });
        done(new Error('Set an API token in the Unlimited Messaging configuration node'));
        return;
      }

      const body = {};
      for (const key of FIELDS) {
        const value = pick(node, msg, key);
        // The API refuses empty optional fields such as an empty subject.
        if (value !== undefined) body[key] = value;
      }
      // A plain string payload is the message text.
      if (!body.text && typeof msg.payload === 'string' && msg.payload.trim()) {
        body.text = msg.payload.trim();
      }
      if (!body.recipient || !body.text) {
        node.status({ fill: 'red', shape: 'ring', text: 'recipient and text required' });
        done(new Error('A recipient and a text are required (node settings, msg.recipient / msg.text or msg.payload)'));
        return;
      }

      node.status({ fill: 'blue', shape: 'dot', text: 'sending' });
      try {
        const res = await fetch(`${node.server.baseUrl}/message`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            'X-UM-Client': 'node-red',
          },
          body: JSON.stringify(body),
        });
        const text = await res.text();
        let data;
        try {
          data = text ? JSON.parse(text) : {};
        } catch {
          data = { raw: text };
        }
        if (!res.ok) {
          const reason = (data && (data.message || data.error)) || res.statusText;
          node.status({ fill: 'red', shape: 'ring', text: `error ${res.status}` });
          done(new Error(`Unlimited Messaging API ${res.status}: ${Array.isArray(reason) ? reason.join(', ') : reason}`));
          return;
        }
        node.status({ fill: 'green', shape: 'dot', text: 'sent' });
        msg.payload = data;
        send(msg);
        done();
      } catch (err) {
        node.status({ fill: 'red', shape: 'ring', text: 'request failed' });
        done(err);
      }
    });
  }

  RED.nodes.registerType('unlimited-messaging-send', UnlimitedMessagingSendNode);
};
