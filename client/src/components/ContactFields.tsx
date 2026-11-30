import type { ContactInput } from "../api.ts";

/** The boxes for a Contact's details. "Where you met" shows only when `value` has a whereMet. */
export function ContactFields<T extends Partial<ContactInput>>({ value, onChange }: { value: T; onChange: (value: T) => void }) {
  function set(field: keyof ContactInput, text: string) {
    onChange({ ...value, [field]: text });
  }

  return (
    <div className="contact-fields">
      <label>
        Name <input type="text" value={value.name ?? ""} onChange={(e) => set("name", e.target.value)} required />
      </label>
      <p className="hint">At least one way to reach them:</p>
      <label>
        Email <input type="email" value={value.email ?? ""} onChange={(e) => set("email", e.target.value)} />
      </label>
      <label>
        LinkedIn{" "}
        <input
          type="url"
          value={value.linkedIn ?? ""}
          onChange={(e) => set("linkedIn", e.target.value)}
          placeholder="https://www.linkedin.com/in/…"
        />
      </label>
      <label>
        Phone <input type="tel" value={value.phone ?? ""} onChange={(e) => set("phone", e.target.value)} />
      </label>
      <label>
        Website <input type="url" value={value.website ?? ""} onChange={(e) => set("website", e.target.value)} placeholder="https://" />
      </label>
      {value.whereMet !== undefined && (
        <label>
          Where you met <span className="optional">(optional)</span>{" "}
          <input type="text" value={value.whereMet} onChange={(e) => set("whereMet", e.target.value)} />
        </label>
      )}
      <label>
        Notes <span className="optional">(optional)</span>
        <textarea value={value.notes ?? ""} onChange={(e) => set("notes", e.target.value)} rows={2} />
      </label>
    </div>
  );
}
