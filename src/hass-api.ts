import axios, { AxiosError } from 'axios';
import { powerMonitor } from 'electron';
import store, { ISettings } from './store';
import APIUrlStateEnum from './types/api-state-enum';
import { setIconStatus } from './windows/tray';

// Fail reasonably fast when Home Assistant is unreachable instead of hanging
// on the OS-level TCP timeout (~21s). A long hang keeps the tray content stuck
// on its "Loading" suspense fallback and delays the red icon.
const REQUEST_TIMEOUT = 10 * 1000;

export const baseApiClient = axios.create();
baseApiClient.defaults.headers.common['Content-Type'] = 'application/json';
baseApiClient.defaults.timeout = REQUEST_TIMEOUT;

export const setAxiosParameters = (storeSettings: ISettings) => {
  baseApiClient.defaults.baseURL = storeSettings.hassApiUrl;
  baseApiClient.defaults.headers.common.Authorization = `Bearer ${storeSettings.longLivedAccessToken}`;
};

setAxiosParameters(store.get('settings'));

export const checkAPIUrl = async (hassApiUrl: string, longLivedAccessToken: string): Promise<APIUrlStateEnum> => {
  try {
    await axios.get('/api/', {
      headers: {
        Authorization: `Bearer ${longLivedAccessToken}`,
        'Content-Type': 'application/json',
      },
      baseURL: hassApiUrl,
      timeout: REQUEST_TIMEOUT,
    });

    return APIUrlStateEnum.ok;
  } catch (e) {
    if (e instanceof AxiosError && e.code && Object.values(APIUrlStateEnum).includes(e.code as APIUrlStateEnum)) {
      return e.code as APIUrlStateEnum;
    }

    throw e;
  }
};

// How often to re-check once we have a healthy connection, and the (much
// shorter) interval to use while the connection is down so we recover quickly
// once Home Assistant / the network comes back.
const OK_INTERVAL = 5 * 60 * 1000;
const RETRY_INTERVAL = 30 * 1000;

let statusTimer: ReturnType<typeof setTimeout> | null = null;

// Run a single status check. This NEVER throws: any unexpected error (DNS
// failures, timeouts, etc. that are common right after waking from sleep and
// are not part of APIUrlStateEnum) is treated as "not connected" so the
// polling loop can keep running instead of dying silently.
const runStatusCheck = async (): Promise<APIUrlStateEnum> => {
  const settings = store.get('settings');

  try {
    const status = await checkAPIUrl(settings.hassApiUrl, settings.longLivedAccessToken);
    setIconStatus(status);
    return status;
  } catch {
    setIconStatus(APIUrlStateEnum.networkError);
    return APIUrlStateEnum.networkError;
  }
};

// Check now and (re)arm the next check. Safe to call at any time; it always
// reschedules itself so the loop can never stop permanently. While the
// connection is down it retries on a short interval so it recovers quickly.
export async function checkAPIStatusNow(): Promise<APIUrlStateEnum> {
  const status = await runStatusCheck();

  if (statusTimer) {
    clearTimeout(statusTimer);
  }

  const delay = status === APIUrlStateEnum.ok ? OK_INTERVAL : RETRY_INTERVAL;
  statusTimer = setTimeout(() => {
    checkAPIStatusNow();
  }, delay);

  return status;
}

export const checkAPIStatusPeriodically = () => {
  // When the machine wakes from sleep/hibernation or the screen is unlocked,
  // re-check immediately rather than waiting for the next scheduled poll so a
  // stale red icon clears as soon as the connection is available again.
  powerMonitor.on('resume', () => { checkAPIStatusNow(); });
  powerMonitor.on('unlock-screen', () => { checkAPIStatusNow(); });

  checkAPIStatusNow();
};
