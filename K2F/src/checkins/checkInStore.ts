import { useSyncExternalStore } from "react";

import type { CheckIn } from "./checkIn";
import { mockCheckIns } from "./mockCheckIns";

// Demo readings reset on reload. Signed-in accounts have a separate Firestore history.
const byClient = new Map<string, readonly CheckIn[]>([["1", mockCheckIns]]);
const empty: readonly CheckIn[] = [];
const listeners = new Set<() => void>();

function setCheckIns(clientId: string, next: readonly CheckIn[]): void {
  byClient.set(clientId, next);
  listeners.forEach((listener) => listener());
}

export function getCheckIns(clientId: string | null): readonly CheckIn[] {
  return clientId ? byClient.get(clientId) ?? empty : empty;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

let nextId = 1;

export function addCheckIn(clientId: string, checkIn: Omit<CheckIn, "id">): void {
  setCheckIns(clientId, [...getCheckIns(clientId), { ...checkIn, id: `added-${nextId++}` }]);
}

export function updateCheckIn(clientId: string, updated: CheckIn): void {
  const checkIns = getCheckIns(clientId);
  if (!checkIns.some((checkIn) => checkIn.id === updated.id)) return;
  setCheckIns(clientId, checkIns.map((checkIn) => (checkIn.id === updated.id ? updated : checkIn)));
}

export function deleteCheckIn(clientId: string, id: string): void {
  const checkIns = getCheckIns(clientId);
  if (!checkIns.some((checkIn) => checkIn.id === id)) return;
  setCheckIns(clientId, checkIns.filter((checkIn) => checkIn.id !== id));
}

export function useCheckIns(clientId: string | null): readonly CheckIn[] {
  const read = () => getCheckIns(clientId);
  return useSyncExternalStore(subscribe, read, read);
}
