// Offline caching strategy for the service worker. Kept free of worker globals
// (everything is passed in) so it can be unit-tested.

export type CacheEnv = {
	caches: CacheStorage;
	fetch: (request: Request) => Promise<Response>;
	/** this site's origin, e.g. https://timers.klptos.org */
	origin: string;
};

export type CacheConfig = {
	/** changes with every build; old caches are deleted on activate */
	cacheName: string;
	/** built JS/CSS: must all be cached or the install fails */
	required: string[];
	/** icons, manifest, the app shell: cached if reachable, skipped if not */
	optional: string[];
	/** page served offline for any navigation */
	shell: string;
};

/** Fills the cache for this build. */
export async function install(config: CacheConfig, env: CacheEnv): Promise<void> {
	const cache = await env.caches.open(config.cacheName);
	await cache.addAll(config.required);
	await Promise.allSettled(config.optional.map((url) => cache.add(url)));
}

/** Drops caches from earlier builds. */
export async function activate(config: CacheConfig, env: CacheEnv): Promise<void> {
	for (const name of await env.caches.keys()) {
		if (name !== config.cacheName) await env.caches.delete(name);
	}
}

/**
 * Returns the response to give, or null to let the browser handle the request itself.
 * - Pages: network first (so new deploys show up), cached shell when offline.
 * - Built files and icons: straight from the cache.
 * - Everything else (Firestore, Auth, other origins): untouched.
 */
export async function respond(
	request: Request,
	config: CacheConfig,
	env: CacheEnv
): Promise<Response | null> {
	if (request.method !== 'GET') return null;
	const url = new URL(request.url);
	if (url.origin !== env.origin) return null;

	const cache = await env.caches.open(config.cacheName);

	if (request.mode === 'navigate') {
		try {
			const response = await env.fetch(request);
			if (response.ok) void cache.put(config.shell, response.clone());
			return response;
		} catch (error) {
			const shell = await cache.match(config.shell);
			if (shell) return shell;
			throw error;
		}
	}

	const cached = await cache.match(url.pathname);
	return cached ?? null;
}
