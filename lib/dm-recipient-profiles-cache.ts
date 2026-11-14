import { listDmShareRecipientIds } from '@/lib/supabase/direct-messages';
import { getProfilesByIds } from '@/lib/supabase/profiles';
import type { UserProfile } from '@/types/user-profile';

// Short-lived, in-memory only. Each signed-in user has an isolated cache.
// The server still revalidates mutual follows and blocks when a DM is opened.
const CACHE_LIFETIME_MS = 2 * 60 * 1000;
type CacheEntry = { people: UserProfile[]; loadedAt: number };
const cached = new Map<string, CacheEntry>();
const pending = new Map<string, Promise<UserProfile[]>>();

export function getCachedDmRecipients(userId: string): UserProfile[] | null {
  const entry = cached.get(userId);
  if (!entry || Date.now() - entry.loadedAt > CACHE_LIFETIME_MS) return null;
  return entry.people;
}

// Deduplicate simultaneous fetches from Messages and New Message.
export async function loadDmRecipientProfiles(userId: string): Promise<UserProfile[]> {
  if (!userId) return [];
  const ongoing = pending.get(userId);
  if (ongoing) return ongoing;

  const request = (async () => {
    const ids = await listDmShareRecipientIds();
    const profiles = ids.length ? await getProfilesByIds(ids) : [];
    const byId = new Map(profiles.map((profile) => [profile.id, profile]));
    const people = ids.map((id) => byId.get(id)).filter(
      (profile): profile is UserProfile => Boolean(profile)
    ).sort((a, b) =>
      (a.displayName || a.username).localeCompare(b.displayName || b.username)
    );
    cached.set(userId, { people, loadedAt: Date.now() });
    return people;
  })();
  pending.set(userId, request);
  try {
    return await request;
  } finally {
    if (pending.get(userId) === request) pending.delete(userId);
  }
}
