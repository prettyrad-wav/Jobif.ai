// Nudges: the reminders shown in the daily desktop notification and the dashboard's "This week"
// panel (ADR 0003). Core decides which to send and words them. Pure, like the rest of core.

import { addDays, daysBetween, periodLength, weekContaining, type LocalDate } from "./period.ts";
import { TRACK_ACTIONS, TRACK_NAMES, type Track } from "./tracks.ts";
import type { Progress, TrackSummary } from "./evaluate.ts";
import type { DiscoveryStatus } from "./discovery.ts";
import type { Event } from "./events.ts";
import { MILESTONE_NAMES, type MilestoneStatus } from "./milestones.ts";

/**
 * - behindPace: a Commitment is behind pace mid-Period.
 * - halfway: a monthly Commitment reached its halfway day, sent whether it's on track or behind.
 * - weeklySummary: every Monday, how the past week went on each Track.
 * - debriefPending: an Event the job seeker was going to is over and its Event Debrief isn't filled in.
 * - milestoneDue: a Milestone's date has arrived or passed and it isn't hit yet.
 * - staleDiscovery: Event or Job Lead discovery last ran more than a week ago, or never has.
 */
export type NudgeKind =
  | "behindPace"
  | "halfway"
  | "weeklySummary"
  | "debriefPending"
  | "milestoneDue"
  | "staleDiscovery";

export interface Nudge {
  kind: NudgeKind;
  /** The Track it's about, or null for a Nudge that isn't tied to one, such as the weekly summary. */
  track: Track | null;
  /** What to tell the job seeker, in Markdown. */
  message: string;
}

/** How many actions counted on a Track in the past Monday-to-Sunday week. */
export interface PastWeek {
  done: number;
  /** The weekly target then, or null when the Commitment was monthly. */
  target: number | null;
}

/** A Track's summary, with its past week for the Monday summary (null if there's nothing to sum up). */
export interface TrackNudgeInput extends TrackSummary {
  pastWeek: PastWeek | null;
}

/** Everything the Nudge rules look at. */
export interface NudgeInput {
  tracks: TrackNudgeInput[];
  /** Going Events that are over and whose Event Debrief isn't filled in. */
  pendingDebriefs: Event[];
  milestones: MilestoneStatus[];
  eventDiscovery: DiscoveryStatus;
  jobDiscovery: DiscoveryStatus;
}

/**
 * The Nudges to send on `today`: pending Event Debriefs first, then the Monday summary, due
 * Milestones, the Commitment Nudges and stale discovery.
 */
export function nudgesFor(
  { tracks, pendingDebriefs, milestones, eventDiscovery, jobDiscovery }: NudgeInput,
  today: LocalDate,
): Nudge[] {
  const nudges: Nudge[] = [];
  // A pending Event Debrief blocks the dashboard, so it leads the notification even on a Monday.
  if (pendingDebriefs.length > 0) {
    nudges.push({ kind: "debriefPending", track: "networking", message: debriefPendingMessage(pendingDebriefs) });
  }
  if (weekContaining(today).start === today) {
    const summary = weeklySummaryMessage(tracks);
    if (summary) nudges.push({ kind: "weeklySummary", track: null, message: summary });
  }
  // A Milestone isn't tied to one Track: the Pivot Checkpoint covers the whole job hunt.
  const due = milestones.filter((m) => m.due);
  if (due.length > 0) nudges.push({ kind: "milestoneDue", track: null, message: milestoneDueMessage(due, today) });
  for (const { track, progress } of tracks) {
    if (!progress) continue;
    const behind = isBehindPace(progress, today);
    const daysLeft = daysBetween(today, progress.periodEnd) + 1;
    // The halfway check-in already says whether they're behind, so it replaces a behind-pace Nudge.
    if (progress.period === "month" && today === halfwayDay(progress)) {
      nudges.push({ kind: "halfway", track, message: halfwayMessage(track, progress, behind, daysLeft) });
    } else if (behind) {
      nudges.push({ kind: "behindPace", track, message: behindPaceMessage(track, progress, daysLeft) });
    }
  }
  const staleDiscovery: [DiscoveryStatus, Track, string, string][] = [
    [eventDiscovery, "networking", "events", "New ones pop up all the time. Hit **Find events** on the dashboard."],
    [jobDiscovery, "application", "Job Leads", "The good ones go fast. Hit **Find jobs** on the dashboard."],
  ];
  // Discovery that has never run counts as stale too.
  for (const [status, track, noun, nudge] of staleDiscovery) {
    if (!status.isStale) continue;
    const when = status.lastRunAt === null
      ? `You haven't looked for ${noun} yet.`
      : `It's been over a week since you last looked for ${noun}.`;
    nudges.push({ kind: "staleDiscovery", track, message: `${when} ${nudge}` });
  }
  return nudges;
}

// The wording: playful and a little roasty, never guilt-trippy. Tease the situation, never the person,
// and always end on something doable.

/** A jab at each Track's situation when it's behind. */
const BEHIND_PACE_JABS: Record<Track, string> = {
  project: "Your project repo is starting to wonder if you two are still a thing.",
  networking: "Your name tag is gathering dust.",
  application: "Those job posts won't apply to themselves. (We checked.)",
  interviewPrep: "The Blind 75 aren't going to solve themselves.",
};

function behindPaceMessage(track: Track, progress: Progress, daysLeft: number): string {
  return `${standing(track, progress, daysLeft)} ${BEHIND_PACE_JABS[track]} Still time to turn it around.`;
}

function halfwayMessage(track: Track, progress: Progress, behind: boolean, daysLeft: number): string {
  const verdict = behind
    ? "Halfway through the month and a little light. Nothing a good second half can't fix."
    : "Halfway through the month and right on track. Look at you, being consistent.";
  return `${standing(track, progress, daysLeft)} ${verdict}`;
}

function debriefPendingMessage(events: Event[]): string {
  const waiting = events.length === 1 ? "Its Event Debrief is" : "Their Event Debriefs are";
  return `**How did ${listOf(events.map((e) => e.name))} go?** ${waiting} waiting on the dashboard. Two minutes, tops.`;
}

function milestoneDueMessage(milestones: MilestoneStatus[], today: LocalDate): string {
  const lines = milestones.map((m) => {
    const late = daysBetween(m.date, today);
    const when = late === 0 ? "is due today" : `was due ${plural(late, "day")} ago`;
    return `The **${MILESTONE_NAMES[m.kind]}** ${when}.`;
  });
  const ask = milestones.length === 1 ? "Mark it hit or give it a new date" : "Mark each one hit or give it a new date of its own";
  return [...lines, `${ask} on the dashboard. A new date never costs you a Streak.`].join(" ");
}

/** The Monday summary, one line per Track with a past week, or null if no Track has one. */
function weeklySummaryMessage(tracks: TrackNudgeInput[]): string | null {
  const lines: string[] = [];
  let allMet = true;
  for (const { track, pastWeek, streak } of tracks) {
    if (!pastWeek) continue;
    const name = `**${TRACK_NAMES[track]}:**`;
    if (pastWeek.target === null) {
      lines.push(`- ${name} ${pastWeek.done} ${TRACK_ACTIONS[track]} last week.`);
      continue;
    }
    const met = pastWeek.done >= pastWeek.target;
    if (!met) allMet = false;
    const verdict = met ? "Nailed it." : pastWeek.target - pastWeek.done === 1 ? "So close you could taste it." : "A quiet one.";
    const flame = streak && streak.count > 0 ? ` 🔥 ${plural(streak.count, "week")} in a row.` : "";
    lines.push(`- ${name} ${pastWeek.done} of ${pastWeek.target} ${TRACK_ACTIONS[track]}. ${verdict}${flame}`);
  }
  if (lines.length === 0) return null;
  const closer = allMet
    ? "Every weekly Commitment met. Who even are you?"
    : "New week, clean slate. Go get it.";
  return ["Here's how last week went:", "", ...lines, "", closer].join("\n");
}

/** Where a Track stands, such as "**Application:** 1 of 4 applications so far, 3 days left." */
function standing(track: Track, { done, target }: Progress, daysLeft: number): string {
  return `**${TRACK_NAMES[track]}:** ${done} of ${target} ${TRACK_ACTIONS[track]} so far, ${plural(daysLeft, "day")} left.`;
}

/** "A", "A and B", or "A, B and C". */
function listOf(items: string[]): string {
  return items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

/** "1 day" or "3 days". */
function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/**
 * Behind pace means fewer actions than an even pace would have by the end of yesterday, rounded
 * down so being a little behind doesn't count. Today isn't over, so it's never held against them.
 */
function isBehindPace({ done, target, periodStart, periodEnd }: Progress, today: LocalDate): boolean {
  const length = periodLength({ start: periodStart, end: periodEnd });
  return done < Math.floor((target * daysBetween(periodStart, today)) / length);
}

/** The day half the Period is over: the 16th of a 31-day month, the 15th of a 28-day one. */
function halfwayDay({ periodStart, periodEnd }: Progress): LocalDate {
  return addDays(periodStart, Math.floor(periodLength({ start: periodStart, end: periodEnd }) / 2));
}
