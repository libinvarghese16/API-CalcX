export function lastSeenLabel(user: { online: boolean; lastSeenAt: number | null }, now = Date.now()): string {
  if (user.online) return "Online now";
  if (user.lastSeenAt === null) return "Not seen yet";
  const minutes = Math.max(1, Math.round((now - user.lastSeenAt) / 60000));
  if (minutes < 60) return `Last seen ${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `Last seen ${hours} h ago`;
  return `Last seen ${new Date(user.lastSeenAt).toLocaleDateString()}`;
}
