import type { Nudge } from "../../../core/nudges.ts";

/** Today's Nudges, the same ones the daily desktop notification leads with. Hidden when there are none. */
export function ThisWeekPanel({ nudges }: { nudges: Nudge[] }) {
  if (nudges.length === 0) return null;

  return (
    <section className="this-week">
      <h2>This week</h2>
      {nudges.map((nudge) => (
        <div key={`${nudge.kind}:${nudge.track}`} className="nudge">
          {nudge.message.split("\n").map((line, i) =>
            line.startsWith("- ") ? (
              <p key={i} className="nudge-item">
                {withBold(line.slice(2))}
              </p>
            ) : (
              line && (
                <p key={i}>
                  {withBold(line)}
                </p>
              )
            ),
          )}
        </div>
      ))}
    </section>
  );
}

/** A Nudge line with its **bold** parts, the only Markdown Nudges use. */
function withBold(text: string) {
  // Splitting on the bold markers puts the bold parts at the odd positions.
  return text.split("**").map((part, i) => (i % 2 === 1 ? <strong key={i}>{part}</strong> : part));
}
