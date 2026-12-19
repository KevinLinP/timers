import {
	GoogleAuthProvider,
	onAuthStateChanged,
	signInWithPopup,
	signInWithRedirect,
	signOut,
	type User
} from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { auth } from '#lib/firebase/app.ts';
import { isOwner } from '#lib/firebase/owner.ts';

const provider = new GoogleAuthProvider();

/** Codes that mean the user just closed the popup: not worth showing. */
const SILENT_CODES = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request']);

export const NOT_ALLOWED = 'This Google account isn’t allowed. Sign in with the owner’s account.';

class AuthState {
	/** undefined = still checking; null = signed out */
	user = $state<User | null | undefined>(undefined);
	busy = $state(false);
	error = $state<string | null>(null);

	constructor() {
		onAuthStateChanged(auth, (u) => {
			if (u && !isOwner(u)) {
				// Never let another account into the app; sign it straight back out.
				this.user = null;
				this.error = NOT_ALLOWED;
				void signOut(auth);
				return;
			}
			this.user = u;
		});
	}

	async signIn() {
		this.busy = true;
		this.error = null;
		try {
			await signInWithPopup(auth, provider);
		} catch (e) {
			const code = e instanceof FirebaseError ? e.code : '';
			if (code === 'auth/popup-blocked') {
				await signInWithRedirect(auth, provider);
			} else if (!SILENT_CODES.has(code)) {
				this.error = 'Sign-in failed. Please try again.';
				console.error(e);
			}
		} finally {
			this.busy = false;
		}
	}

	async signOut() {
		await signOut(auth);
	}
}

export const authState = new AuthState();
