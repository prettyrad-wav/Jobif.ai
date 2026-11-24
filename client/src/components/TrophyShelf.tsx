import { useEffect, useState } from "react";
import type { AchievementStatus } from "../../../core/achievements.ts";
import { TRACK_NAMES } from "../../../core/tracks.ts";
import { Trophy } from "./Trophy.tsx";

/**
 * Every Achievement, earned and unearned, grouped by Track with the Streak ones last.
 * Newly earned ones play the unlock animation and are announced.
 */
export function TrophyShelf({ achievements }: { achievements: AchievementStatus[] }) {
  // The server reports an Achievement as new in one answer only. Later answers (the next check-off,
  // or React running the first fetch twice in development) say it isn't new any more, so the ids
  // seen as new are remembered here, and the animation isn't cut off by the next redraw.
  // `useState<ReadonlySet<string>>` says the state is a Set of ids, which is replaced rather than changed.
  const [unlocking, setUnlocking] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    const newIds = achievements.filter((a) => a.isNew).map((a) => a.id);
    if (newIds.length > 0) setUnlocking((ids) => new Set([...ids, ...newIds]));
  }, [achievements]);

  const earnedCount = achievements.filter((a) => a.earnedAt !== null).length;
  const justUnlocked = achievements.filter((a) => unlocking.has(a.id));
  // `Map<string, AchievementStatus[]>` maps each group's name to its Achievements. A Map keeps
  // the order groups are first seen in, which is the order core lists them.
  const groups = new Map<string, AchievementStatus[]>();
  for (const achievement of achievements) {
    const group = achievement.track ? TRACK_NAMES[achievement.track] : "Streaks";
    groups.set(group, [...(groups.get(group) ?? []), achievement]);
  }

  return (
    <section className="trophy-shelf">
      <h2>
        Trophy shelf · {earnedCount}/{achievements.length} earned
      </h2>
      {/* role="status" makes screen readers announce the unlock when this text changes. */}
      <p className="unlocked-banner" role="status">
        {justUnlocked.length > 0 && `🎉 Achievement unlocked: ${justUnlocked.map((a) => a.name).join(", ")}!`}
      </p>
      {[...groups].map(([group, members]) => (
        <div key={group} className="trophy-group">
          <h3>{group}</h3>
          <ul className="trophies">
            {members.map((achievement) => (
              <Trophy key={achievement.id} achievement={achievement} unlocking={unlocking.has(achievement.id)} />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
