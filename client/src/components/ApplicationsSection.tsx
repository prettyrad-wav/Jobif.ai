import type { SetStatus } from "../../../core/applications.ts";
import type { ListedApplication, ListedContact } from "../../../core/evaluate.ts";
import { ApplicationItem } from "./ApplicationItem.tsx";

/** The Application Track's Applications, most recently applied first. */
export function ApplicationsSection({
  applications,
  contacts,
  onSetStatus,
  onSetOfferAccepted,
  onSetReferral,
}: {
  applications: ListedApplication[];
  /** Who can be picked as an Application's Referral. */
  contacts: ListedContact[];
  onSetStatus: (application: ListedApplication, status: SetStatus) => void;
  onSetOfferAccepted: (application: ListedApplication, accepted: boolean) => void;
  onSetReferral: (application: ListedApplication, contactId: string | null) => void;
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
              contacts={contacts}
              onSetStatus={(status) => onSetStatus(application, status)}
              onSetOfferAccepted={(accepted) => onSetOfferAccepted(application, accepted)}
              onSetReferral={(contactId) => onSetReferral(application, contactId)}
            />
          ))}
        </ul>
      ) : (
        <p className="hint">No Applications yet. Hit "Applied" on a Job Lead once you've sent it.</p>
      )}
    </section>
  );
}
