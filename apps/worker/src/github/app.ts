import { App } from "@octokit/app";
import { config } from "../config.js";

export const githubApp = new App({
  appId: config.githubAppId,
  privateKey: config.githubPrivateKey,
});

export function getInstallationOctokit(installationId: number) {
  return githubApp.getInstallationOctokit(installationId);
}

export type InstallationOctokit = Awaited<ReturnType<typeof getInstallationOctokit>>;
