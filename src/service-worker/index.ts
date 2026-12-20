import { version } from '$app/env';
import { assets, immutable } from '$app/manifest';
import { self as sw } from '$app/service-worker';
import { activate, install, respond, type CacheConfig, type CacheEnv } from '../lib/pwa/cache';

const asPath = (path: string) => (path.startsWith('/') ? path : `/${path}`);

// `_headers` and `robots.txt` aren't part of the app.
const staticFiles = assets
	.map((a) => asPath(a.path))
	.filter((path) => path !== '/_headers' && path !== '/robots.txt');

const config: CacheConfig = {
	cacheName: `timers-${version}`,
	required: immutable.map((f) => asPath(f.path)),
	optional: ['/', ...staticFiles],
	shell: '/'
};

const env: CacheEnv = {
	caches: sw.caches,
	fetch: (request) => fetch(request),
	origin: sw.location.origin
};

sw.addEventListener('install', (event) => event.waitUntil(install(config, env)));

sw.addEventListener('activate', (event) => event.waitUntil(activate(config, env)));

sw.addEventListener('fetch', (event) => {
	event.respondWith(
		respond(event.request, config, env).then((response) => response ?? fetch(event.request))
	);
});
