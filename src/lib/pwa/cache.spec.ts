import { describe, expect, it, vi } from 'vitest';
import { activate, install, respond, type CacheConfig, type CacheEnv } from './cache';

const ORIGIN = 'https://timers.test';

/** Minimal in-memory CacheStorage keyed by URL path. */
function fakeCaches(fetchFn: (request: Request) => Promise<Response>) {
	const stores = new Map<string, Map<string, Response>>();
	const path = (r: string | Request) =>
		r instanceof Request ? new URL(r.url).pathname : new URL(r, ORIGIN).pathname;
	const open = (name: string) => {
		if (!stores.has(name)) stores.set(name, new Map());
		const store = stores.get(name)!;
		return Promise.resolve({
			addAll: async (urls: string[]) => {
				for (const u of urls) {
					const res = await fetchFn(new Request(ORIGIN + u));
					if (!res.ok) throw new Error(`bad ${u}`);
					store.set(path(u), res);
				}
			},
			add: async (u: string) => {
				const res = await fetchFn(new Request(ORIGIN + u));
				if (!res.ok) throw new Error(`bad ${u}`);
				store.set(path(u), res);
			},
			put: (u: string, res: Response) => {
				store.set(path(u), res);
				return Promise.resolve();
			},
			match: (u: string) => Promise.resolve(store.get(path(u))?.clone())
		});
	};
	return {
		stores,
		storage: {
			open,
			keys: () => Promise.resolve([...stores.keys()]),
			delete: (name: string) => Promise.resolve(stores.delete(name))
		} as unknown as CacheStorage
	};
}

const server: Record<string, string> = {
	'/': '<html>shell</html>',
	'/_app/a.js': 'a',
	'/icons/icon.png': 'png'
};
let online = true;

function serve(request: Request): Promise<Response> {
	if (!online) return Promise.reject(new TypeError('offline'));
	const body = server[new URL(request.url).pathname];
	return Promise.resolve(
		body === undefined ? new Response('no', { status: 404 }) : new Response(body)
	);
}

const fake = fakeCaches(serve);
const env: CacheEnv = { caches: fake.storage, origin: ORIGIN, fetch: vi.fn(serve) };

const config: CacheConfig = {
	cacheName: 'timers-v1',
	required: ['/_app/a.js'],
	optional: ['/', '/icons/icon.png', '/missing.png'],
	shell: '/'
};

const navigate = (path = '/') => {
	const r = new Request(ORIGIN + path);
	Object.defineProperty(r, 'mode', { value: 'navigate' });
	return r;
};

describe('service worker cache', () => {
	it('installs required and optional files, tolerating a missing optional one', async () => {
		online = true;
		await install(config, env);
		expect([...fake.stores.get('timers-v1')!.keys()].sort()).toEqual([
			'/',
			'/_app/a.js',
			'/icons/icon.png'
		]);
	});

	it('fails the install if a required file is missing', async () => {
		online = false;
		await expect(install({ ...config, cacheName: 'timers-v2' }, env)).rejects.toThrow();
		online = true;
	});

	it('drops caches from older builds on activate', async () => {
		fake.stores.set('timers-old', new Map());
		await activate(config, env);
		expect([...fake.stores.keys()]).toEqual(['timers-v1']);
	});

	it('serves built files from the cache, even offline', async () => {
		online = false;
		const res = await respond(new Request(ORIGIN + '/_app/a.js'), config, env);
		expect(await res?.text()).toBe('a');
		online = true;
	});

	it('prefers the network for pages, and refreshes the cached shell', async () => {
		server['/'] = '<html>new</html>';
		const res = await respond(navigate('/'), config, env);
		expect(await res?.text()).toBe('<html>new</html>');
		const again = await fake.storage.open('timers-v1').then((c) => c.match('/'));
		expect(await again?.text()).toBe('<html>new</html>');
	});

	it('falls back to the cached shell for any page when offline', async () => {
		online = false;
		const res = await respond(navigate('/anything'), config, env);
		expect(await res?.text()).toBe('<html>new</html>');
		online = true;
	});

	it('leaves other origins, non-GET requests and unknown files alone', async () => {
		expect(
			await respond(new Request('https://firestore.googleapis.com/x'), config, env)
		).toBeNull();
		expect(
			await respond(new Request(ORIGIN + '/_app/a.js', { method: 'POST' }), config, env)
		).toBeNull();
		expect(await respond(new Request(ORIGIN + '/api/other'), config, env)).toBeNull();
	});
});
