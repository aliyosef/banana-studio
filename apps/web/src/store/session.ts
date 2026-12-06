import { queryClient } from '@/lib/queryClient';
import { useCanvas } from './canvas';
import { useStudioPrefs } from './studio';

/** localStorage keys written by earlier versions of stores that no longer persist. */
const LEGACY_KEYS = ['bs.canvas', 'bs.identity-files', 'bs.settings'];

/**
 * Wipe every trace of the signed-in user from this browser.
 *
 * Privacy: queries are cached for 30s and the studio preferences are persisted
 * to localStorage, so without this a second person signing in on the same
 * machine would briefly see the previous user's projects, canvases and members.
 */
export function clearSessionData(): void {
  queryClient.clear();
  useCanvas.setState({ docs: {} });
  useStudioPrefs.setState({ byProject: {} });
  for (const key of LEGACY_KEYS) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* private mode / disabled storage — nothing to clean up then */
    }
  }
}
