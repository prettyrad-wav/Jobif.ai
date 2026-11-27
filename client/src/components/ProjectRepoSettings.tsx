import { useState, type FormEvent } from "react";
import type { RepoRef } from "../../../core/onboarding.ts";
import type { SettingsView } from "../../../core/settings.ts";
import { linkProjectRepo, unlinkProjectRepo } from "../api.ts";
import { useSettingsRequest } from "../hooks/useSettingsRequest.ts";
import { FormErrors } from "./FormErrors.tsx";
import { ProjectTips } from "./ProjectTips.tsx";

/** Link, change or unlink the project repo whose commits become Push-days. */
export function ProjectRepoSettings({
  projectRepo,
  onSaved,
}: {
  projectRepo: RepoRef | null;
  onSaved: (settings: SettingsView) => void;
}) {
  const [value, setValue] = useState(projectRepo ? repoName(projectRepo) : "");
  const { errors, saving, saved, run } = useSettingsRequest(onSaved);

  async function link(e: FormEvent) {
    e.preventDefault();
    const settings = await run(() => linkProjectRepo(value));
    // A pasted URL is saved as owner/name, so show it the way it was saved.
    if (settings?.projectRepo) setValue(repoName(settings.projectRepo));
  }

  async function unlink() {
    if (await run(unlinkProjectRepo)) setValue("");
  }

  return (
    <form onSubmit={(e) => void link(e)}>
      <fieldset>
        <legend>Project repo</legend>
        {projectRepo ? (
          <p>
            Linked to{" "}
            <a href={`https://github.com/${repoName(projectRepo)}`} target="_blank" rel="noreferrer">
              {repoName(projectRepo)} ↗
            </a>
            . Your commits to it become Push-days.
          </p>
        ) : (
          <p>No project repo is linked yet. Link one when you start your real project.</p>
        )}
        <div className="field">
          <label>
            GitHub repo{" "}
            <input type="text" placeholder="owner/name" value={value} onChange={(e) => setValue(e.target.value)} />
          </label>
        </div>
        <div className="actions">
          <button type="submit" className="primary" disabled={saving}>
            {projectRepo ? "Change repo" : "Link repo"}
          </button>
          {projectRepo && (
            <button type="button" onClick={() => void unlink()} disabled={saving}>
              Unlink
            </button>
          )}
          {saved && <span className="saved">Saved</span>}
        </div>
        <FormErrors errors={errors} />
        {!projectRepo && <ProjectTips />}
      </fieldset>
    </form>
  );
}

/** "owner/name", the way GitHub writes a repo. */
function repoName({ owner, name }: RepoRef): string {
  return `${owner}/${name}`;
}
