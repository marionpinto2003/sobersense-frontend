import Constants from 'expo-constants';

function getApiBaseUrl() {
  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as any).manifest?.debuggerHost ||
    (Constants as any).manifest2?.extra?.expoClient?.hostUri;

  if (!hostUri) {
    throw new Error('Cannot determine host URI');
  }

  const ip = hostUri.split(':')[0];
  return `http://${ip}:8000`;
}

export const API_BASE_URL = getApiBaseUrl();
export const API_SPEECH = `${API_BASE_URL}/predict/speech`;
export const API_GAIT = `${API_BASE_URL}/predict/gait`;
export const API_FINAL = `${API_BASE_URL}/predict/final`;
