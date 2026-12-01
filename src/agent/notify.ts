/**
 * Notification ID for a suggestion. Shared by the app and the background Guide, so the same
 * reminder always has the same ID and can never show twice.
 */
export function notificationId(key: string): number {
  let h = 7;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) | 0;
  return (Math.abs(h) % 800000) + 1000;
}
