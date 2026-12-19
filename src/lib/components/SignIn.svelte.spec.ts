import { render, screen } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import SignIn from './SignIn.svelte';

describe('SignIn', () => {
	it('calls onSignIn when the button is clicked', async () => {
		const onSignIn = vi.fn();
		render(SignIn, { onSignIn });

		await userEvent.click(screen.getByRole('button', { name: 'Sign in with Google' }));

		expect(onSignIn).toHaveBeenCalledOnce();
	});

	it('disables the button while busy', () => {
		render(SignIn, { onSignIn: vi.fn(), busy: true });

		expect(screen.getByRole('button')).toBeDisabled();
		expect(screen.getByRole('button')).toHaveTextContent('Signing in…');
	});

	it('shows an error', () => {
		render(SignIn, { onSignIn: vi.fn(), error: 'Sign-in failed.' });

		expect(screen.getByRole('alert')).toHaveTextContent('Sign-in failed.');
	});

	it('shows no error by default', () => {
		render(SignIn, { onSignIn: vi.fn() });

		expect(screen.queryByRole('alert')).not.toBeInTheDocument();
	});
});
