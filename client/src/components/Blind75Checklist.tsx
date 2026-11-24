import type { ChecklistCategory, ChecklistProblem } from "../../../core/evaluate.ts";

/** The Blind 75 grouped by category. Each problem can be checked off and links to NeetCode. */
export function Blind75Checklist({
  categories,
  onToggle,
}: {
  categories: ChecklistCategory[];
  onToggle: (problem: ChecklistProblem) => void;
}) {
  const allProblems = categories.flatMap((c) => c.problems);

  return (
    <section className="blind75">
      <h2>
        Blind 75 · {countSolved(allProblems)}/{allProblems.length} solved
      </h2>
      {categories.map((category) => (
        <details key={category.name} className="category">
          <summary>
            {category.name}{" "}
            <span className="count">
              {countSolved(category.problems)}/{category.problems.length}
            </span>
          </summary>
          <ul>
            {category.problems.map((problem) => (
              <li key={problem.slug}>
                <input
                  type="checkbox"
                  id={problem.slug}
                  checked={problem.solvedAt !== null}
                  onChange={() => onToggle(problem)}
                />{" "}
                <label htmlFor={problem.slug}>{problem.title}</label>{" "}
                <a href={problem.url} target="_blank" rel="noreferrer">
                  NeetCode ↗
                </a>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </section>
  );
}

function countSolved(problems: ChecklistProblem[]): number {
  return problems.filter((p) => p.solvedAt !== null).length;
}
