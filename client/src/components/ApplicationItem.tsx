import { SET_STATUSES, type ApplicationStatus, type SetStatus } from "../../../core/applications.ts";
import type { ListedApplication } from "../../../core/evaluate.ts";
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
 * restarts the 30 days before No Response. An Offer can be marked accepted.
 */
export function ApplicationItem({
  application,
  onSetStatus,
  onSetOfferAccepted,
}: {
  application: ListedApplication;
  onSetStatus: (status: SetStatus) => void;
  onSetOfferAccepted: (accepted: boolean) => void;
}) {
  const { company, role, url, appliedOn, status } = application;

  return (
    <li className={`job ${status}`}>
      <div className="job-details">
        <JobTitle role={role} company={company} url={url} />
        <span>Applied {formatDate(appliedOn)}</span>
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
