import type { Streak } from "../../../core/evaluate.ts";
import { MAX_FREEZES } from "../../../core/evaluate.ts";

/** The Streak as a flame with its count, and one snowflake per banked Streak Freeze. */
export function StreakFlame({ streak }: { streak: Streak }) {
  const lit = streak.count > 0;
  const periods = streak.count === 1 ? "Period" : "Periods";

  return (
    <div className="streak">
      <span className={lit ? "flame" : "flame unlit"} title={`Streak: ${streak.count} ${periods} in a row`}>
        <span aria-hidden="true">🔥</span> {streak.count}
      </span>
      <span className="freezes" title={`${streak.freezes} of ${MAX_FREEZES} Streak Freezes banked`}>
        {/* `Array.from({ length: n })` makes an array of n empty slots to draw one icon per Freeze. */}
        {Array.from({ length: MAX_FREEZES }, (_, i) => (
          <span key={i} className={i < streak.freezes ? "freeze" : "freeze empty"} aria-hidden="true">
            ❄️
          </span>
        ))}
        <span className="visually-hidden">{streak.freezes} Streak Freezes banked</span>
      </span>
    </div>
  );
}
