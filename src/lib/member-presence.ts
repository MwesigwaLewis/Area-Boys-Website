type SessionActivity = {
  lastSeen?: string;
  createdAt: string;
};

export const MEMBER_PRESENCE_HEARTBEAT_INTERVAL_MS = 60_000;
export const MEMBER_PRESENCE_ACTIVE_WINDOW_MS = 2 * 60_000;
export const MEMBER_PRESENCE_ADMIN_REFRESH_INTERVAL_MS = 60_000;

export function getLastSeenAt(
  lastLogin: string | null | undefined,
  sessions: SessionActivity[]
): string | null {
  let latestSeen = lastLogin && Number.isFinite(Date.parse(lastLogin)) ? lastLogin : null;
  let latestTimestamp = latestSeen ? Date.parse(latestSeen) : Number.NEGATIVE_INFINITY;

  for (const session of sessions) {
    const candidate = session.lastSeen || session.createdAt;
    const timestamp = Date.parse(candidate);
    if (Number.isFinite(timestamp) && timestamp > latestTimestamp) {
      latestSeen = candidate;
      latestTimestamp = timestamp;
    }
  }

  return latestSeen;
}
