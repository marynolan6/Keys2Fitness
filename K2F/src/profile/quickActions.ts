export const quickActions = {
  client: [
    { id: "food", label: "Log food", icon: { ios: "fork.knife", android: "restaurant", web: "restaurant" } },
    { id: "exercise", label: "Log exercise", icon: { ios: "dumbbell", android: "fitness_center", web: "fitness_center" } },
    { id: "checkIn", label: "Add check-in", icon: { ios: "plus.circle", android: "add_circle", web: "add_circle" } },
    { id: "goal", label: "Add goal", icon: { ios: "flag", android: "flag", web: "flag" } },
  ],
  coach: [
    { id: "workout", label: "Create workout", icon: { ios: "dumbbell", android: "fitness_center", web: "fitness_center" } },
    { id: "message", label: "Message a client", icon: { ios: "message", android: "chat", web: "chat" } },
    { id: "review", label: "Review next video", icon: { ios: "video", android: "videocam", web: "videocam" } },
    { id: "checkIns", label: "Review check-ins", icon: { ios: "checkmark.circle", android: "task_alt", web: "task_alt" } },
  ],
} as const;

export type NavigationRole = keyof typeof quickActions;
export type QuickAction = (typeof quickActions)[NavigationRole][number]["id"];

export function selectedActions(role: NavigationRole, selected: readonly QuickAction[]) {
  return quickActions[role].filter(item => selected.includes(item.id));
}

// Launcher and pinned shortcuts outlive the screen, role and preferences that created them.
export function shortcutRequest(value: unknown) {
  for (const role of ["client", "coach"] as const) {
    const item = quickActions[role].find(item => item.id === value);
    if (item) return { role, id: item.id };
  }
  return null;
}

export function restoreShortcuts(role: NavigationRole, stored: unknown): QuickAction[] {
  const available = quickActions[role].map(item => item.id);
  if (!Array.isArray(stored)) return available;
  const selected = available.filter(id => stored.includes(id));
  return selected.length ? selected : available;
}
