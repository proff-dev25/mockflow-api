const STORAGE_KEY = 'mockflow_management_api_key';

export function getManagementKey(): string {
  try {
    return localStorage.getItem(STORAGE_KEY)?.trim() ?? '';
  } catch {
    return '';
  }
}

export function setManagementKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (!trimmed) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, trimmed);
  } catch {
    /* ignore */
  }
}

export function managementHeaders(): Record<string, string> {
  const key = getManagementKey();
  return key ? { 'X-MockFlow-Key': key } : {};
}
