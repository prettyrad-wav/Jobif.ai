import type { SetStatus } from "../../../core/applications.ts";
import type { ListedApplication } from "../../../core/evaluate.ts";
import { ApplicationItem } from "./ApplicationItem.tsx";

/** The Application Track's Applications, most recently applied first. */
export function ApplicationsSection({
  applications,
  onSetStatus,
  onSetOfferAccepted,
}: {
  applications: ListedApplication[];
  onSetStatus: (application: ListedApplication, status: SetStatus) => void;
  onSetOfferAccepted: (application: ListedApplication, accepted: boolean) => void;
}) {
  return (
    <section className="jobs-section">
      <h2>Applications</h2>
      {applications.length > 0 ? (
        <ul className="jobs">
          {applications.map((application) => (
            <ApplicationItem
              key={application.id}
              application={application}
              onSetStatus={(status) => onSetStatus(application, status)}
              onSetOfferAccepted={(accepted) => onSetOfferAccepted(application, accepted)}
            />
          ))}
        </ul>
      ) : (
        <p className="hint">No Applications yet. Hit "Applied" on a Job Lead once you've sent it.</p>
      )}
    </section>
  );
}
