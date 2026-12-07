import type { JobLead } from "../../../core/applications.ts";
import type { DiscoveryStatus } from "../../../core/discovery.ts";
import type { Evaluation } from "../../../core/evaluate.ts";
import { AddJobLeadForm } from "./AddJobLeadForm.tsx";
import { DiscoveryPanel } from "./DiscoveryPanel.tsx";
import { JobTitle } from "./JobTitle.tsx";

/**
 * Job Leads not applied to yet, with a button to find more. "Applied" turns one into an Application
 * dated today. `onDiscovered` reloads the dashboard once the job seeker's agent has found more.
 */
export function JobLeadsSection({
  jobLeads,
  discovery,
  onApplied,
  onSaved,
  onDiscovered,
}: {
  jobLeads: JobLead[];
  discovery: DiscoveryStatus;
  onApplied: (jobLead: JobLead) => void;
  onSaved: (evaluation: Evaluation) => void;
  onDiscovered: () => void;
}) {
  return (
    <section className="jobs-section">
      <h2>Job Leads</h2>
      <DiscoveryPanel
        kind="jobs"
        buttonLabel="Find jobs"
        runningLabel="Finding jobs…"
        noun="jobs"
        slashCommand="/find-jobs"
        lastRun={discovery}
        onFinished={onDiscovered}
      />
      {jobLeads.length > 0 ? (
        <ul className="jobs">
          {jobLeads.map((lead) => (
            <li key={lead.id} className="job">
              <div className="job-details">
                <JobTitle role={lead.role} company={lead.company} url={lead.url} />
              </div>
              <button type="button" onClick={() => onApplied(lead)}>
                Applied
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="hint">No Job Leads yet. Find some, or add a job you're applying to below, then hit "Applied".</p>
      )}
      <AddJobLeadForm onSaved={onSaved} />
    </section>
  );
}
