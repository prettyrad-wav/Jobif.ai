// Nudges: the reminders the daily Nudge Action posts to the "This week" Issue. Core decides which
// to send and words them, so the Action only has to post them. Pure, like the rest of core.

import { addDays, daysBetween, periodLength, weekContaining, type LocalDate } from "./period.ts";
import { TRACK_ACTIONS, TRACK_NAMES, type Track } from "./tracks.ts";
import type { Progress, TrackSummary } from "./evaluate.ts";

/**
 * - behindPace: a Commitment is behind pace mid-Period.
 * - halfway: a monthly Commitment reached its halfway day, sent whether it's on track or behind.
 * - weeklySummary: every Monday, how the past week went on each Track.
 */
export type NudgeKind = "behindPace" | "halfway" | "weeklySummary";

export interface Nudge {
  kind: NudgeKind;
  /** The Track it's about, or null for the weekly summary, which covers them all. */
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

/** The Nudges to send on `today`, from each Track's summary. The Monday summary, if any, comes first. */
export function nudgesFor(tracks: TrackNudgeInput[], today: LocalDate): Nudge[] {
  const nudges: Nudge[] = [];
  if (weekContaining(today).start === today) {
    const summary = weeklySummaryMessage(tracks);
    if (summary) nudges.push({ kind: "weeklySummary", track: null, message: summary });
  }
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
