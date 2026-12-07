import type { JobLead, SetStatus } from "../../../core/applications.ts";
import type { CommitmentChange } from "../../../core/commitments.ts";
import type { Contact } from "../../../core/contacts.ts";
import type { ChecklistProblem, ListedApplication, ListedEvent } from "../../../core/evaluate.ts";
import {
  applyToJobLead,
  changeCommitment,
  checkOffProblem,
  deleteContact,
  getEvaluation,
  hitMilestone,
  rescheduleMilestone,
  setApplicationStatus,
  setGoing,
  setOfferAccepted,
  setReachedOut,
  setReferral,
  uncheckProblem,
} from "../api.ts";
import { ApplicationsSection } from "../components/ApplicationsSection.tsx";
import { Blind75Checklist } from "../components/Blind75Checklist.tsx";
import { ContactsSection } from "../components/ContactsSection.tsx";
import { ConversationsSection } from "../components/ConversationsSection.tsx";
import { EventDebriefForm } from "../components/EventDebriefForm.tsx";
import { EventsSection } from "../components/EventsSection.tsx";
import { JobLeadsSection } from "../components/JobLeadsSection.tsx";
import { MilestoneList } from "../components/MilestoneList.tsx";
import { ThisWeekPanel } from "../components/ThisWeekPanel.tsx";
import { TrackCard } from "../components/TrackCard.tsx";
import { TrophyShelf } from "../components/TrophyShelf.tsx";
import { useJobHunt } from "../hooks/useJobHunt.ts";

/**
 * The Milestones, the Track cards, Events, Contacts, Conversations, Job Leads and Applications, the trophy shelf and the Blind 75 checklist, or a pending
 * Event Debrief, which blocks everything else until it's filled in. `update` runs a request and
 * redraws from the answer; `show` redraws from an answer a form already got.
 */
export function DashboardPage() {
  const { evaluation, update, show } = useJobHunt();

  function toggleProblem(problem: ChecklistProblem) {
    void update(() => (problem.solvedAt ? uncheckProblem(problem.slug) : checkOffProblem(problem.slug)));
  }

  function saveCommitment(change: CommitmentChange) {
    void update(() => changeCommitment(change));
  }

  function changeGoing(event: ListedEvent, going: boolean) {
    void update(() => setGoing(event.id, going));
  }

  function changeReachedOut(contact: Contact, reachedOut: boolean) {
    void update(() => setReachedOut(contact.id, reachedOut));
  }

  function removeContact(contact: Contact) {
    void update(() => deleteContact(contact.id));
  }

  function applyTo(jobLead: JobLead) {
    void update(() => applyToJobLead(jobLead.id));
  }

  function changeStatus(application: ListedApplication, status: SetStatus) {
    void update(() => setApplicationStatus(application.id, status));
  }

  function changeOfferAccepted(application: ListedApplication, accepted: boolean) {
    void update(() => setOfferAccepted(application.id, accepted));
  }

  function changeReferral(application: ListedApplication, contactId: string | null) {
    void update(() => setReferral(application.id, contactId));
  }

  const [pending] = evaluation.pendingDebriefs;
  if (pending) {
    return (
      <EventDebriefForm
        // A new key for each Event starts the form empty again for the next pending Debrief.
        key={pending.id}
        event={pending}
        waiting={evaluation.pendingDebriefs.length}
        onSaved={show}
      />
    );
  }

  return (
    <>
      <ThisWeekPanel nudges={evaluation.nudges} />
      <MilestoneList
        milestones={evaluation.milestones}
        today={evaluation.today}
        onHit={(kind) => void update(() => hitMilestone(kind))}
        onReschedule={(kind, date, note) => void update(() => rescheduleMilestone(kind, date, note))}
      />
      <section className="tracks">
        {evaluation.tracks.map((summary) => (
          <TrackCard
            key={summary.track}
            summary={summary}
            problem={summary.track === "project" ? evaluation.pushDaysProblem : null}
            onSaveCommitment={saveCommitment}
          />
        ))}
      </section>
      <EventsSection
        events={evaluation.events}
        discovery={evaluation.eventDiscovery}
        onChangeGoing={changeGoing}
        onSaved={show}
        onDiscovered={() => void update(getEvaluation)}
      />
      <ConversationsSection
        conversations={evaluation.conversations}
        contacts={evaluation.contacts}
        today={evaluation.today}
        onSaved={show}
      />
      <ContactsSection
        contacts={evaluation.contacts}
        onChangeReachedOut={changeReachedOut}
        onDelete={removeContact}
        onSaved={show}
      />
      <JobLeadsSection
        jobLeads={evaluation.jobLeads}
        discovery={evaluation.jobDiscovery}
        onApplied={applyTo}
        onSaved={show}
        onDiscovered={() => void update(getEvaluation)}
      />
      <ApplicationsSection
        applications={evaluation.applications}
        contacts={evaluation.contacts}
        onSetStatus={changeStatus}
        onSetOfferAccepted={changeOfferAccepted}
        onSetReferral={changeReferral}
      />
      <TrophyShelf achievements={evaluation.achievements} />
      <Blind75Checklist categories={evaluation.blind75.categories} onToggle={toggleProblem} />
    </>
  );
}
