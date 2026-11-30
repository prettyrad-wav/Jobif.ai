import type { Contact } from "../../../core/contacts.ts";
import type { Conversation } from "../../../core/conversations.ts";
import type { Evaluation } from "../../../core/evaluate.ts";
import type { LocalDate } from "../../../core/period.ts";
import { formatDate } from "../dates.ts";
import { LogConversationForm } from "./LogConversationForm.tsx";

/** The Conversations logged, most recent first, and a form to log one. */
export function ConversationsSection({
  conversations,
  contacts,
  today,
  onSaved,
}: {
  conversations: Conversation[];
  contacts: Contact[];
  today: LocalDate;
  onSaved: (evaluation: Evaluation) => void;
}) {
  return (
    <section className="contacts-section">
      <h2>Conversations</h2>
      {conversations.length > 0 ? (
        <ul className="events">
          {conversations.map((conversation) => (
            <li key={conversation.id} className="event">
              <div className="event-details">
                {/* A linked Contact's current name, in case it's been edited since. */}
                <strong>{contacts.find((c) => c.id === conversation.contactId)?.name ?? conversation.who}</strong>
                <span>{formatDate(conversation.date)}</span>
                {conversation.notes && <span>{conversation.notes}</span>}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="hint">No Conversations yet.</p>
      )}
      <LogConversationForm contacts={contacts} today={today} onSaved={onSaved} />
    </section>
  );
}
