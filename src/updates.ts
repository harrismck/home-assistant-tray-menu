import axios from 'axios';
import { app } from 'electron';

export interface IRelease {
  html_url: string;
  tag_name: string;
  draft: boolean;
  prerelease: boolean;
}

// Parse a version string like "v1.2.10" or "1.2.10" into numeric parts.
function parseVersion(version: string): number[] {
  return version
    .replace(/^v/, '')
    .split('.')
    .map((part) => parseInt(part, 10) || 0);
}

// True when `candidate` is a strictly newer version than `current`.
function isNewerVersion(candidate: string, current: string): boolean {
  const a = parseVersion(candidate);
  const b = parseVersion(current);

  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff !== 0) return diff > 0;
  }

  return false;
}

export default async function checkForUpdates(): Promise<IRelease | null> {
  if (!app.isPackaged) return null;

  try {
    const { data: releases } = await axios.get<IRelease[]>('https://api.github.com/repos/harrismck/home-assistant-tray-menu/releases');
    const latestVersion = releases.filter((release) => !release.prerelease)[0];

    // Only offer an update when the latest release is strictly newer than the
    // installed version. Using an equality check here would nag users who are
    // on a version higher than the latest published release.
    if (latestVersion && isNewerVersion(latestVersion.tag_name, app.getVersion())) {
      return latestVersion;
    }
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error(e);
  }

  return null;
}
