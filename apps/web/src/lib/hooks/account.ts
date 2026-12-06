import { useMutation } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';

/** Minimum the server enforces: 12 chars, at least one letter and one digit. */
export const PASSWORD_MIN_LENGTH = 12;

export function isStrongEnough(password: string): boolean {
  return (
    password.length >= PASSWORD_MIN_LENGTH && /[A-Za-z]/.test(password) && /\d/.test(password)
  );
}

/**
 * Change your own password. A success revokes every session server-side, so the
 * caller must drop the local tokens and send the user back to sign-in — the
 * access token in memory is already dead.
 */
export function useChangePassword() {
  return useMutation({
    mutationFn: (vars: { currentPassword: string; newPassword: string }) =>
      apiClient.post<void>('/auth/change-password', vars),
  });
}
