import {
	collection,
	deleteDoc,
	doc,
	onSnapshot,
	setDoc,
	updateDoc,
	type Firestore
} from 'firebase/firestore';
import type { Timer } from '../timers/types';
import { encodeFields, parseTimer } from './convert';
import type { TimerRepo } from './repo';

/** Timers stored at users/{uid}/timers/{timerId}. */
export function firestoreTimerRepo(
	db: Firestore,
	uid: string,
	now: () => number = Date.now
): TimerRepo {
	const timers = collection(db, 'users', uid, 'timers');

	return {
		subscribe(onChange, onError) {
			return onSnapshot(
				timers,
				(snap) => {
					const list: Timer[] = [];
					for (const d of snap.docs) {
						const timer = parseTimer(d.id, d.data());
						if (timer) list.push(timer);
						else console.warn('Skipping malformed timer', d.id);
					}
					onChange(list);
				},
				(error) => onError?.(error)
			);
		},

		create(timer) {
			const ref = doc(timers);
			const t = now();
			const written = setDoc(ref, encodeFields({ ...timer, createdAt: t, updatedAt: t }));
			return { id: ref.id, written };
		},

		update(id, patch) {
			return updateDoc(doc(timers, id), encodeFields({ ...patch, updatedAt: now() }));
		},

		remove(id) {
			return deleteDoc(doc(timers, id));
		}
	};
}
