import { useState, type FormEvent } from "react";
import type { Location } from "../../../core/onboarding.ts";
import type { SettingsView } from "../../../core/settings.ts";
import { changeLocation } from "../api.ts";
import { useSettingsRequest } from "../hooks/useSettingsRequest.ts";
import { FormErrors } from "./FormErrors.tsx";
import { LocationFields, type LocationAnswers } from "./LocationFields.tsx";

/** Change where Discovery searches, for a job seeker who has moved or wants a wider net. */
export function LocationSettings({
  location,
  onSaved,
}: {
  location: Location | null;
  onSaved: (settings: SettingsView) => void;
}) {
  const [value, setValue] = useState<LocationAnswers>({
    place: location?.place ?? "",
    searchRadiusMiles: String(location?.searchRadiusMiles ?? 25),
    remotePreference: location?.remotePreference ?? "any",
  });
  const { errors, saving, saved, run } = useSettingsRequest(onSaved);

  function save(e: FormEvent) {
    e.preventDefault();
    void run(() => changeLocation({ ...value, searchRadiusMiles: Number(value.searchRadiusMiles) }));
  }

  return (
    <form onSubmit={save}>
      <fieldset>
        <legend>Where you're looking</legend>
        <p>Discovery uses this to find Events and Job Leads near you.</p>
        <LocationFields value={value} onChange={setValue} />
        <div className="actions">
          <button type="submit" className="primary" disabled={saving}>
            Save location
          </button>
          {saved && <span className="saved">Saved</span>}
        </div>
        <FormErrors errors={errors} />
      </fieldset>
    </form>
  );
}
