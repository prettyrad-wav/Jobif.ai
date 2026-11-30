import type { Request, Response } from "express";
import type { DiscoveryKind } from "../../core/discovery.ts";
import { isDiscoveryKind } from "../discovery.ts";
import { discoveryRunnerOf } from "./shared.ts";

/** GET /api/discovery/:kind: where the latest run of that kind of discovery is up to. */
export function getDiscovery(req: Request, res: Response): void {
  const kind = kindOf(req, res);
  if (!kind) return;
  res.json(discoveryRunnerOf(req).status(kind));
}

/**
 * POST /api/discovery/:kind: runs the job seeker's agent headlessly to discover more. Answers 202
 * ("accepted") straight away with the run's status; the dashboard polls GET until it finishes.
 */
export function postDiscovery(req: Request, res: Response): void {
  const kind = kindOf(req, res);
  if (!kind) return;
  res.status(202).json(discoveryRunnerOf(req).start(kind));
}

/** The kind of discovery named in the URL. If there's no such kind, answers 404 and returns undefined. */
function kindOf(req: Request, res: Response): DiscoveryKind | undefined {
  const kind = String(req.params.kind);
  if (isDiscoveryKind(kind)) return kind;
  res.status(404).json({ error: `There's no "${kind}" discovery.` });
  return undefined;
}
