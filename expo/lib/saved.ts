import { useSyncExternalStore } from "react";

import { addFavourite, removeFavourite } from "./api.gen";

// What the person just tapped wins over what the last list said, until the list is fetched again.
const overrides = new Map<string, boolean>();
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSaved(id: string, fromServer: boolean): boolean {
  const override = useSyncExternalStore(
    subscribe,
    () => overrides.get(id),
    () => undefined,
  );
  return override ?? fromServer;
}

/** Saves or removes at once on screen; puts it back if the request fails. */
export async function setSaved(id: string, next: boolean): Promise<void> {
  overrides.set(id, next);
  emit();
  try {
    if (next) await addFavourite({ propertyId: id });
    else await removeFavourite({ propertyId: id });
  } catch (error) {
    overrides.set(id, !next);
    emit();
    throw error;
  }
}

export function clearSaved() {
  overrides.clear();
  emit();
}
