import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { OWNER_UID, isOwner } from './owner';

describe('isOwner', () => {
	it('accepts the owner', () => {
		expect(isOwner({ uid: OWNER_UID })).toBe(true);
	});

	it('rejects anyone else', () => {
		expect(isOwner({ uid: 'someone-else' })).toBe(false);
		expect(isOwner(null)).toBe(false);
		expect(isOwner(undefined)).toBe(false);
	});

	it('matches the UID in firestore.rules', () => {
		const rules = readFileSync('firestore.rules', 'utf8');
		const uids = [...rules.matchAll(/uid == '([^']+)'/g)].map((m) => m[1]);

		expect(uids).toEqual([OWNER_UID]);
	});
});
