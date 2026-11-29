/** "Junior Developer at Acme", linking to the job's posting when there's a link. */
export function JobTitle({ role, company, url }: { role: string; company: string; url: string | null }) {
  const title = `${role} at ${company}`;
  return (
    <strong>
      {url ? (
        <a href={url} target="_blank" rel="noreferrer">
          {title}
        </a>
      ) : (
        title
      )}
    </strong>
  );
}
