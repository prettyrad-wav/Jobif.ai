/** How to make the fine-grained GitHub token Jobif.ai uses to count your Push-days. */
export function GitHubTokenHelp() {
  return (
    <details className="token-help">
      <summary>How to make a GitHub token</summary>
      <p>
        Jobif.ai reads your project's commit history from GitHub to count your Push-days. Private repos need a token;
        public ones work without, but a token avoids GitHub's rate limits.
      </p>
      <ol>
        <li>
          Open{" "}
          <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer">
            GitHub's new fine-grained token page ↗
          </a>
          .
        </li>
        <li>Give it a name like "Jobif.ai" and an expiry date.</li>
        <li>
          Under <strong>Repository access</strong>, choose <strong>Only select repositories</strong> and pick your
          project repo.
        </li>
        <li>
          Under <strong>Permissions → Repository permissions</strong>, set <strong>Contents</strong> to{" "}
          <strong>Read-only</strong>. Nothing else is needed.
        </li>
        <li>Generate the token and paste it below.</li>
      </ol>
      <p>
        It's saved to <code>.env</code> in your job-hunt repo. Git ignores that file, so the token never gets pushed to
        GitHub.
      </p>
    </details>
  );
}
