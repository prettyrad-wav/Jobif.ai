/** Static advice for job seekers who haven't picked their real project yet. */
export function ProjectTips() {
  return (
    <aside className="tips">
      <h3>Choosing a real project</h3>
      <p>The project that gets you hired solves a real problem for real people, not a tutorial exercise.</p>
      <ul>
        <li>
          <strong>Start from someone's problem.</strong> Ask friends, family, your old job or a local club what's
          annoying or done by hand. A spreadsheet someone hates is a great starting point.
        </li>
        <li>
          <strong>Pick users you can reach.</strong> You need a first real user, so build for people you can talk to
          this month.
        </li>
        <li>
          <strong>Keep the MVP small.</strong> Aim for something useful in 4–8 weeks, then grow it with feedback.
        </li>
        <li>
          <strong>Skip clones and tutorials.</strong> To-do lists, weather apps and copies of famous apps don't stand
          out any more.
        </li>
        <li>
          <strong>Ship it.</strong> Deploy it, keep the code on GitHub and push often, so you can explain every part
          in an interview.
        </li>
      </ul>
      <p>You can still set target dates now, for the project you're about to pick.</p>
    </aside>
  );
}
