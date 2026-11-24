import { useState, type FormEvent } from "react";
import type { Evaluation } from "../../../core/evaluate.ts";
import type { RemotePreference } from "../../../core/onboarding.ts";
import type { PeriodKind } from "../../../core/period.ts";
import { TRACK_NAMES, TRACKS, type Track } from "../../../core/tracks.ts";
import { ApiError, completeOnboarding } from "../api.ts";
import { CommitmentInputs } from "../components/CommitmentInputs.tsx";
import { GitHubTokenHelp } from "../components/GitHubTokenHelp.tsx";
import { PivotCheckpointField } from "../components/PivotCheckpointField.tsx";
import { ProjectTips } from "../components/ProjectTips.tsx";

/** Starting Commitments: small enough to keep up in a busy week. */
const DEFAULT_COMMITMENTS: Record<Track, { target: string; period: PeriodKind }> = {
  project: { target: "4", period: "week" },
  networking: { target: "2", period: "month" },
  application: { target: "5", period: "week" },
  interviewPrep: { target: "5", period: "week" },
};

const REMOTE_PREFERENCES: { value: RemotePreference; label: string }[] = [
  { value: "any", label: "Open to anything" },
  { value: "onsite", label: "On-site" },
  { value: "hybrid", label: "Hybrid" },
  { value: "remote", label: "Remote only" },
];

/**
 * The first-run form. The server checks every answer; this page shows what it reports.
 * Commitments start from any already saved (a job hunt begun before onboarding existed), else the defaults.
 */
export function OnboardingPage({
  evaluation,
  onDone,
}: {
  evaluation: Evaluation;
  onDone: (evaluation: Evaluation) => void;
}) {
  const [hasProject, setHasProject] = useState(true);
  const [projectRepo, setProjectRepo] = useState("");
  const [githubToken, setGithubToken] = useState("");
  const [mvp, setMvp] = useState("");
  const [firstUser, setFirstUser] = useState("");
  const [pivotCheckpoint, setPivotCheckpoint] = useState("");
  // The function form of useState runs once, on the first render, to work out the starting value.
  const [commitments, setCommitments] = useState(() => {
    const starting = { ...DEFAULT_COMMITMENTS };
    for (const { track, commitment, upcomingCommitment } of evaluation.tracks) {
      // The latest saved Commitment: a change waiting for the next Period, otherwise the current one.
      const latest = upcomingCommitment ?? commitment;
      if (latest) starting[track] = { target: String(latest.target), period: latest.period };
    }
    return starting;
  });
  const [place, setPlace] = useState("");
  const [searchRadiusMiles, setSearchRadiusMiles] = useState("25");
  const [remotePreference, setRemotePreference] = useState<RemotePreference>("any");
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const evaluation = await completeOnboarding({
        projectRepo: hasProject ? projectRepo : null,
        githubToken: hasProject ? githubToken : null,
        milestones: { mvp, firstUser, pivotCheckpoint: pivotCheckpoint || null },
        commitments: TRACKS.map((track) => ({
          track,
          target: Number(commitments[track].target),
          period: commitments[track].period,
        })),
        location: { place, searchRadiusMiles: Number(searchRadiusMiles), remotePreference },
      });
      onDone(evaluation);
    } catch (error) {
      setErrors(error instanceof ApiError && error.errors.length > 0 ? error.errors : [String(error)]);
      setSaving(false);
    }
  }

  return (
    <form className="onboarding" onSubmit={submit}>
      <h2>Welcome! Let's set up your job hunt</h2>
      <p>This takes about five minutes. You can change your Commitments later from the dashboard.</p>

      <fieldset>
        <legend>1. Your project</legend>
        <p>Your real project is the heart of the Project Track. Your commits to it become Push-days.</p>
        <label className="checkbox">
          <input type="checkbox" checked={!hasProject} onChange={(e) => setHasProject(!e.target.checked)} /> I don't
          have a project yet
        </label>
        {hasProject ? (
          <>
            <div className="field">
              <label>
                GitHub repo{" "}
                <input
                  type="text"
                  placeholder="owner/name"
                  value={projectRepo}
                  onChange={(e) => setProjectRepo(e.target.value)}
                />
              </label>
            </div>
            <GitHubTokenHelp />
            <div className="field">
              <label>
                GitHub token <span className="optional">(optional)</span>{" "}
                <input
                  type="password"
                  autoComplete="off"
                  placeholder="github_pat_…"
                  value={githubToken}
                  onChange={(e) => setGithubToken(e.target.value)}
                />
              </label>
            </div>
          </>
        ) : (
          <ProjectTips />
        )}
      </fieldset>

      <fieldset>
        <legend>2. Project Milestones</legend>
        <div className="field">
          <label>
            MVP Milestone: a minimum version working by{" "}
            <input type="date" value={mvp} onChange={(e) => setMvp(e.target.value)} />
          </label>
        </div>
        <div className="field">
          <label>
            First User Milestone: a real person outside you using it by{" "}
            <input type="date" value={firstUser} onChange={(e) => setFirstUser(e.target.value)} />
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>3. Commitments</legend>
        <p>How much will you do on each Track? Pick targets you can keep up on a bad week.</p>
        {TRACKS.map((track) => (
          <div className="field" key={track}>
            <span className="track-name">{TRACK_NAMES[track]}</span>{" "}
            <CommitmentInputs
              track={track}
              target={commitments[track].target}
              period={commitments[track].period}
              onChange={(target, period) => setCommitments({ ...commitments, [track]: { target, period } })}
            />
          </div>
        ))}
      </fieldset>

      <fieldset>
        <legend>4. Where you're looking</legend>
        <p>Discovery uses this to find Events and Job Leads near you.</p>
        <div className="field">
          <label>
            City or area{" "}
            <input type="text" placeholder="Tampa, FL" value={place} onChange={(e) => setPlace(e.target.value)} />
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
              value={searchRadiusMiles}
              onChange={(e) => setSearchRadiusMiles(e.target.value)}
            />{" "}
            miles
          </label>
        </div>
        <div className="field">
          <label>
            Remote preference{" "}
            <select
              value={remotePreference}
              onChange={(e) => setRemotePreference(e.target.value as RemotePreference)}
            >
              {REMOTE_PREFERENCES.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend>5. Pivot Checkpoint</legend>
        <PivotCheckpointField value={pivotCheckpoint} onChange={setPivotCheckpoint} />
      </fieldset>

      {errors.length > 0 && (
        <ul className="error" role="alert">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}
      <button type="submit" className="primary" disabled={saving}>
        {saving ? "Saving…" : "Start my job hunt"}
      </button>
    </form>
  );
}
