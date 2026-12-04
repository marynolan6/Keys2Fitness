import { useSyncExternalStore } from "react";

import type { FitnessGoal } from "./goal";
import { mockCurrentGoal } from "./mockGoal";

// In-memory sample goals shared by Progress (managing them) and Home (the first one is the
// current goal card). Resets when the app reloads.
// shortcut: sample data only, swap for the Firestore goals once the client screens use them.
const byClient = new Map<string, readonly FitnessGoal[]>([["1", mockCurrentGoal ? [mockCurrentGoal] : []]]);
const empty: readonly FitnessGoal[] = [];
const listeners = new Set<() => void>();
let nextId = 1;

function setGoals(clientId: string, next: readonly FitnessGoal[]): void {
  byClient.set(clientId, next);
  listeners.forEach((listener) => listener());
}

export function getGoals(clientId: string | null): readonly FitnessGoal[] {
  return clientId ? byClient.get(clientId) ?? empty : empty;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function newGoalId(): string {
  return `added-goal-${nextId++}`;
}

export function addGoal(clientId: string, goal: FitnessGoal): void {
  setGoals(clientId, [...getGoals(clientId), goal]);
}

export function updateGoal(clientId: string, updated: FitnessGoal): void {
  const goals = getGoals(clientId);
  if (!goals.some((goal) => goal.id === updated.id)) return;
  setGoals(clientId, goals.map((goal) => (goal.id === updated.id ? updated : goal)));
}

export function deleteGoal(clientId: string, id: string): void {
  const goals = getGoals(clientId);
  if (!goals.some((goal) => goal.id === id)) return;
  setGoals(clientId, goals.filter((goal) => goal.id !== id));
}

export function useGoals(clientId: string | null): readonly FitnessGoal[] {
  const read = () => getGoals(clientId);
  return useSyncExternalStore(subscribe, read, read);
}
