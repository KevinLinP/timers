/**
 * The only account allowed to use the app. Must match the UID in firestore.rules
 * (owner.spec.ts checks this). The rules are what actually protect the data;
 * this lets the app turn other accounts away at sign-in.
 */
export const OWNER_UID = 'hmfmO2h30Udp1SEtnWXcibrsZMt2';

export function isOwner(user: { uid: string } | null | undefined): boolean {
	return user?.uid === OWNER_UID;
}
