import { QueryClient } from '@tanstack/react-query';

/**
 * The single app-wide query client. It lives here rather than in `main.tsx` so
 * non-React code (the auth store) can wipe the cache on sign-out without
 * importing the React entry point.
 */
export const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false } },
});
