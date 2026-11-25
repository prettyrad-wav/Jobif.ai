import type { NextFunction, Request, Response } from "express";
import { parseGitHubTokenSetting, parseLocationSetting, parseProjectRepoSetting, settingsView } from "../../core/settings.ts";
import {
  readJobHuntState,
  readSettings,
  removeGitHubToken,
  saveGitHubToken,
  saveLocation,
  saveProjectRepo,
} from "../../template/jobHuntRepo.ts";
import { nowOf, repoDirOf } from "./shared.ts";

/**
 * Settings change what onboarding saved, so they wait until it's done. Onboarding would
 * otherwise overwrite them. Runs before every settings route.
 */
export async function requireOnboarding(req: Request, res: Response, next: NextFunction): Promise<void> {
  const { settings } = await readJobHuntState(repoDirOf(req), nowOf(req));
  if (settings.onboardedAt === null) {
    res.status(409).json({ errors: ["Finish onboarding first."] });
    return;
  }
  next();
}

/** GET /api/settings: the current settings, with the token hidden. */
export async function getSettings(req: Request, res: Response): Promise<void> {
  await sendSettings(req, res);
}

/** PUT /api/settings/location with `{ place, searchRadiusMiles, remotePreference }`. */
export async function putLocation(req: Request, res: Response): Promise<void> {
  const result = parseLocationSetting(req.body);
  if (!result.ok) {
    res.status(400).json({ errors: result.errors });
    return;
  }
  await saveLocation(repoDirOf(req), result.value);
  await sendSettings(req, res);
}

/** PUT /api/settings/project-repo with `{ projectRepo }`: "owner/name" or a GitHub URL. */
export async function putProjectRepo(req: Request, res: Response): Promise<void> {
  const result = parseProjectRepoSetting(req.body?.projectRepo);
  if (!result.ok) {
    res.status(400).json({ errors: result.errors });
    return;
  }
  await saveProjectRepo(repoDirOf(req), result.value);
  await sendSettings(req, res);
}

/** DELETE /api/settings/project-repo: unlinks the project repo, for a job seeker between projects. */
export async function deleteProjectRepo(req: Request, res: Response): Promise<void> {
  await saveProjectRepo(repoDirOf(req), null);
  await sendSettings(req, res);
}

/** PUT /api/settings/github-token with `{ githubToken }`: replaces the token in .env. */
export async function putGitHubToken(req: Request, res: Response): Promise<void> {
  const result = parseGitHubTokenSetting(req.body?.githubToken);
  if (!result.ok) {
    res.status(400).json({ errors: result.errors });
    return;
  }
  await saveGitHubToken(repoDirOf(req), result.value);
  await sendSettings(req, res);
}

/** DELETE /api/settings/github-token: removes the token from .env. */
export async function deleteGitHubToken(req: Request, res: Response): Promise<void> {
  await removeGitHubToken(repoDirOf(req));
  await sendSettings(req, res);
}

/** Answers with the saved settings. Settings don't change the game, so there's no Evaluation to send. */
async function sendSettings(req: Request, res: Response): Promise<void> {
  res.json(settingsView(await readSettings(repoDirOf(req), nowOf(req))));
}
