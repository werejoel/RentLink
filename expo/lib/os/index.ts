/**
 * Android and web: the same API as index.ios.ts with nothing behind it. `publishOS` resolves at once
 * and no action ever arrives, so in-app controls stay the only way in.
 */
import { rememberPublished } from "./os.shared";
import type { OSConfig } from "./os.types";

export { isPublishedRoute, onOSAction, useOSAction } from "./os.shared";
export type {
  OSActionHandler,
  OSConfig,
  OSInvocation,
  OSQuickAction,
  OSSource,
} from "./os.types";

export function publishOS(config: OSConfig): Promise<void> {
  rememberPublished(config);
  return Promise.resolve();
}

export function useSystemInvocations(_open: (route: string) => void) {}
