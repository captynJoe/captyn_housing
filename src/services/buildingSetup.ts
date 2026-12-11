// Where a landlord is in the first-run building setup. Kept in the building
// configuration's metadata, so buildings set up before the wizard existed
// (no record) count as finished.

export const BUILDING_SETUP_STEPS = [
  "building",
  "houses",
  "charges",
  "rent",
  "utilities",
  "payments",
  "lease",
  "features",
  "messages",
  "done"
] as const;

export type BuildingSetupStep = (typeof BUILDING_SETUP_STEPS)[number];

export interface BuildingSetupState {
  status: "in_progress" | "complete";
  step: BuildingSetupStep;
  startedAt: string;
  completedAt?: string;
}

type JsonObject = Record<string, unknown>;

function asObject(value: unknown): JsonObject {
  return value && typeof value === "object" && !Array.isArray(value) ? { ...(value as JsonObject) } : {};
}

export function isBuildingSetupStep(value: unknown): value is BuildingSetupStep {
  return typeof value === "string" && (BUILDING_SETUP_STEPS as readonly string[]).includes(value);
}

export function readBuildingSetup(metadata: unknown): BuildingSetupState | null {
  const setup = asObject(asObject(metadata).setup);
  if (setup.status !== "in_progress" && setup.status !== "complete") return null;
  return {
    status: setup.status,
    step: isBuildingSetupStep(setup.step) ? setup.step : "charges",
    startedAt: typeof setup.startedAt === "string" ? setup.startedAt : "",
    completedAt: typeof setup.completedAt === "string" ? setup.completedAt : undefined
  };
}

export function isBuildingSetupInProgress(metadata: unknown): boolean {
  return readBuildingSetup(metadata)?.status === "in_progress";
}

// Returns the metadata with the setup record started, moved on, or finished.
// Other metadata keys are kept.
export function withBuildingSetup(
  metadata: unknown,
  change: { step?: BuildingSetupStep; complete?: boolean },
  now = new Date()
): JsonObject {
  const current = readBuildingSetup(metadata);
  const at = now.toISOString();
  const next: BuildingSetupState = current
    ? { ...current }
    : { status: "in_progress", step: "charges", startedAt: at };
  if (change.step) next.step = change.step;
  if (change.complete) {
    next.status = "complete";
    next.step = "done";
    next.completedAt = at;
  }
  return { ...asObject(metadata), setup: next };
}
