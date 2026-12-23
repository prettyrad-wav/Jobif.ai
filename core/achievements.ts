// Achievements: permanent awards, each one separate, with no levels. The full list and
// triggers are in docs/achievements.md. So far this has the Project, Networking, Job Search,
// Interview Prep and Streak ones.

import type { Application } from "./applications.ts";
import type { MilestoneStatus } from "./milestones.ts";
import { NEETCODE_150 } from "./neetcode150.ts";
import type { PeriodKind } from "./period.ts";
import type { Track } from "./tracks.ts";

/** An Achievement the job-hunt repo has recorded as earned. Once recorded it stays earned. */
export interface EarnedAchievement {
  id: string;
  /** When it was first earned, as an ISO timestamp. */
  earnedAt: string;
}

/** What an Achievement is, before asking whether it's been earned. */
interface AchievementDefinition {
  /** Stable across versions, because the job-hunt repo saves it. */
  id: string;
  name: string;
  /** What earns it, in the job seeker's words. */
  description: string;
  /** The Track it belongs to, or null for a Streak Achievement, which any Track can earn. */
  track: Track | null;
}

/**
 * An Achievement and whether it's earned, as the dashboard shows it.
 * `extends` on an interface copies in every field of the one it extends, then adds these.
 */
export interface AchievementStatus extends AchievementDefinition {
  /** When it was earned, or null if it hasn't been. */
  earnedAt: string | null;
  /** True only the first time it's reported earned, so the unlock animation plays once. */
  isNew: boolean;
}

/** The Streak facts the Streak Achievements are checked against, across every Track's history. */
export interface StreakRecords {
  /**
   * The longest Streak reached at the end of a weekly Period, and at the end of a monthly one.
   * `Record<PeriodKind, number>` is an object with a number for each kind: { week, month }.
   */
  longestStreak: Record<PeriodKind, number>;
  /** Whether any Track has ever earned a Streak Freeze. */
  earnedFreeze: boolean;
}

/** What the triggers are checked against. `evaluate` works these facts out from the job hunt. */
export interface AchievementFacts extends StreakRecords {
  /** The slugs of the NeetCode 150 problems checked off. A `ReadonlySet` is a Set that can't be changed. */
  solved: ReadonlySet<string>;
  milestones: readonly MilestoneStatus[];
  /** How many Events an Event Debrief confirmed the job seeker went to. */
  eventsAttended: number;
  /** How many Push-days the linked project repo has. */
  pushDays: number;
  /** How many Contacts are recorded. */
  contacts: number;
  /** How many of those Contacts are marked as having reached out to the job seeker. */
  contactsReachedOut: number;
  /** How many Conversations are logged. */
  conversations: number;
  applications: readonly Application[];
  /** Whether every weekly Commitment was met in the same ended week, at least once. */
  metEveryWeeklyCommitmentInOneWeek: boolean;
}

const NEETCODE_150_SIZE = NEETCODE_150.reduce((total, category) => total + category.problems.length, 0);

/** Halfway through the NeetCode 150: 75 of 150. */
const HALFWAY = NEETCODE_150_SIZE / 2;

/**
 * An Achievement and its trigger. `&` combines two types: this has every field of both.
 * `isEarned` is a function from the facts to whether the trigger holds.
 */
type Achievement = AchievementDefinition & { isEarned: (facts: AchievementFacts) => boolean };

/** Every Achievement, in the order the dashboard shows them. */
const ACHIEVEMENTS: readonly Achievement[] = [
  {
    id: "firstPush",
    name: "First Push",
    description: "Push a commit to your project repo.",
    track: "project",
    isEarned: (facts) => facts.pushDays >= 1,
  },
  {
    id: "mvpShipped",
    name: "MVP Shipped",
    description: "Hit your MVP Milestone.",
    track: "project",
    isEarned: (facts) => hitProjectMilestones(facts).some((m) => m.kind === "mvp"),
  },
  {
    id: "firstRealUser",
    name: "First Real User",
    description: "Hit your First User Milestone.",
    track: "project",
    isEarned: (facts) => hitProjectMilestones(facts).some((m) => m.kind === "firstUser"),
  },
  {
    id: "rightOnTime",
    name: "Right On Time",
    description: "Hit a Milestone by its original date, without ever rescheduling it.",
    track: "project",
    // A late hit doesn't count: once the date passes, the check-in offers a reschedule instead.
    isEarned: (facts) =>
      hitProjectMilestones(facts).some((m) => m.reschedules.length === 0 && m.hitOn! <= m.originalDate),
  },
  {
    id: "comeback",
    name: "Comeback",
    description: "Hit a Milestone after rescheduling it at least once.",
    track: "project",
    isEarned: (facts) => hitProjectMilestones(facts).some((m) => m.reschedules.length > 0),
  },
  {
    id: "showedUp",
    name: "Showed Up",
    description: "Go to your first Event, and say so in its Event Debrief.",
    track: "networking",
    isEarned: (facts) => facts.eventsAttended >= 1,
  },
  {
    id: "helloWorld",
    name: "Hello, World",
    description: "Record your first Contact.",
    track: "networking",
    isEarned: (facts) => facts.contacts >= 1,
  },
  {
    id: "inTheWild",
    name: "In The Wild",
    description: "Log your first Conversation outside an Event.",
    track: "networking",
    isEarned: (facts) => facts.conversations >= 1,
  },
  {
    id: "theyWroteBack",
    name: "They Wrote Back",
    description: "Hear back from a Contact: mark one as having reached out to you.",
    track: "networking",
    isEarned: (facts) => facts.contactsReachedOut >= 1,
  },
  regularAchievement(5),
  regularAchievement(10),
  regularAchievement(25),
  {
    id: "shotTaken",
    name: "Shot Taken",
    description: "Send your first Application.",
    track: "jobSearch",
    isEarned: (facts) => facts.applications.length >= 1,
  },
  volumeAchievement(10),
  volumeAchievement(25),
  volumeAchievement(50),
  volumeAchievement(100),
  {
    id: "warmIntro",
    name: "Warm Intro",
    description: "Send an Application with a Referral: a Contact who led you to it.",
    track: "jobSearch",
    isEarned: (facts) => facts.applications.some((a) => a.referralContactId !== null),
  },
  {
    id: "callback",
    name: "Callback",
    description: "Get an Application to Interviewing.",
    track: "jobSearch",
    // An Application that jumped straight to an Offer got a callback too. One that went on to be
    // Rejected has already earned this, since Achievements are recorded as soon as they're earned.
    isEarned: (facts) => facts.applications.some((a) => a.status === "interviewing" || a.status === "offer"),
  },
  {
    id: "thickSkin",
    name: "Thick Skin",
    description: "Have 10 Applications Rejected. Rejection is part of the process.",
    track: "jobSearch",
    isEarned: (facts) => facts.applications.filter((a) => a.status === "rejected").length >= 10,
  },
  {
    id: "offer",
    name: "Offer!",
    description: "Get an Application to Offer.",
    track: "jobSearch",
    isEarned: (facts) => facts.applications.some((a) => a.status === "offer"),
  },
  {
    id: "hired",
    name: "Hired",
    description: "Accept an Offer. The final Achievement.",
    track: "jobSearch",
    isEarned: (facts) => facts.applications.some((a) => a.status === "offer" && a.offerAccepted),
  },
  {
    id: "firstSolve",
    name: "First Solve",
    description: "Check off your first NeetCode 150 problem.",
    track: "interviewPrep",
    isEarned: (facts) => facts.solved.size >= 1,
  },
  // `(category): Achievement =>` names the type the arrow function returns, so TypeScript checks each one.
  ...NEETCODE_150.map(
    (category): Achievement => ({
      id: `categoryCleared:${slugify(category.name)}`,
      name: `Category Cleared: ${category.name}`,
      description: `Solve every ${category.name} problem in the NeetCode 150.`,
      track: "interviewPrep",
      isEarned: (facts) => category.problems.every((p) => facts.solved.has(p.slug)),
    }),
  ),
  {
    id: "halfwayThere",
    name: "Halfway There",
    description: `Solve ${HALFWAY} of the ${NEETCODE_150_SIZE} NeetCode 150 problems.`,
    track: "interviewPrep",
    isEarned: (facts) => facts.solved.size >= HALFWAY,
  },
  {
    id: "neetCode150",
    name: "NeetCode 150",
    description: `Solve all ${NEETCODE_150_SIZE} NeetCode 150 problems.`,
    track: "interviewPrep",
    isEarned: (facts) => facts.solved.size >= NEETCODE_150_SIZE,
  },
  streakAchievement("onFire", "On Fire", { week: 4, month: 2 }),
  streakAchievement("unstoppable", "Unstoppable", { week: 8, month: 4 }),
  streakAchievement("habitFormed", "Habit Formed", { week: 16, month: 6 }),
  {
    id: "insured",
    name: "Insured",
    description: "Earn your first Streak Freeze.",
    track: null,
    isEarned: (facts) => facts.earnedFreeze,
  },
  {
    id: "fullHouse",
    name: "Full House",
    description: "Meet every weekly Commitment in the same week, with at least two of them.",
    track: null,
    isEarned: (facts) => facts.metEveryWeeklyCommitmentInOneWeek,
  },
];

/** Regular (5), (10) or (25): earned for going to `needed` Events. */
function regularAchievement(needed: number): Achievement {
  return {
    id: `regular${needed}`,
    name: `Regular (${needed})`,
    description: `Go to ${needed} Events.`,
    track: "networking",
    isEarned: (facts) => facts.eventsAttended >= needed,
  };
}

/** Volume (10), (25), (50) or (100): earned for sending `needed` Applications, whatever came of them. */
function volumeAchievement(needed: number): Achievement {
  return {
    id: `volume${needed}`,
    name: `Volume (${needed})`,
    description: `Send ${needed} Applications.`,
    track: "jobSearch",
    isEarned: (facts) => facts.applications.length >= needed,
  };
}

/**
 * The MVP and First User Milestones that have been hit. The Pivot Checkpoint earns no Achievement:
 * reaching it means widening the search, which is a plan B, not a win to celebrate.
 */
function hitProjectMilestones(facts: AchievementFacts): readonly MilestoneStatus[] {
  return facts.milestones.filter((m) => m.kind !== "pivotCheckpoint" && m.hitOn !== null);
}

/**
 * A Streak Achievement, earned when any Track's Streak reaches `needed` Periods in a row.
 * Monthly Periods need fewer, so a monthly Commitment can earn it in a realistic time.
 */
function streakAchievement(id: string, name: string, needed: Record<PeriodKind, number>): Achievement {
  return {
    id,
    name,
    description: `Keep a Streak going for ${needed.week} weekly or ${needed.month} monthly Periods in a row.`,
    track: null,
    isEarned: (facts) => facts.longestStreak.week >= needed.week || facts.longestStreak.month >= needed.month,
  };
}

/**
 * Every Achievement and whether it's earned. One already in `recorded` keeps its date, even if
 * its trigger no longer holds (say a problem was unchecked). One whose trigger holds but isn't
 * recorded yet is newly earned at `now`.
 */
export function achievementStatuses(
  facts: AchievementFacts,
  recorded: EarnedAchievement[],
  now: Date,
): AchievementStatus[] {
  const recordedAt = new Map(recorded.map((a) => [a.id, a.earnedAt]));
  // `{ isEarned, ...definition }` takes `isEarned` out and gathers every other field into `definition`.
  return ACHIEVEMENTS.map(({ isEarned, ...definition }) => {
    const earnedBefore = recordedAt.get(definition.id);
    if (earnedBefore) return { ...definition, earnedAt: earnedBefore, isNew: false };
    if (isEarned(facts)) return { ...definition, earnedAt: now.toISOString(), isNew: true };
    return { ...definition, earnedAt: null, isNew: false };
  });
}

/** A category name as an id: "Heap / Priority Queue" becomes "heap-priority-queue". */
function slugify(name: string): string {
  return name
    .toLowerCase()
    .replaceAll("&", "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
