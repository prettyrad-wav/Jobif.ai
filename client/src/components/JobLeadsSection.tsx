import type { JobLead } from "../../../core/applications.ts";
import type { Evaluation } from "../../../core/evaluate.ts";
import { AddJobLeadForm } from "./AddJobLeadForm.tsx";
import { JobTitle } from "./JobTitle.tsx";

/** Job Leads not applied to yet. "Applied" turns one into an Application dated today. */
export function JobLeadsSection({
  jobLeads,
  onApplied,
  onSaved,
}: {
  jobLeads: JobLead[];
  onApplied: (jobLead: JobLead) => void;
  onSaved: (evaluation: Evaluation) => void;
}) {
  return (
    <section className="jobs-section">
      <h2>Job Leads</h2>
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
        <p className="hint">No Job Leads yet. Add a job you're applying to below, then hit "Applied".</p>
      )}
      <AddJobLeadForm onSaved={onSaved} />
    </section>
  );
}
