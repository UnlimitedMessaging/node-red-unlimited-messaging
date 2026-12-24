<!-- um-header:start (shared across UnlimitedMessaging repos, keep in sync) -->
<p align="center">
  <a href="https://unlimitedmessaging.app?utm_source=github&utm_medium=readme&utm_campaign=node-red-unlimited-messaging"><img src="https://unlimitedmessaging.app/assets/favicon/android-chrome-512x512.png" width="72" height="72" alt="Unlimited Messaging logo"></a>
</p>

<h1 align="center">Unlimited Messaging · Android SMS gateway</h1>

<p align="center">
  <b>WhatsApp, email and SMS from your own number, mailbox and Android phone, in one API request.</b><br>
  Free plan, unlimited messages. REST API, SDKs, n8n and an MCP server for Claude, ChatGPT and Cursor.
</p>

<p align="center">
  <a href="https://unlimitedmessaging.app?utm_source=github&utm_medium=readme&utm_campaign=node-red-unlimited-messaging"><img alt="Website" src="https://img.shields.io/badge/Website-0D1F16?style=flat-square"></a>
  <a href="https://app.unlimitedmessaging.app?utm_source=github&utm_medium=readme&utm_campaign=node-red-unlimited-messaging"><img alt="App" src="https://img.shields.io/badge/App-075E54?style=flat-square"></a>
  <a href="https://docs.unlimitedmessaging.app"><img alt="Docs" src="https://img.shields.io/badge/Docs-128C7E?style=flat-square"></a>
  <a href="https://unlimitedmessaging.app/mcp?utm_source=github&utm_medium=readme&utm_campaign=node-red-unlimited-messaging"><img alt="MCP" src="https://img.shields.io/badge/MCP-128C7E?style=flat-square"></a>
  <a href="https://unlimitedmessaging.app/pricing?utm_source=github&utm_medium=readme&utm_campaign=node-red-unlimited-messaging"><img alt="Pricing" src="https://img.shields.io/badge/Pricing-128C7E?style=flat-square"></a>
  <a href="https://www.npmjs.com/package/@unlimited-messaging/sdk"><img alt="npm" src="https://img.shields.io/badge/npm-cb0000?style=flat-square&logo=npm&logoColor=white"></a>
  <a href="https://pypi.org/project/unlimited-messaging"><img alt="PyPI" src="https://img.shields.io/badge/PyPI-3775a9?style=flat-square&logo=pypi&logoColor=white"></a>
  <a href="https://discord.gg/danrEJV5Xx"><img alt="Discord" src="https://img.shields.io/badge/Discord-5865F2?style=flat-square&logo=discord&logoColor=white"></a>
  <a href="https://x.com/unlimitedmess"><img alt="X" src="https://img.shields.io/badge/X-000000?style=flat-square&logo=x&logoColor=white"></a>
</p>

**Unlimited Messaging projects**

| Project | What it is |
| --- | --- |
| [unlimited-messaging-mcp](https://github.com/UnlimitedMessaging/unlimited-messaging-mcp) | Hosted MCP server for Claude, ChatGPT, Cursor and any MCP client: setup guide and ready-to-paste configs |
| [unlimited-messaging-sdk](https://github.com/UnlimitedMessaging/unlimited-messaging-sdk) | OpenAPI spec, official TypeScript and Python SDKs, and the WordPress plugin source |
| [unlimited-messaging-android](https://github.com/UnlimitedMessaging/unlimited-messaging-android) | Open source Android app: send and receive SMS from your own phone and SIM |
| [n8n-nodes-unlimited-messaging](https://github.com/UnlimitedMessaging/n8n-nodes-unlimited-messaging) | n8n community node for WhatsApp, email and SMS workflows, no code |
| **[node-red-unlimited-messaging](https://github.com/UnlimitedMessaging/node-red-unlimited-messaging)** (this repo) | Node-RED nodes: send WhatsApp, email and SMS from a flow |
| [unlimitedmessaging.app](https://unlimitedmessaging.app?utm_source=github&utm_medium=readme&utm_campaign=node-red-unlimited-messaging) | Website, web app, pricing and guides |

<!-- um-header:end -->

# Unlimited Messaging for Node-RED

Send **WhatsApp messages, emails and SMS** from a Node-RED flow, from your own
WhatsApp number, your own mailbox and your own Android phone, with
[Unlimited Messaging](https://unlimitedmessaging.app?utm_source=node-red&utm_medium=readme&utm_campaign=node_red).

- One node for three channels: the recipient decides. A phone number goes out on
  WhatsApp or SMS, an email address goes out by email.
- Your own accounts: link your WhatsApp by QR code, your mailbox by IMAP/SMTP, and
  your phone's SIM with the free open source [Android app](https://github.com/UnlimitedMessaging/unlimited-messaging-android).
- No per-message fee: every plan, the [free one](https://unlimitedmessaging.app/pricing?utm_source=node-red&utm_medium=readme&utm_campaign=node_red) included, sends unlimited messages.

Typical flows: alert on WhatsApp when a Home Assistant sensor trips, SMS a
technician when a machine stops, email a report every morning, notify a
customer when an order ships.

## Install

From the Node-RED editor: **Menu > Manage palette > Install**, search
`@unlimited-messaging/node-red`.

Or in your Node-RED user directory (usually `~/.node-red`):

```sh
npm install @unlimited-messaging/node-red
```

Requires Node-RED 3.0 or later and Node.js 18 or later.

## Set up

1. Create a free account at [app.unlimitedmessaging.app](https://app.unlimitedmessaging.app?utm_source=node-red&utm_medium=readme&utm_campaign=node_red)
   and link at least one account: a WhatsApp number, a mailbox or an Android phone.
2. Create an API token in the dashboard, under **API**.
3. Drop a **send message** node in a flow, open it, and add an Unlimited
   Messaging configuration with that token.

## The send message node

Every field is read in this order: `msg.<field>`, then the node setting, then
`msg.payload.<field>`. What arrives in `msg.payload` (the body of an **http in**
node, for example) only fills what the node leaves empty: set the recipient and
the account on the node when they must not change.

> Since 0.2.0. Before, `msg.payload.<field>` won over the node setting: a flow
> that relied on it leaves that field empty on the node, or sets `msg.<field>`
> in a **change** node.

| Property | Where | What |
| --- | --- | --- |
| `recipient` | node, `msg.recipient` or `msg.payload.recipient` | Phone number in international format (`+33612345678`) or email address |
| `text` | node, `msg.text`, `msg.payload.text`, or `msg.payload` when it is a string | The message |
| `accountId` | node, `msg.accountId` or `msg.payload.accountId` | Which linked account sends it. Without it, one is picked for the channel |
| `subject`, `html`, `fromName` | same | Email only |

The output `msg.payload` is the created message, with its `id` and `status`.
Errors from the API (invalid recipient, no linked account...) are raised as
node errors, so a **catch** node can handle them.

An example flow is included: **Menu > Import > Examples > @unlimited-messaging/node-red**.

## Receive messages

Add a webhook in the dashboard (**Webhooks**) that points to an **http in**
node of your Node-RED instance. Each incoming WhatsApp message, email or SMS
arrives as a JSON `POST`. Webhooks are on the Max plan. See the
[API documentation](https://docs.unlimitedmessaging.app).

## Good to know

WhatsApp goes through a linked device on your normal WhatsApp account (not
Meta's official Business API): no template approval and no per-message fee,
but sending spam can get the number banned by WhatsApp. Send to people who
expect your messages.

## Links

- Website: [unlimitedmessaging.app](https://unlimitedmessaging.app?utm_source=node-red&utm_medium=readme&utm_campaign=node_red)
- API documentation: [docs.unlimitedmessaging.app](https://docs.unlimitedmessaging.app)
- Status: [status.unlimitedmessaging.app](https://status.unlimitedmessaging.app)
- Help: [Discord](https://discord.gg/znAGK2nAfb) or contact@unlimitedmessaging.app

## Development

```bash
npm install
npm test                 # unit tests
npm run check:contract   # the nodes still match the public API
```

`check:contract` compares [contract/uses.json](contract/uses.json), the list of every endpoint and field the nodes use, with the public [openapi.yaml](https://github.com/UnlimitedMessaging/unlimited-messaging-sdk/blob/main/openapi.yaml), and runs the nodes against a fake API to make sure the list is complete. CI runs it on every push and every day. Releasing: bump `version` in `package.json` and push to `main`, the publish workflow does the rest.

## License

MIT
