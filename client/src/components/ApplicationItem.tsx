import { SET_STATUSES, type ApplicationStatus, type SetStatus } from "../../../core/applications.ts";
import type { ListedApplication, ListedContact } from "../../../core/evaluate.ts";
import { formatDate } from "../dates.ts";
import { JobTitle } from "./JobTitle.tsx";

const STATUS_NAMES: Record<ApplicationStatus, string> = {
  applied: "Applied",
  interviewing: "Interviewing",
  offer: "Offer",
  rejected: "Rejected",
  noResponse: "No Response",
};

/**
 * One Application: what and when, and its status. Picking a status, even the same one again,
 * restarts the 30 days before No Response. An Offer can be marked accepted, and any Contact can be
 * named as its Referral.
 */
export function ApplicationItem({
  application,
  contacts,
  onSetStatus,
  onSetOfferAccepted,
  onSetReferral,
}: {
  application: ListedApplication;
  contacts: ListedContact[];
  onSetStatus: (status: SetStatus) => void;
  onSetOfferAccepted: (accepted: boolean) => void;
  onSetReferral: (contactId: string | null) => void;
}) {
  const { company, role, url, appliedOn, status, referral } = application;

  return (
    <li className={`job ${status}`}>
      <div className="job-details">
        <JobTitle role={role} company={company} url={url} />
        <span>Applied {formatDate(appliedOn)}</span>
        {referral && <span>Referred by {referral.name}</span>}
      </div>
      <span className="job-actions">
        <label>
          Status{" "}
          {/* No Response is calculated, so it's shown but can't be picked. `as SetStatus` is safe because of that. */}
          <select value={status} onChange={(e) => onSetStatus(e.target.value as SetStatus)}>
            {SET_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_NAMES[s]}
              </option>
            ))}
            <option value="noResponse" disabled>
              {STATUS_NAMES.noResponse}
            </option>
          </select>
        </label>
        {contacts.length > 0 && (
          <label>
            Referral{" "}
            <select value={referral?.id ?? ""} onChange={(e) => onSetReferral(e.target.value || null)}>
              <option value="">None</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {status === "offer" && (
          <label>
            <input
              type="checkbox"
              checked={application.offerAccepted}
              onChange={(e) => onSetOfferAccepted(e.target.checked)}
            />{" "}
            Accepted
          </label>
        )}
      </span>
    </li>
  );
}
