// Coach dashboard and check-in list share this newest-first demo feed.
export const coachCheckIns = [
  { id: "1", clientId: "1", clientName: "Spencer", date: "October 27, 2026", weight: 175,
    workoutsCompleted: 4, workoutsScheduled: 4, notes: "Feeling stronger and completing all my workouts." },
  { id: "2", clientId: "2", clientName: "Alex", date: "October 25, 2026", weight: 160,
    workoutsCompleted: 3, workoutsScheduled: 4, notes: null },
  { id: "3", clientId: "1", clientName: "Spencer", date: "October 20, 2026", weight: 177,
    workoutsCompleted: 3, workoutsScheduled: 4, notes: "Working on staying consistent." },
];

export function getCoachClientCheckIns(clientId: string) {
  return coachCheckIns.filter((entry) => entry.clientId === clientId);
}
