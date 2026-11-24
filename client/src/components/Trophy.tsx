import type { AchievementStatus } from "../../../core/achievements.ts";

/**
 * One Achievement on the trophy shelf: lit up with its date once earned, greyed out until then.
 * `unlocking` plays the unlock animation, for an Achievement earned while the dashboard is open.
 */
export function Trophy({ achievement, unlocking }: { achievement: AchievementStatus; unlocking: boolean }) {
  const { name, description, earnedAt } = achievement;
  const classes = ["trophy", earnedAt ? "earned" : "unearned", unlocking ? "unlocking" : ""];

  return (
    <li className={classes.join(" ")} title={description}>
      <span className="trophy-icon" aria-hidden="true">
        {earnedAt ? "🏆" : "🔒"}
      </span>
      <span className="trophy-name">{name}</span>
      <span className="trophy-detail">
        {earnedAt ? `Earned ${formatDate(earnedAt)}` : description}
      </span>
    </li>
  );
}

/** "2026-11-25T12:00:00.000Z" as "25 Nov 2026", in the browser's own time zone and language. */
function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}
