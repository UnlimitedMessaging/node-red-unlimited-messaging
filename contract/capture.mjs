/**
 * Runs every node of the package (package.json "node-red".nodes) with a fake
 * Node-RED runtime and a fake fetch, and records what it asks of the API:
 * every request (method, path, query and body fields with their values).
 *
 * Each node is created with every setting filled (any setting it reads gets a
 * sample value), then sent one message, so a new field or a new node is
 * exercised without touching this file.
 */
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const pkg = require('../package.json');
const BASE_URL = 'https://api.example.test';

function jsType(value) {
	return Array.isArray(value) ? 'array' : typeof value;
}

function fakeRed(types) {
	const configNode = { baseUrl: BASE_URL, credentials: { apiToken: 'contract-check' } };
	return {
		nodes: {
			createNode(node) {
				node.handlers = {};
				node.on = (event, fn) => (node.handlers[event] = fn);
				node.status = () => {};
				node.error = () => {};
				node.warn = () => {};
				node.log = () => {};
			},
			registerType(name, ctor) {
				types[name] = ctor;
			},
			getNode: () => configNode,
		},
	};
}

/** A node config where every setting the node reads has a sample value. */
function filledConfig() {
	return new Proxy(
		{ id: 'contract', server: 'config' },
		{
			get(target, prop) {
				if (prop in target || typeof prop !== 'string') return target[prop];
				return `sample-${prop}`;
			},
		},
	);
}

export async function capture() {
	const uses = [];
	const realFetch = global.fetch;
	global.fetch = async (url, init = {}) => {
		const u = new URL(url);
		const fields = [];
		for (const [name, value] of u.searchParams) fields.push({ location: 'query', name, type: 'string', value });
		if (init.body) {
			const body = JSON.parse(init.body);
			for (const [name, value] of Object.entries(body)) {
				fields.push({ location: 'body', name, type: jsType(value), value });
			}
		}
		uses.push({ method: (init.method || 'GET').toUpperCase(), path: u.pathname, fields });
		return { ok: true, status: 200, statusText: 'OK', text: async () => '{}', json: async () => ({}) };
	};

	try {
		for (const file of Object.values(pkg['node-red'].nodes)) {
			const types = {};
			require(`../${file}`)(fakeRed(types));
			for (const Ctor of Object.values(types)) {
				const node = {};
				Ctor.call(node, filledConfig());
				const input = node.handlers?.input;
				if (!input) continue; // the configuration node
				await new Promise((resolve, reject) => {
					input({ payload: 'sample payload', topic: 'contract' }, () => {}, (err) => (err ? reject(err) : resolve()));
				});
			}
		}
	} finally {
		global.fetch = realFetch;
	}
	return uses;
}
