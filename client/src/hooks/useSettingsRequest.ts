import { useState } from "react";
import type { SettingsView } from "../../../core/settings.ts";
import { errorMessages } from "../api.ts";

/**
 * What each Settings section shares: run a request from api.ts, then hand the saved settings
 * back up, or keep the server's error messages to show. A "hook" is a function that uses
 * React state, so components can share stateful logic without sharing markup.
 */
export function useSettingsRequest(onSaved: (settings: SettingsView) => void) {
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  /** Runs `request`, and resolves to the saved settings, or null if the server refused it. */
  async function run(request: () => Promise<SettingsView>): Promise<SettingsView | null> {
    setSaving(true);
    setSaved(false);
    try {
      const settings = await request();
      onSaved(settings);
      setErrors([]);
      setSaved(true);
      return settings;
    } catch (error) {
      setErrors(errorMessages(error));
      return null;
    } finally {
      setSaving(false);
    }
  }

  return { errors, saving, saved, run };
}
