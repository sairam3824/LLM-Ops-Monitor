'use server';

import { signIn } from '@/auth';

export type LoginState = {
  error?: string;
  success?: boolean;
};

export async function authenticate(_prevState: LoginState | undefined, formData: FormData): Promise<LoginState> {
  try {
    const result = await signIn('credentials', {
      email: formData.get('email'),
      password: formData.get('password'),
      redirect: false,
    });

    if (result?.error) {
      return { error: 'Invalid email or password', success: false };
    }

    return { success: true };
  } catch (error) {
    if (error instanceof Error && error.message.includes('CredentialsSignin')) {
      return { error: 'Invalid email or password', success: false };
    }

    // NEXT_REDIRECT is thrown by next-auth on successful sign-in with redirect
    if (error instanceof Error && error.message === 'NEXT_REDIRECT') {
      return { success: true };
    }

    console.error('Sign in failed', error);
    return { error: 'Sign-in failed. Check that the local stack is running, then try again.', success: false };
  }
}
