import type { RemotePreference } from "../../../core/onboarding.ts";

const REMOTE_PREFERENCES: { value: RemotePreference; label: string }[] = [
  { value: "any", label: "Open to anything" },
  { value: "onsite", label: "On-site" },
  { value: "hybrid", label: "Hybrid" },
  { value: "remote", label: "Remote only" },
];

/** The location as typed. The radius stays a string until it's sent, so the box can be cleared while typing. */
export interface LocationAnswers {
  place: string;
  searchRadiusMiles: string;
  remotePreference: RemotePreference;
}

/** Where Discovery searches: city or area, search radius and remote preference. Used by onboarding and Settings. */
export function LocationFields({
  value,
  onChange,
}: {
  value: LocationAnswers;
  onChange: (value: LocationAnswers) => void;
}) {
  return (
    <>
      <div className="field">
        <label>
          City or area{" "}
          <input
            type="text"
            placeholder="Tampa, FL"
            value={value.place}
            onChange={(e) => onChange({ ...value, place: e.target.value })}
          />
        </label>
      </div>
      <div className="field">
        <label>
          Search radius{" "}
          <input
            type="number"
            min={1}
            max={500}
            step={1}
            value={value.searchRadiusMiles}
            onChange={(e) => onChange({ ...value, searchRadiusMiles: e.target.value })}
          />{" "}
          miles
        </label>
      </div>
      <div className="field">
        <label>
          Remote preference{" "}
          <select
            value={value.remotePreference}
            onChange={(e) => onChange({ ...value, remotePreference: e.target.value as RemotePreference })}
          >
            {REMOTE_PREFERENCES.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
    </>
  );
}
