import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OWNER_UID } from '#lib/firebase/owner.ts';

type Listener = (u: { uid: string } | null) => void;

const fb = vi.hoisted(() => ({
	listener: null as Listener | null,
	signOut: vi.fn(() => Promise.resolve())
}));

vi.mock('#lib/firebase/app.ts', () => ({ auth: {} }));
vi.mock('firebase/auth', () => ({
	GoogleAuthProvider: class {},
	onAuthStateChanged: (_auth: unknown, cb: Listener) => {
		fb.listener = cb;
	},
	signInWithPopup: vi.fn(),
	signInWithRedirect: vi.fn(),
	signOut: fb.signOut
}));

const { authState, NOT_ALLOWED } = await import('./auth.svelte.ts');

function emit(u: { uid: string } | null) {
	fb.listener?.(u);
}

describe('authState', () => {
	beforeEach(() => {
		fb.signOut.mockClear();
		authState.error = null;
	});

	it('lets the owner in', () => {
		emit({ uid: OWNER_UID });

		expect(authState.user).toEqual({ uid: OWNER_UID });
		expect(authState.error).toBeNull();
		expect(fb.signOut).not.toHaveBeenCalled();
	});

	it('signs out any other account and shows an error', () => {
		emit({ uid: 'someone-else' });

		expect(authState.user).toBeNull();
		expect(authState.error).toBe(NOT_ALLOWED);
		expect(fb.signOut).toHaveBeenCalledOnce();
	});

	it('treats signed out as signed out', () => {
		emit(null);

		expect(authState.user).toBeNull();
		expect(fb.signOut).not.toHaveBeenCalled();
	});
});
