import { useState, type FormEvent } from "react";
import type { Evaluation } from "../../../core/evaluate.ts";
import { addJobLead, errorMessages } from "../api.ts";
import { FormErrors } from "./FormErrors.tsx";

/** Adds a Job Lead the job seeker found, to apply to later. */
export function AddJobLeadForm({ onSaved }: { onSaved: (evaluation: Evaluation) => void }) {
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [url, setUrl] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      onSaved(await addJobLead({ company, role, url }));
      setCompany("");
      setRole("");
      setUrl("");
      setErrors([]);
    } catch (error) {
      setErrors(errorMessages(error));
    }
    setSaving(false);
  }

  return (
    <form className="job-form" onSubmit={submit}>
      <h3>Add a Job Lead</h3>
      <label>
        Company <input type="text" value={company} onChange={(e) => setCompany(e.target.value)} required />
      </label>
      <label>
        Role <input type="text" value={role} onChange={(e) => setRole(e.target.value)} required />
      </label>
      <label>
        Link <span className="optional">(optional)</span>{" "}
        <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" />
      </label>
      <FormErrors errors={errors} />
      <button type="submit" disabled={saving}>
        {saving ? "Adding…" : "Add Job Lead"}
      </button>
    </form>
  );
}
