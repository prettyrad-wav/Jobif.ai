import { Router } from "express";
import {
  deleteGitHubToken,
  deleteProjectRepo,
  getSettings,
  putGitHubToken,
  putLocation,
  putProjectRepo,
  requireOnboarding,
} from "../controllers/settings.ts";

// Mounted at /api/settings in app.ts.
export const settingsRouter = Router();

settingsRouter.use(requireOnboarding);
settingsRouter.get("/", getSettings);
settingsRouter.put("/location", putLocation);
settingsRouter.put("/project-repo", putProjectRepo);
settingsRouter.delete("/project-repo", deleteProjectRepo);
settingsRouter.put("/github-token", putGitHubToken);
settingsRouter.delete("/github-token", deleteGitHubToken);
