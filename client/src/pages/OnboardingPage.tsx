import { useState, type FormEvent } from "react";
import { FIXED_PERIODS } from "../../../core/commitments.ts";
import type { Evaluation } from "../../../core/evaluate.ts";
import type { PeriodKind } from "../../../core/period.ts";
import { TRACK_NAMES, TRACKS, type Track } from "../../../core/tracks.ts";
import { completeOnboarding, errorMessages } from "../api.ts";
import { CommitmentInputs } from "../components/CommitmentInputs.tsx";
import { FormErrors } from "../components/FormErrors.tsx";
import { GitHubTokenHelp } from "../components/GitHubTokenHelp.tsx";
import { LocationFields, type LocationAnswers } from "../components/LocationFields.tsx";
import { PivotCheckpointField } from "../components/PivotCheckpointField.tsx";
import { ProjectTips } from "../components/ProjectTips.tsx";

/** Starting Commitments: small enough to keep up in a busy week. */
const DEFAULT_COMMITMENTS: Record<Track, { target: string; period: PeriodKind }> = {
  project: { target: "4", period: "week" },
  networking: { target: "2", period: "month" },
  application: { target: "5", period: "week" },
  interviewPrep: { target: "5", period: "week" },
};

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
      if (latest) starting[track] = { target: String(latest.target), period: FIXED_PERIODS[track] ?? latest.period };
    }
    return starting;
  });
  const [location, setLocation] = useState<LocationAnswers>({
    place: "",
    searchRadiusMiles: "25",
    remotePreference: "any",
  });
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
        location: { ...location, searchRadiusMiles: Number(location.searchRadiusMiles) },
      });
      onDone(evaluation);
    } catch (error) {
      setErrors(errorMessages(error));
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
          <>
            <ProjectTips />
            <p className="hint">You can still set target dates now, for the project you're about to pick.</p>
          </>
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
        <LocationFields value={location} onChange={setLocation} />
      </fieldset>

      <fieldset>
        <legend>5. Pivot Checkpoint</legend>
        <PivotCheckpointField value={pivotCheckpoint} onChange={setPivotCheckpoint} />
      </fieldset>

      <FormErrors errors={errors} />
      <button type="submit" className="primary" disabled={saving}>
        {saving ? "Saving…" : "Start my job hunt"}
      </button>
    </form>
  );
}
