// Milestones: one-time goals with a target date. When the date arrives the job seeker checks in:
// they either hit it or reschedule it. Every date a Milestone has had is kept, and Milestones
// never touch a Streak.

import { isLocalDate, type LocalDate } from "./period.ts";

export type MilestoneKind = "mvp" | "firstUser" | "pivotCheckpoint";

export const MILESTONE_KINDS: readonly MilestoneKind[] = ["mvp", "firstUser", "pivotCheckpoint"];

/** Each Milestone's name as the job seeker sees it. */
export const MILESTONE_NAMES: Record<MilestoneKind, string> = {
  mvp: "MVP Milestone",
  firstUser: "First User Milestone",
  pivotCheckpoint: "Pivot Checkpoint",
};

/** A move of a Milestone to a new date. */
export interface Reschedule {
  /** The new date. */
  date: LocalDate;
  /** Why it moved, in the job seeker's words, or null if they didn't say. */
  note: string | null;
  /** The day the job seeker moved it. */
  rescheduledOn: LocalDate;
}

/**
 * One entry in milestones.json. Files saved before check-ins existed have only `kind` and
 * `targetDate`, so the other fields are optional (`?`) and a missing one means none yet.
 */
export interface Milestone {
  kind: MilestoneKind;
  /** The date set during onboarding. A reschedule never changes it. */
  targetDate: LocalDate;
  /** Every reschedule, oldest first. The last one's date is the date it's aimed at now. */
  reschedules?: Reschedule[];
  /** The day it was marked hit, or null (or missing) if it hasn't been. */
  hitOn?: LocalDate | null;
}

/** A Milestone as the dashboard shows it. */
export interface MilestoneStatus {
  kind: MilestoneKind;
  /** The date set during onboarding. */
  originalDate: LocalDate;
  /** The date it's aimed at now: the latest reschedule's, or the original. */
  date: LocalDate;
  reschedules: Reschedule[];
  hitOn: LocalDate | null;
  /** True once the date has arrived and it hasn't been hit, so the dashboard asks for a check-in. */
  due: boolean;
}

/** Every Milestone and whether it's due for a check-in on `today`. */
export function milestoneStatuses(milestones: Milestone[], today: LocalDate): MilestoneStatus[] {
  return milestones.map((milestone) => {
    const reschedules = milestone.reschedules ?? [];
    const hitOn = milestone.hitOn ?? null;
    // `.at(-1)` is the last item, or undefined for an empty array.
    const date = reschedules.at(-1)?.date ?? milestone.targetDate;
    return {
      kind: milestone.kind,
      originalDate: milestone.targetDate,
      date,
      reschedules,
      hitOn,
      due: hitOn === null && date <= today,
    };
  });
}

/** The two answers to a check-in. */
export type CheckIn = "hit" | "reschedule";

/**
 * Why the job seeker can't answer `milestone`'s check-in with `checkIn` now, or null if they can.
 * - A hit Milestone is done, and never changes again.
 * - Rescheduling waits until the Milestone is due: until then there's nothing to move.
 * - The MVP and First User Milestones can be hit early, which is a win. The Pivot Checkpoint
 *   can't: widening the search is a decision made on its date, not before.
 */
export function checkInError(milestone: MilestoneStatus, checkIn: CheckIn): string | null {
  const name = MILESTONE_NAMES[milestone.kind];
  if (milestone.hitOn !== null) return `The ${name} is already hit.`;
  if (!milestone.due && (checkIn === "reschedule" || milestone.kind === "pivotCheckpoint")) {
    return `The ${name} isn't due yet.`;
  }
  return null;
}

/** A note is a sentence or two about why the date moved, not an essay. */
const MAX_NOTE_LENGTH = 500;

export type RescheduleResult = { ok: true; reschedule: Reschedule } | { ok: false; error: string };

/**
 * Checks a reschedule the dashboard sends for `milestone`, which `checkInError` has already allowed.
 * @param body the request body, `{ date, note? }`: untrusted JSON, so every field is checked
 * @param today the job seeker's local date. The new date must come after it, or the Milestone
 *   would be due again straight away.
 */
export function parseReschedule(body: any, milestone: MilestoneStatus, today: LocalDate): RescheduleResult {
  const name = MILESTONE_NAMES[milestone.kind];
  const date = body?.date;
  if (!isLocalDate(date)) {
    return { ok: false, error: `Pick a new date for the ${name}.` };
  }
  // LocalDates are "YYYY-MM-DD", so comparing the strings compares the dates.
  if (date <= today) {
    return { ok: false, error: `The ${name}'s new date has to be after today.` };
  }

  const note = body?.note ?? null;
  if (note !== null && typeof note !== "string") {
    return { ok: false, error: "The note has to be text." };
  }
  // An empty or all-spaces note is the same as no note.
  const trimmed = note?.trim() ?? "";
  if (trimmed.length > MAX_NOTE_LENGTH) {
    return { ok: false, error: `Keep the note under ${MAX_NOTE_LENGTH} characters.` };
  }
  return { ok: true, reschedule: { date, note: trimmed === "" ? null : trimmed, rescheduledOn: today } };
}
