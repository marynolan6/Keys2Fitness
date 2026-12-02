import { PREVIEW_NO_PROGRESS } from "@/checkins/mockCheckIns";

import type { ClientStats } from "./stats";

export const mockClientStats: Omit<ClientStats, "latestWeight"> = {
  heightCm: 168,
  age: 29,
  workoutsCompleted: PREVIEW_NO_PROGRESS ? null : 24,
  dailySteps: PREVIEW_NO_PROGRESS ? null : 8240,
  consistencyPercent: PREVIEW_NO_PROGRESS ? null : 92,
};
