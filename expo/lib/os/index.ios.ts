/**
 * The app's Home Screen quick actions.
 *
 *   publishOS({
 *     quickActions: [{ id: "log", title: "Log a dose", symbol: "pills.fill", route: "/", action: "logDose" }],
 *   });
 *   useOSAction((id) => { if (id === "logDose") logDose(); });
 *
 * Publish again whenever what it says changes. Every trigger comes back as an action id to `useOSAction`, or as
 * a route that `OSBridge` (root layout) opens if the app published it. Android and web get no-ops (index.ts).
 */
import * as QuickActions from "expo-quick-actions";
import { useEffect } from "react";

import { deliverAction, rememberPublished } from "./os.shared";
import type { OSConfig, OSInvocation } from "./os.types";

export { isPublishedRoute, onOSAction, useOSAction } from "./os.shared";
export type {
  OSActionHandler,
  OSConfig,
  OSInvocation,
  OSQuickAction,
  OSSource,
} from "./os.types";

let queue: Promise<unknown> = Promise.resolve();

/** Publishes everything the app offers the system, replacing what it published before. */
export function publishOS(config: OSConfig): Promise<void> {
  rememberPublished(config);
  const run = async () => {
    await QuickActions.setItems(
      (config.quickActions ?? []).slice(0, 4).map((q) => ({
        id: q.id,
        title: q.title,
        subtitle: q.subtitle,
        icon: `symbol:${q.symbol}`,
        params: { route: q.route, ...(q.action ? { action: q.action } : {}) },
      })),
    );
  };
  const next = queue.then(run, run);
  queue = next.catch((error) => console.warn("publishOS failed", error));
  return next;
}

type QuickParams = { params?: { route?: string; action?: string } };

let openRoute: (route: string) => void = () => {};

function deliver(invocation: OSInvocation) {
  if (invocation.kind === "action") deliverAction(invocation);
  else openRoute(invocation.route);
}

function fromQuickAction(item: QuickParams | undefined) {
  if (item?.params?.action) deliver({ kind: "action", id: item.params.action, source: "quickAction" });
  if (item?.params?.route) deliver({ kind: "open", route: item.params.route, source: "quickAction" });
}

/** For `OSBridge` only: everything the system delivered, including what arrived while JS wasn't running. */
export function useSystemInvocations(open: (route: string) => void) {
  openRoute = open;

  useEffect(() => {
    fromQuickAction(QuickActions.initial as QuickParams | undefined);
    const quick = QuickActions.addListener((item) => fromQuickAction(item as QuickParams));
    return () => {
      quick.remove();
    };
  }, []);
}
