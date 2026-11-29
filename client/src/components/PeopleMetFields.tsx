import type { PersonMet } from "../api.ts";
import { ContactFields } from "./ContactFields.tsx";

const EMPTY_PERSON: PersonMet = { name: "", email: "", linkedIn: "", phone: "", website: "", notes: "" };

/** The people met at an Event, each saved as a Contact with the Event Debrief. */
export function PeopleMetFields({ people, onChange }: { people: PersonMet[]; onChange: (people: PersonMet[]) => void }) {
  return (
    <fieldset>
      <legend>Who did you meet?</legend>
      <p className="hint">Each person is saved as a Contact. Removing someone here deletes their Contact.</p>
      {people.map((person, i) => (
        <div key={person.id ?? `new-${i}`} className="person-met">
          <ContactFields value={person} onChange={(changed) => onChange(people.map((p, j) => (j === i ? changed : p)))} />
          <button type="button" className="link-button" onClick={() => onChange(people.filter((_, j) => j !== i))}>
            Remove
          </button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...people, EMPTY_PERSON])}>
        + Add someone
      </button>
    </fieldset>
  );
}
