/** The optional Pivot Checkpoint date, with quick picks across the typical 6–18 months. */
export function PivotCheckpointField({ value, onChange }: { value: string; onChange: (date: string) => void }) {
  return (
    <div className="field">
      <label>
        Pivot Checkpoint <span className="optional">(optional)</span>{" "}
        <input type="date" value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
      <p className="hint">
        If you haven't landed a junior dev role by this date, you widen your search to adjacent roles such as QA, support
        engineering or technical writing. Deciding now means you won't have to decide on a bad day. Most job seekers pick
        6–18 months from now.
      </p>
      <p className="quick-picks">
        {[6, 12, 18].map((months) => (
          <button key={months} type="button" onClick={() => onChange(monthsFromToday(months))}>
            {months} months
          </button>
        ))}
        {value && (
          <button type="button" onClick={() => onChange("")}>
            Clear
          </button>
        )}
      </p>
    </div>
  );
}

/** The local date `months` from today, as "YYYY-MM-DD" for a date input. */
function monthsFromToday(months: number): string {
  const date = new Date();
  date.setMonth(date.getMonth() + months);
  // Build the string from local parts: toISOString() would use UTC and could land on the wrong day.
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
