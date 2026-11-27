import { useEffect, useState } from "react";
import type { SettingsView } from "../../../core/settings.ts";
import { errorMessages, getSettings } from "../api.ts";
import { FormErrors } from "../components/FormErrors.tsx";
import { GitHubTokenSettings } from "../components/GitHubTokenSettings.tsx";
import { LocationSettings } from "../components/LocationSettings.tsx";
import { ProjectRepoSettings } from "../components/ProjectRepoSettings.tsx";

/**
 * The onboarding answers that change over time. Each section saves on its own.
 * Milestone dates aren't here: they change by rescheduling, so their history is kept.
 */
export function SettingsPage() {
  const [settings, setSettings] = useState<SettingsView | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  useEffect(() => {
    // An effect can't be async itself, so it starts an async function and doesn't wait for it.
    async function load() {
      try {
        setSettings(await getSettings());
      } catch (error) {
        setErrors(errorMessages(error));
      }
    }
    void load();
  }, []);

  return (
    <div className="settings">
      <h2>Settings</h2>
      <FormErrors errors={errors} />
      {!settings && errors.length === 0 && <p>Loading…</p>}
      {settings && (
        <>
          <ProjectRepoSettings projectRepo={settings.projectRepo} onSaved={setSettings} />
          <GitHubTokenSettings githubToken={settings.githubToken} onSaved={setSettings} />
          <LocationSettings location={settings.location} onSaved={setSettings} />
        </>
      )}
    </div>
  );
}
