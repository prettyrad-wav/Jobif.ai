import { useState, type FormEvent } from "react";
import type { SettingsView } from "../../../core/settings.ts";
import { removeGitHubToken, replaceGitHubToken } from "../api.ts";
import { useSettingsRequest } from "../hooks/useSettingsRequest.ts";
import { FormErrors } from "./FormErrors.tsx";
import { GitHubTokenHelp } from "./GitHubTokenHelp.tsx";

/** Replace an expired GitHub token, or remove it. The saved token is only ever shown by its last few characters. */
export function GitHubTokenSettings({
  githubToken,
  onSaved,
}: {
  // `SettingsView["githubToken"]` is the type of that one field, like looking a key up on an object.
  githubToken: SettingsView["githubToken"];
  onSaved: (settings: SettingsView) => void;
}) {
  const [value, setValue] = useState("");
  const { errors, saving, saved, run } = useSettingsRequest(onSaved);

  async function replace(e: FormEvent) {
    e.preventDefault();
    // Clear the box once it's saved, so the token isn't left sitting on screen.
    if (await run(() => replaceGitHubToken(value))) setValue("");
  }

  return (
    <form onSubmit={(e) => void replace(e)}>
      <fieldset>
        <legend>GitHub token</legend>
        <p>
          {githubToken === null
            ? "No token is saved."
            : githubToken.endsWith
              ? `A token ending in …${githubToken.endsWith} is saved.`
              : "A token is saved."}
        </p>
        <GitHubTokenHelp />
        <div className="field">
          <label>
            {githubToken ? "New token" : "Token"}{" "}
            <input
              type="password"
              autoComplete="off"
              placeholder="github_pat_…"
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </label>
        </div>
        <div className="actions">
          <button type="submit" className="primary" disabled={saving}>
            {githubToken ? "Replace token" : "Save token"}
          </button>
          {githubToken && (
            <button type="button" onClick={() => void run(removeGitHubToken)} disabled={saving}>
              Remove token
            </button>
          )}
          {saved && <span className="saved">Saved</span>}
        </div>
        <FormErrors errors={errors} />
      </fieldset>
    </form>
  );
}
