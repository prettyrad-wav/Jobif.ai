// Pure game logic: plain data in, plain data out, no file or network access.
// The server, the dashboard and the daily Nudge task all call `evaluate`,
// so they always agree on Streaks, progress and Achievements.

import {
  achievementStatuses,
  type AchievementStatus,
  type EarnedAchievement,
  type StreakRecords,
} from "./achievements.ts";
import { applicationStatus, type Application, type ApplicationStatus, type JobLead } from "./applications.ts";
import { commitmentHistory, currentCommitment, type Commitment } from "./commitments.ts";
import { discoveryStatus, type DiscoveryStatus } from "./discovery.ts";
import type { Contact } from "./contacts.ts";
import type { Conversation } from "./conversations.ts";
import { eventDate, googleCalendarUrl, isAttended, isDebriefPending, isPast, type Event } from "./events.ts";
import { milestoneStatuses, type Milestone, type MilestoneStatus } from "./milestones.ts";
import { isNeetCode150Problem, NEETCODE_150, problemUrl } from "./neetcode150.ts";
import { nudgesFor, type Nudge, type PastWeek } from "./nudges.ts";
import {
  addDays,
  isInPeriod,
  localDate,
  nextPeriod,
  periodContaining,
  weekContaining,
  type LocalDate,
  type Period,
  type PeriodKind,
} from "./period.ts";
import { TRACK_PERIODS, TRACKS, type Track } from "./tracks.ts";

/** A NeetCode 150 problem the job seeker checked off. */
export interface SolvedProblem {
  /** The problem's LeetCode slug, such as "two-sum". */
  slug: string;
  /** When it was checked off, as an ISO timestamp. */
  solvedAt: string;
}

export interface Settings {
  /** An IANA time zone such as "America/New_York". Periods start and end in this zone. */
  timeZone: string;
  /** When the job seeker finished onboarding, as an ISO timestamp, or null until they have. */
  onboardedAt: string | null;
}

/**
 * The Push-days the GitHub adapter read from the linked project repo: the job seeker's local dates
 * with at least one commit by them. When they couldn't be read, `problem` says why in the job seeker's words.
 * Like `SettingResult`, check `ok` to know which shape you have.
 */
export type PushDays = { ok: true; dates: LocalDate[] } | { ok: false; problem: string };

/** Everything read from the job-hunt repo's data files, plus the Push-days read from GitHub. */
export interface JobHuntState {
  settings: Settings;
  commitments: Commitment[];
  solvedProblems: SolvedProblem[];
  milestones: Milestone[];
  events: Event[];
  contacts: Contact[];
  conversations: Conversation[];
  applications: Application[];
  jobLeads: JobLead[];
  /** The Achievements recorded as earned so far. */
  achievements: EarnedAchievement[];
  /** When Event discovery last ran, as an ISO timestamp, or null if it never has. */
  eventsLastDiscoveredAt: string | null;
  /** When Job Lead discovery last ran, as an ISO timestamp, or null if it never has. */
  jobsLastDiscoveredAt: string | null;
  pushDays: PushDays;
}

/** How far the job seeker is through their Commitment in the current Period. */
export interface Progress {
  period: PeriodKind;
  periodStart: LocalDate;
  periodEnd: LocalDate;
  done: number;
  target: number;
  /** The current Period is never judged until it ends, so it's always in progress. */
  status: "inProgress";
}

/** Meeting a Commitment this many Periods in a row earns a Streak Freeze. */
const PERIODS_PER_FREEZE = 4;

/** Streak Freezes bank up to this many; any earned beyond it are lost. */
export const MAX_FREEZES = 2;

/** The number of consecutive ended Periods that met their Commitment, and the Streak Freezes banked. */
export interface Streak {
  count: number;
  freezes: number;
}

export interface TrackSummary {
  track: Track;
  /** The Commitment in effect now. Null until the job seeker sets one on this Track. */
  commitment: Commitment | null;
  /** Null without a Commitment, or on a Track that doesn't count its actions yet. */
  progress: Progress | null;
  /** Null without a Commitment, or on a Track that doesn't count its actions yet. */
  streak: Streak | null;
  /**
   * A saved Commitment change waiting for the next Period, or null if there isn't one.
   * `Omit<Commitment, "track">` is a Commitment without its `track` field, which the summary already has.
   */
  upcomingCommitment: Omit<Commitment, "track"> | null;
}

export interface ChecklistProblem {
  slug: string;
  title: string;
  url: string;
  /** When it was checked off, or null if it hasn't been. */
  solvedAt: string | null;
}

export interface ChecklistCategory {
  name: string;
  problems: ChecklistProblem[];
}

/** An Event as the dashboard shows it. `extends` copies in every field of Event, then adds these. */
export interface ListedEvent extends Event {
  /** Opens Google Calendar with the Event filled in, for when the job seeker marks it going. */
  calendarUrl: string;
  /** Whether its date has passed in the job seeker's time zone. */
  isPast: boolean;
  /** The Contacts met there, from its Event Debrief. */
  contactsMet: Contact[];
}

/** An Application as the dashboard shows it, with its status worked out for today. */
export interface ListedApplication extends Omit<Application, "status"> {
  status: ApplicationStatus;
  /** The Contact who led to it, or null if no one did. */
  referral: Pick<Contact, "id" | "name"> | null;
}

/** A Contact as the dashboard lists it, with the Applications they were the Referral for. */
export interface ListedContact extends Contact {
  /** Most recently applied first. */
  applicationsLedTo: Pick<Application, "id" | "company" | "role">[];
}

export interface Evaluation {
  /** False until the job seeker finishes onboarding, which the dashboard shows first. */
  onboarded: boolean;
  /** The job seeker's local date, so the dashboard's date pickers agree with the server about today. */
  today: LocalDate;
  tracks: TrackSummary[];
  /** The Milestones set during onboarding, with the ones due for a check-in marked. */
  milestones: MilestoneStatus[];
  neetCode150: {
    categories: ChecklistCategory[];
  };
  /** Every Achievement in this version, earned or not, in trophy-shelf order. */
  achievements: AchievementStatus[];
  /** Every Event, soonest first. */
  events: ListedEvent[];
  /** Going Events whose date has passed and whose Event Debrief isn't filled in. The dashboard blocks until there are none. */
  pendingDebriefs: ListedEvent[];
  /** When Event discovery last ran, and whether to remind the job seeker to run it again. */
  eventDiscovery: DiscoveryStatus;
  /** When Job Lead discovery last ran, and whether to remind the job seeker to run it again. */
  jobDiscovery: DiscoveryStatus;
  /** Why the Project Track's Push-days couldn't be read, such as no linked repo, or null if they were. */
  pushDaysProblem: string | null;
  /** Every Contact, by name. */
  contacts: ListedContact[];
  /** Every Conversation, most recent first. */
  conversations: Conversation[];
  /** Every Application, most recently applied first. */
  applications: ListedApplication[];
  /** Job Leads not applied to yet, in the order they were added. */
  jobLeads: JobLead[];
  /** Today's Nudges for the notification and the "This week" panel, or none when there's nothing to act on. */
  nudges: Nudge[];
}

export function evaluate(state: JobHuntState, now: Date): Evaluation {
  const { timeZone } = state.settings;
  const today = localDate(now, timeZone);

  /**
   * A Track's summary, its Streak records (null with no Streak), its weeks met for Full House,
   * and how the past week went for the Monday summary (null if there's nothing to sum up).
   */
  function summaryFor(track: Track): {
    summary: TrackSummary;
    records: StreakRecords | null;
    weeksMet: Map<LocalDate, boolean>;
    pastWeek: PastWeek | null;
  } {
    const history = commitmentHistory(state.commitments, track);
    if (history.length === 0) {
      return {
        summary: { track, commitment: null, progress: null, streak: null, upcomingCommitment: null },
        records: null,
        weeksMet: new Map(),
        pastWeek: null,
      };
    }

    // Falls back to the first Commitment only if the clock has gone back before it started.
    const current = currentCommitment(history, today) ?? history[0];
    const upcoming = history.find((c) => c.startsOn > today);
    const upcomingCommitment = upcoming ? { target: upcoming.target, startsOn: upcoming.startsOn } : null;
    const kind = TRACK_PERIODS[track];

    // When the Project Track's Push-days couldn't be read from GitHub, it shows its Commitment but
    // no progress or Streak: with nothing counted, every Period would look missed. Its weeks count
    // as missed for Full House, since none can be confirmed as met.
    const ended = endedPeriods(history, kind, today);
    if (track === "project" && !state.pushDays.ok) {
      return {
        summary: { track, commitment: current, progress: null, streak: null, upcomingCommitment },
        records: null,
        weeksMet: weeksMetByStart(ended, () => false),
        pastWeek: null,
      };
    }

    const dates = actionDates(state, track, timeZone);
    const doneIn = (period: Period) => dates.filter((date) => isInPeriod(date, period)).length;
    const currentPeriod = periodContaining(today, kind);
    const progress: Progress = {
      period: kind,
      periodStart: currentPeriod.start,
      periodEnd: currentPeriod.end,
      done: doneIn(currentPeriod),
      target: current.target,
      status: "inProgress",
    };

    // The past week is summed up only if a Commitment covered all of it. A monthly one has no
    // weekly target to compare against, so only the count is given.
    const pastWeekPeriod = weekContaining(addDays(today, -7));
    const pastCommitment = currentCommitment(history, pastWeekPeriod.start);
    const pastWeek = pastCommitment
      ? { done: doneIn(pastWeekPeriod), target: kind === "week" ? pastCommitment.target : null }
      : null;

    const { streak, records } = judgeStreak(ended, doneIn);
    const weeksMet = weeksMetByStart(ended, (p) => doneIn(p.period) >= p.target);
    return {
      summary: { track, commitment: current, progress, streak, upcomingCommitment },
      records,
      weeksMet,
      pastWeek,
    };
  }

  const solvedAt = new Map(state.solvedProblems.map((p) => [p.slug, p.solvedAt]));
  const neetCode150 = {
    categories: NEETCODE_150.map((category) => ({
      name: category.name,
      problems: category.problems.map((p) => ({
        slug: p.slug,
        title: p.title,
        url: problemUrl(p),
        // `??` gives null when the Map has no entry for this slug.
        solvedAt: solvedAt.get(p.slug) ?? null,
      })),
    })),
  };

  const summaries = TRACKS.map(summaryFor);
  const tracks = summaries.map((s) => s.summary);
  // The Streak Achievements count a Streak on any Track, so the records are combined across them.
  // `flatMap` with `[]` for a null drops the Tracks that have no Streak.
  const allRecords = summaries.flatMap((s) => (s.records ? [s.records] : []));
  const streakRecords: StreakRecords = {
    longestStreak: {
      week: Math.max(0, ...allRecords.map((r) => r.longestStreak.week)),
      month: Math.max(0, ...allRecords.map((r) => r.longestStreak.month)),
    },
    earnedFreeze: allRecords.some((r) => r.earnedFreeze),
  };
  const metEveryWeeklyCommitmentInOneWeek = anyWeekMetEveryWeeklyCommitment(summaries.map((s) => s.weeksMet));
  const solved = new Set(state.solvedProblems.map((p) => p.slug).filter(isNeetCode150Problem));
  const milestones = milestoneStatuses(state.milestones, today);
  const eventsAttended = state.events.filter(isAttended).length;
  const pushDays = state.pushDays.ok ? state.pushDays.dates.length : 0;
  const achievements = achievementStatuses(
    {
      solved,
      milestones,
      eventsAttended,
      pushDays,
      contacts: state.contacts.length,
      contactsReachedOut: state.contacts.filter((c) => c.reachedOut).length,
      conversations: state.conversations.length,
      applications: state.applications,
      metEveryWeeklyCommitmentInOneWeek,
      ...streakRecords,
    },
    state.achievements,
    now,
  );

  // `[...state.events]` copies the list first, because `sort` reorders the list it's called on.
  // "YYYY-MM-DDTHH:mm" strings sort in time order, like LocalDates do.
  const events = [...state.events]
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .map((e) => ({
      ...e,
      calendarUrl: googleCalendarUrl(e, timeZone),
      isPast: isPast(e, today),
      contactsMet: state.contacts.filter((c) => c.eventId === e.id),
    }));
  const pendingDebriefs = events.filter((e) => isDebriefPending(e, today));
  const eventDiscovery = discoveryStatus(state.eventsLastDiscoveredAt, now);
  const jobDiscovery = discoveryStatus(state.jobsLastDiscoveredAt, now);
  const conversations = [...state.conversations].sort((a, b) => b.date.localeCompare(a.date));

  const contactsById = new Map(state.contacts.map((c) => [c.id, c]));
  // Copied before sorting, like the Events. LocalDates sort in date order; `b` before `a` puts the newest first.
  const applications = [...state.applications]
    .sort((a, b) => b.appliedOn.localeCompare(a.appliedOn))
    .map((a) => {
      const referralContact = a.referralContactId === null ? undefined : contactsById.get(a.referralContactId);
      return {
        ...a,
        status: applicationStatus(a, today),
        referral: referralContact ? { id: referralContact.id, name: referralContact.name } : null,
      };
    });

  // `sensitivity: "base"` compares letters without caring about case or accents.
  const contacts = [...state.contacts]
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }))
    .map((c) => ({
      ...c,
      applicationsLedTo: applications
        .filter((a) => a.referralContactId === c.id)
        .map(({ id, company, role }) => ({ id, company, role })),
    }));

  return {
    onboarded: state.settings.onboardedAt !== null,
    today,
    tracks,
    milestones,
    neetCode150,
    achievements,
    events,
    pendingDebriefs,
    eventDiscovery,
    jobDiscovery,
    pushDaysProblem: state.pushDays.ok ? null : state.pushDays.problem,
    contacts,
    conversations,
    applications,
    jobLeads: state.jobLeads,
    nudges: nudgesFor(
      {
        tracks: summaries.map((s) => ({ ...s.summary, pastWeek: s.pastWeek })),
        pendingDebriefs,
        milestones,
        eventDiscovery,
        jobDiscovery,
      },
      today,
    ),
  };
}

/**
 * Walks every ended Period in order to find the Streak and the Streak Freezes banked now. Along
 * the way it notes the longest the Streak ever got and whether a Freeze was ever earned, which
 * the Streak Achievements need even after the Streak has reset.
 */
function judgeStreak(
  periods: JudgedPeriod[],
  doneIn: (period: Period) => number,
): { streak: Streak; records: StreakRecords } {
  let count = 0;
  let freezes = 0;
  let metInARow = 0;
  const records: StreakRecords = { longestStreak: { week: 0, month: 0 }, earnedFreeze: false };
  for (const { period, kind, target } of periods) {
    if (doneIn(period) >= target) {
      count++;
      metInARow++;
      if (metInARow % PERIODS_PER_FREEZE === 0) {
        freezes = Math.min(MAX_FREEZES, freezes + 1);
        records.earnedFreeze = true;
      }
      // Each length is noted against the kind of Period that reached it, because weekly and
      // monthly Streaks earn the same Achievement at different lengths.
      records.longestStreak[kind] = Math.max(records.longestStreak[kind], count);
    } else {
      // A missed Period breaks the run toward the next Freeze, even when a Freeze saves the Streak.
      metInARow = 0;
      if (freezes > 0) freezes--;
      else count = 0;
    }
  }
  return { streak: { count, freezes }, records };
}

/** Full House rewards balancing Tracks, so meeting a lone weekly Commitment doesn't earn it. */
const FULL_HOUSE_MIN_COMMITMENTS = 2;

/**
 * Whether some ended week met every weekly Commitment in effect that week, with at least
 * FULL_HOUSE_MIN_COMMITMENTS of them. A Track with no entry for a week had no weekly Commitment then.
 */
function anyWeekMetEveryWeeklyCommitment(tracksWeeksMet: Map<LocalDate, boolean>[]): boolean {
  const weekStarts = new Set(tracksWeeksMet.flatMap((weeks) => [...weeks.keys()]));
  return [...weekStarts].some((start) => {
    const results = tracksWeeksMet.flatMap((weeks) => (weeks.has(start) ? [weeks.get(start)] : []));
    return results.length >= FULL_HOUSE_MIN_COMMITMENTS && results.every((met) => met);
  });
}

/** Whether each weekly Period in `periods` was met, by the week's start. Monthly ones are skipped. */
function weeksMetByStart(periods: JudgedPeriod[], isMet: (p: JudgedPeriod) => boolean): Map<LocalDate, boolean> {
  return new Map(periods.filter((p) => p.kind === "week").map((p) => [p.period.start, isMet(p)]));
}

/** A Period and the Commitment target it's judged against. */
interface JudgedPeriod {
  period: Period;
  kind: PeriodKind;
  target: number;
}

/**
 * Every Period that has ended, oldest first, with the target it's judged against.
 * Each Commitment covers its Periods from `startsOn` up to where the next Commitment starts.
 * A Period is judged only once it has ended, so the one containing `today` is never included.
 */
function endedPeriods(history: Commitment[], kind: PeriodKind, today: LocalDate): JudgedPeriod[] {
  const result: JudgedPeriod[] = [];
  history.forEach((commitment, i) => {
    const nextStartsOn = history[i + 1]?.startsOn;
    let period = periodContaining(commitment.startsOn, kind);
    while (period.end < today && (nextStartsOn === undefined || period.end < nextStartsOn)) {
      result.push({ period, kind, target: commitment.target });
      period = nextPeriod(period, kind);
    }
  });
  return result;
}

/** The local date of every action that counts toward `track`'s Commitment. */
function actionDates(state: JobHuntState, track: Track, timeZone: string): LocalDate[] {
  switch (track) {
    case "interviewPrep":
      return state.solvedProblems.map((p) => localDate(new Date(p.solvedAt), timeZone));
    case "networking":
      // An Event counts on the day it happened, once its Event Debrief says the job seeker went,
      // and a Conversation on the day it happened. Both are already dates in the job seeker's
      // zone, so no time-zone conversion is needed.
      return [...state.events.filter(isAttended).map(eventDate), ...state.conversations.map((c) => c.date)];
    case "project":
      return state.pushDays.ok ? state.pushDays.dates : [];
    case "jobSearch":
      // `appliedOn` is already a date in their zone. Every Application sent counts, whatever its status now.
      return state.applications.map((a) => a.appliedOn);
  }
}
