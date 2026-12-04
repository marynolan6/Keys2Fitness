import { assignmentFromTemplate, draftFromTemplate, editAssignedWorkout, templateFromDraft } from "./workoutLibraryModel";
import type { AssignmentTarget, ClientWorkoutAssignment, WorkoutDraft } from "./workoutLibraryModel";
import type { WorkoutClientDirectory, WorkoutLibraryRepository } from "./workoutRepositories";
import { getCoachTip } from "./coachTips";
import { validateScheduledDate } from "./workoutCalendar";

export type ExerciseRecommendationDetails = {
  clientId: string; assignmentId: string; workoutTitle: string;
  exercise: ClientWorkoutAssignment["workout"]["exercises"][number]; recommendation: string;
};

export type SaveWorkoutRequest = {
  draft: WorkoutDraft;
  clientIds: readonly string[];
  reusable: boolean;
  existingTemplateId?: string;
  scheduledDate?: string;
};
export type SaveWorkoutResult = { templateId: string | null; assignments: ClientWorkoutAssignment[] };

export type WorkoutLibraryService = ReturnType<typeof createWorkoutLibraryService>;

export function createWorkoutLibraryService(repository: WorkoutLibraryRepository, dependencies: {
  clients: WorkoutClientDirectory;
  makeId: (prefix: string) => string;
  getAuthorName: () => string;
  now: () => string;
}) {
  const { clients, makeId, now, getAuthorName } = dependencies;

  async function validateClients(ids: readonly string[]) {
    const selected = [...new Set(ids)];
    if (!selected.length) throw new Error("Select at least one client.");
    const available = await clients.listClientIds();
    if (selected.some((id) => !available.includes(id))) throw new Error("A selected client is no longer available. Select clients again.");
    return selected;
  }

  async function saveWorkout(request: SaveWorkoutRequest): Promise<SaveWorkoutResult> {
    const { draft, reusable, existingTemplateId, scheduledDate } = request;
    validateScheduledDate(scheduledDate);
    const template = templateFromDraft(draft, reusable && existingTemplateId ? existingTemplateId : makeId("template"), now());
    const selectedIds = [...request.clientIds];
    const author = getAuthorName();
    if (!reusable && !selectedIds.length) throw new Error("Select clients or save this workout as a reusable template.");
    const selected = selectedIds.length ? await validateClients(selectedIds) : [];
    const assignments = selected.map((id) => assignmentFromTemplate(template, id, makeId("assigned"), now(), author, scheduledDate));
    await repository.saveWorkoutPlan({ template: reusable ? template : undefined, assignments,
      existingTemplateId: reusable ? existingTemplateId : undefined });
    return { templateId: reusable ? template.id : null, assignments };
  }

  async function assignTemplate(request: { templateId: string; clientIds: readonly string[]; expectedTemplateUpdatedAt?: string; scheduledDate?: string }): Promise<ClientWorkoutAssignment[]> {
    validateScheduledDate(request.scheduledDate);
    const author = getAuthorName();
    const selected = await validateClients(request.clientIds);
    const template = await repository.findTemplate(request.templateId);
    if (!template) throw new Error("Select an available workout template.");
    if (request.expectedTemplateUpdatedAt && request.expectedTemplateUpdatedAt !== template.updatedAt) {
      throw new Error("This workout changed during review. Cancel and select it again before assigning.");
    }
    // Assignment accepts finished, valid plans, never incomplete drafts.
    templateFromDraft(draftFromTemplate(template), template.id, template.updatedAt);
    const assignments = selected.map((id) => assignmentFromTemplate(template, id, makeId("assigned"), now(), author, request.scheduledDate));
    await repository.saveWorkoutPlan({ assignments, existingTemplateId: template.id, expectedTemplateUpdatedAt: template.updatedAt });
    return assignments;
  }

  async function duplicateTemplate(id: string): Promise<string> {
    const original = await repository.findTemplate(id);
    if (!original) throw new Error("This template is no longer available.");
    const copy = templateFromDraft({ ...draftFromTemplate(original), title: `${original.title.slice(0, 93)} (copy)` }, makeId("template"), now());
    await repository.saveWorkoutPlan({ template: copy, assignments: [] });
    return copy.id;
  }

  async function setPreviewClient(clientId: string): Promise<void> {
    if (!clientId.trim()) throw new Error("Choose a demo client.");
    await validateClients([clientId]);
    await repository.setPreviewClient(clientId);
  }

  async function openExerciseRecommendation(scope: { clientId: string; assignmentId: string; exerciseId: string }): Promise<ExerciseRecommendationDetails> {
    await validateClients([scope.clientId]);
    const assignment = await repository.findAssignment(scope.assignmentId);
    const exercise = assignment?.clientId === scope.clientId ? assignment.workout.exercises.find((row) => row.id === scope.exerciseId) : undefined;
    if (!assignment || !exercise) throw new Error("This client's assigned exercise is no longer available.");
    return { clientId: scope.clientId, assignmentId: assignment.id, workoutTitle: assignment.workout.title,
      exercise: { ...exercise }, recommendation: getCoachTip({ assignments: [assignment] }, scope.clientId, exercise) ?? "" };
  }

  async function saveExerciseRecommendation(request: { clientId: string; assignmentId: string; exerciseId: string;
    recommendation: string; expectedRecommendation: string | undefined }): Promise<void> {
    const command = { ...request };
    await validateClients([command.clientId]);
    if (typeof command.recommendation !== "string") throw new Error("Enter a text recommendation or leave it blank.");
    await repository.saveExerciseRecommendation({ ...command, recommendation: command.recommendation.trim() });
  }

  async function getTargetCopy(target: AssignmentTarget) {
    await validateClients([target.clientId]);
    const copy = await repository.findAssignment(target.assignmentId);
    if (!copy || copy.clientId !== target.clientId) throw new Error("This workout is no longer assigned to this client.");
    return copy;
  }

  async function setAssignmentDate(target: AssignmentTarget, scheduledDate?: string): Promise<void> {
    validateScheduledDate(scheduledDate);
    const copy = await getTargetCopy(target);
    await repository.updateAssignment(target, { ...copy.workout, scheduledDate });
  }

  async function updateAssignment(target: AssignmentTarget, draft: WorkoutDraft): Promise<void> {
    const copy = await getTargetCopy(target);
    await repository.updateAssignment(target, editAssignedWorkout(copy, draft, now(), getAuthorName()));
  }

  async function removeAssignment(target: AssignmentTarget): Promise<void> {
    await validateClients([target.clientId]);
    await repository.removeAssignment(target);
  }

  return { saveWorkout, assignTemplate, duplicateTemplate, setPreviewClient, openExerciseRecommendation, saveExerciseRecommendation, updateAssignment, setAssignmentDate, removeAssignment,
    deleteTemplate: (id: string) => repository.deleteTemplate(id) };
}
