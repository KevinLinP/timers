import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { createRawSnippet } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import AuthGate from './AuthGate.svelte';

const children = createRawSnippet(() => ({ render: () => '<p>App content</p>' }));

function setup(user: { displayName: string | null; email: string | null } | null | undefined) {
	const onSignIn = vi.fn();
	const onSignOut = vi.fn();
	render(AuthGate, { user, onSignIn, onSignOut, children });
	return { onSignIn, onSignOut };
}

describe('AuthGate', () => {
	it('shows loading while auth state is unknown', () => {
		setup(undefined);

		expect(screen.getByText('Loading…')).toBeInTheDocument();
		expect(screen.queryByText('App content')).not.toBeInTheDocument();
	});

	it('shows sign-in when signed out', async () => {
		const { onSignIn } = setup(null);

		expect(screen.queryByText('App content')).not.toBeInTheDocument();
		await userEvent.click(screen.getByRole('button', { name: 'Sign in with Google' }));
		expect(onSignIn).toHaveBeenCalledOnce();
	});

	it('shows the app and user name when signed in', () => {
		setup({ displayName: 'Ada', email: 'ada@example.com' });

		expect(screen.getByText('App content')).toBeInTheDocument();
		expect(screen.getByText('Ada')).toBeInTheDocument();
	});

	it('falls back to email when there is no display name', () => {
		setup({ displayName: null, email: 'ada@example.com' });

		expect(screen.getByText('ada@example.com')).toBeInTheDocument();
	});

	it('signs out', async () => {
		const { onSignOut } = setup({ displayName: 'Ada', email: null });

		await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
		expect(onSignOut).toHaveBeenCalledOnce();
	});
});
