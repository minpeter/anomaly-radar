import rawCatalog from "../src/data/workerCatalog.json";
import type {
  LiveRepoSnapshot,
  LiveSnapshot,
  LiveXPost,
  WorkerCatalog,
} from "../src/data/types";

export const workerCatalog = rawCatalog as WorkerCatalog;

export interface WorkerEnv {
  ASSETS: Fetcher;
  LIVE_KV?: KVNamespace;
  GITHUB_TOKEN?: string;
}

const KV_SNAPSHOT_KEY = "live:snapshot:v1";
const SNAPSHOT_TTL_SECONDS = 60 * 60 * 24 * 14; // 14 days retention
const STALE_AFTER_MS = 1000 * 60 * 60 * 6; // 6 hours
const DEGRADED_STALE_AFTER_MS = 1000 * 60 * 5; // 5 minutes for degraded snapshots
const MANUAL_REFRESH_COOLDOWN_MS = 1000 * 60 * 5; // 5 minutes

interface StoredLiveRecord {
  version: 2;
  snapshot: LiveSnapshot;
  etags: ETagMap;
}

function isLaterIso(
  a: string | null | undefined,
  b: string | null | undefined,
): boolean {
  if (!a) return false;
  if (!b) return true;
  const ta = Date.parse(a);
  const tb = Date.parse(b);
  if (!Number.isNaN(ta) && !Number.isNaN(tb)) return ta > tb;
  return a > b;
}

let inFlightSync: Promise<LiveSnapshot> | null = null;

const RELEASE_WATCH_REPOS: Array<{ owner: string; repo: string }> = [
  { owner: "anomalyco", repo: "opencode" },
  { owner: "anomalyco", repo: "rune" },
  { owner: "anomalyco", repo: "darkline" },
  { owner: "anomalyco", repo: "hex" },
  { owner: "anomalyco", repo: "opentui" },
  { owner: "anomalyco", repo: "blood" },
  { owner: "anomalyco", repo: "baku" },
  { owner: "anomalyco", repo: "tear" },
  { owner: "anomalyco", repo: "psychoscript" },
  { owner: "anomalyco", repo: "openmono" },
  { owner: "anomalyco", repo: "crypt" },
  { owner: "anomalyco", repo: "isocast" },
  { owner: "anomalyco", repo: "thorn" },
  { owner: "anomalyco", repo: "browse" },
  { owner: "anomalyco", repo: "models.dev" },
  { owner: "anomalyco", repo: "openauth" },
  { owner: "sst", repo: "sst" },
];

const BUILDER_WATCH_LOGINS = [
  "thdxr",
  "kitlangton",
  "R44VC0RP",
  "kommander",
  "jlongster",
  "Hona",
];

const X_WATCH_HANDLES = ["anomalyco", "opencode", "blood_lang"];

const KNOWN_SLUGS = new Set(
  workerCatalog.products.map((p) => p.slug.toLowerCase()),
);

type ETagMap = Record<string, string>;

interface GithubFetchResult<T> {
  status: "ok" | "not_modified" | "error";
  data?: T;
  etag?: string;
  rateLimitRemaining?: number | null;
  error?: string;
}

async function fetchGithubJson<T>(
  url: string,
  etags: ETagMap,
  token?: string,
): Promise<GithubFetchResult<T>> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "anomaly-radar-worker/1.1 (+https://anomaly.minpeter.com)",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (etags[url]) {
    headers["If-None-Match"] = etags[url];
  }

  try {
    const res = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(8000),
    });
    const remainingHeader = res.headers.get("x-ratelimit-remaining");
    const rateLimitRemaining =
      remainingHeader !== null && !Number.isNaN(Number(remainingHeader))
        ? Number(remainingHeader)
        : null;
    const etag = res.headers.get("etag") || undefined;

    if (res.status === 304) {
      return { status: "not_modified", etag: etag || etags[url], rateLimitRemaining };
    }
    if (!res.ok) {
      return {
        status: "error",
        rateLimitRemaining,
        error: `GitHub ${res.status}`,
      };
    }

    const data = (await res.json()) as T;
    if (etag) etags[url] = etag;
    return { status: "ok", data, etag, rateLimitRemaining };
  } catch (err) {
    return {
      status: "error",
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}

interface RawGithubRepo {
  name: string;
  full_name: string;
  owner?: { login?: string };
  stargazers_count: number;
  forks_count: number;
  pushed_at: string;
  created_at?: string;
  description?: string | null;
  language?: string | null;
  homepage?: string | null;
  html_url: string;
  topics?: string[];
  fork?: boolean;
  archived?: boolean;
  private?: boolean;
}

function toLiveRepo(
  r: RawGithubRepo,
  prev?: LiveRepoSnapshot,
): LiveRepoSnapshot {
  const owner = r.owner?.login || r.full_name.split("/")[0] || "anomalyco";
  return {
    fullName: r.full_name,
    name: r.name,
    owner,
    stars: r.stargazers_count ?? prev?.stars ?? 0,
    forks: r.forks_count ?? prev?.forks ?? 0,
    pushedAt: r.pushed_at || prev?.pushedAt || new Date().toISOString(),
    createdAt: r.created_at || prev?.createdAt,
    description: r.description ?? prev?.description ?? null,
    language: r.language ?? prev?.language ?? null,
    homepage: r.homepage ?? prev?.homepage ?? null,
    htmlUrl: r.html_url,
    latestRelease: prev?.latestRelease ?? null,
    latestReleaseAt: prev?.latestReleaseAt ?? null,
    topics: Array.isArray(r.topics) ? r.topics : prev?.topics,
    archived: Boolean(r.archived),
  };
}

/**
 * Best-effort public X syndication timeline fetch.
 * Completely isolated: timeouts, 429s, or markup changes never fail the sync.
 */
async function fetchBestEffortXPosts(
  previousPosts: LiveXPost[],
): Promise<{
  posts: LiveXPost[];
  state: "ok" | "cached" | "degraded";
  note: string;
}> {
  const collected: LiveXPost[] = [];

  for (const handle of X_WATCH_HANDLES) {
    try {
      const res = await fetch(
        `https://syndication.twitter.com/srv/timeline-profile/screen-name/${encodeURIComponent(handle)}`,
        {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (compatible; AnomalyRadar/1.1; +https://anomaly.minpeter.com)",
            Accept: "text/html,application/xhtml+xml",
          },
          signal: AbortSignal.timeout(3500),
        },
      );
      if (!res.ok) continue;
      const html = await res.text();
      const match = html.match(
        /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/,
      );
      if (!match?.[1]) continue;
      const payload = JSON.parse(match[1]) as {
        props?: {
          pageProps?: {
            timeline?: {
              entries?: Array<{
                content?: {
                  tweet?: {
                    id_str?: string;
                    full_text?: string;
                    text?: string;
                    created_at?: string;
                    user?: { screen_name?: string };
                  };
                };
              }>;
            };
          };
        };
      };
      const entries = payload.props?.pageProps?.timeline?.entries || [];
      for (const entry of entries.slice(0, 6)) {
        const tweet = entry?.content?.tweet;
        if (!tweet?.id_str) continue;
        const text = (tweet.full_text || tweet.text || "").trim();
        if (!text) continue;
        const screenName = tweet.user?.screen_name || handle;
        const createdIso = tweet.created_at
          ? new Date(tweet.created_at).toISOString()
          : new Date().toISOString();
        collected.push({
          id: tweet.id_str,
          handle: screenName,
          text: text.replace(/\s+/g, " ").slice(0, 280),
          url: `https://x.com/${screenName}/status/${tweet.id_str}`,
          createdAt: Number.isNaN(Date.parse(createdIso))
            ? new Date().toISOString()
            : createdIso,
        });
      }
    } catch {
      // Strictly non-fatal — graceful fallback below.
    }
  }

  if (collected.length > 0) {
    const dedup = new Map<string, LiveXPost>();
    for (const p of [...collected, ...previousPosts]) {
      if (!dedup.has(p.id)) dedup.set(p.id, p);
    }
    const sorted = Array.from(dedup.values())
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 12);
    return {
      posts: sorted,
      state: "ok",
      note: `Synced ${collected.length} recent public posts`,
    };
  }

  if (previousPosts.length > 0) {
    return {
      posts: previousPosts,
      state: "cached",
      note: "Preserved last cached X posts (upstream rate-limited or unavailable)",
    };
  }

  return {
    posts: [],
    state: "degraded",
    note: "Public X syndication unavailable; serving static baseline dispatches",
  };
}

export function buildBaselineSnapshot(): LiveSnapshot {
  const repos: Record<string, LiveRepoSnapshot> = {};
  for (const p of workerCatalog.products) {
    if (!p.githubUrl) continue;
    const match = p.githubUrl.match(/github\.com\/([^/]+)\/([^/#?]+)/i);
    if (!match) continue;
    const owner = match[1];
    const name = match[2];
    repos[p.slug.toLowerCase()] = {
      fullName: `${owner}/${name}`,
      name,
      owner,
      stars: p.stars,
      forks: p.forks,
      pushedAt: p.pushedAt,
      description: p.tagline,
      language: p.language,
      homepage: p.homepage,
      htmlUrl: p.githubUrl,
      latestRelease: p.latestRelease,
    };
  }
  return {
    version: 1,
    syncedAt: workerCatalog.generatedAt,
    baselineGeneratedAt: workerCatalog.generatedAt,
    repos,
    newRepos: [],
    xPosts: [],
    builderActivity: {},
    sources: {
      github: {
        state: "cached",
        checkedAt: workerCatalog.generatedAt,
        note: "Static baseline snapshot",
      },
      x: {
        state: "skipped",
        checkedAt: workerCatalog.generatedAt,
        note: "Static baseline snapshot",
      },
    },
  };
}

export async function runLiveSync(
  env: WorkerEnv,
  previous?: LiveSnapshot | null,
  previousEtags?: ETagMap | null,
): Promise<LiveSnapshot> {
  if (inFlightSync) {
    return inFlightSync;
  }
  const run = executeLiveSync(env, previous, previousEtags).finally(() => {
    inFlightSync = null;
  });
  inFlightSync = run;
  return run;
}

async function executeLiveSync(
  env: WorkerEnv,
  previous?: LiveSnapshot | null,
  previousEtags?: ETagMap | null,
): Promise<LiveSnapshot> {
  const nowIso = new Date().toISOString();
  const base = previous || buildBaselineSnapshot();
  const repos: Record<string, LiveRepoSnapshot> = { ...base.repos };
  const builderActivity: LiveSnapshot["builderActivity"] = {
    ...base.builderActivity,
  };

  // Only reuse ETags that were co-located with `previous` snapshot so a 304
  // can never pair a newer ETag with a stale or missing base snapshot.
  const etags: ETagMap =
    previous && previousEtags && typeof previousEtags === "object"
      ? { ...previousEtags }
      : {};

  let githubOkCount = 0;
  let githubCachedCount = 0;
  let githubErrorNote: string | undefined;
  let latestRateLimit: number | null = null;
  const discoveredNew: LiveRepoSnapshot[] = [];
  const droppedNewKeys = new Set<string>();

  // 1. Fetch @anomalyco org repos (page 1 & page 2 if 100 returned)
  const orgPage1Url =
    "https://api.github.com/orgs/anomalyco/repos?per_page=100&sort=pushed&direction=desc&page=1";
  const page1 = await fetchGithubJson<RawGithubRepo[]>(
    orgPage1Url,
    etags,
    env.GITHUB_TOKEN,
  );
  if (page1.rateLimitRemaining !== undefined) {
    latestRateLimit = page1.rateLimitRemaining;
  }

  const allOrgRepos: RawGithubRepo[] = [];
  if (page1.status === "ok" && Array.isArray(page1.data)) {
    githubOkCount++;
    allOrgRepos.push(...page1.data);
    if (page1.data.length === 100 && (latestRateLimit === null || latestRateLimit > 5)) {
      const page2 = await fetchGithubJson<RawGithubRepo[]>(
        "https://api.github.com/orgs/anomalyco/repos?per_page=100&sort=pushed&direction=desc&page=2",
        etags,
        env.GITHUB_TOKEN,
      );
      if (page2.rateLimitRemaining !== undefined) {
        latestRateLimit = page2.rateLimitRemaining;
      }
      if (page2.status === "ok" && Array.isArray(page2.data)) {
        githubOkCount++;
        allOrgRepos.push(...page2.data);
      } else if (page2.status === "not_modified") {
        githubCachedCount++;
      }
    }
  } else if (page1.status === "not_modified") {
    githubCachedCount++;
  } else {
    githubErrorNote = page1.error;
  }

  for (const r of allOrgRepos) {
    const key = r.name.toLowerCase();
    if (r.private) {
      droppedNewKeys.add(key);
      continue;
    }
    const mapped = toLiveRepo(r, repos[key]);
    repos[key] = mapped;

    if (r.fork || r.archived || r.name.startsWith(".")) {
      droppedNewKeys.add(key);
      continue;
    }

    // Detect newly shipped public repos not in baseline catalog
    if (
      !KNOWN_SLUGS.has(key) &&
      (r.stargazers_count >= 5 ||
        Date.parse(r.created_at || "") >= Date.parse(workerCatalog.generatedAt) - 1000 * 60 * 60 * 24 * 3)
    ) {
      discoveredNew.push(mapped);
    }
  }

  // 2. Fetch sst/sst (lives under sst org)
  if (latestRateLimit === null || latestRateLimit > 4) {
    const sstRes = await fetchGithubJson<RawGithubRepo>(
      "https://api.github.com/repos/sst/sst",
      etags,
      env.GITHUB_TOKEN,
    );
    if (sstRes.rateLimitRemaining !== undefined) {
      latestRateLimit = sstRes.rateLimitRemaining;
    }
    if (sstRes.status === "ok" && sstRes.data) {
      githubOkCount++;
      repos["sst"] = toLiveRepo(sstRes.data, repos["sst"]);
    } else if (sstRes.status === "not_modified") {
      githubCachedCount++;
    }
  }

  // 3. Check latest releases/tags for flagship & core repos (ETag-protected, with github.com Atom fallback)
  for (const target of RELEASE_WATCH_REPOS) {
    const key = target.repo.toLowerCase();
    const canUseApi =
      Boolean(env.GITHUB_TOKEN) ||
      latestRateLimit === null ||
      latestRateLimit > 8;

    if (canUseApi) {
      const relUrl = `https://api.github.com/repos/${target.owner}/${target.repo}/releases/latest`;
      const relRes = await fetchGithubJson<{
        tag_name?: string;
        published_at?: string;
      }>(relUrl, etags, env.GITHUB_TOKEN);
      if (relRes.rateLimitRemaining !== undefined) {
        latestRateLimit = relRes.rateLimitRemaining;
      }
      if (relRes.status === "ok" && relRes.data?.tag_name && repos[key]) {
        githubOkCount++;
        repos[key] = {
          ...repos[key],
          latestRelease: relRes.data.tag_name,
          latestReleaseAt: relRes.data.published_at || repos[key].latestReleaseAt,
        };
        continue;
      } else if (relRes.status === "not_modified") {
        githubCachedCount++;
        continue;
      }
    }

    // Fallback: GitHub public Atom release feed (no REST API rate limit)
    if (repos[key]) {
      try {
        const atomUrl = `https://github.com/${target.owner}/${target.repo}/releases.atom`;
        const atomHeaders: Record<string, string> = {
          "User-Agent": "anomaly-radar-worker/1.1 (+https://anomaly.minpeter.com)",
          Accept: "application/atom+xml,application/xml;q=0.9,*/*;q=0.8",
        };
        if (etags[atomUrl]) atomHeaders["If-None-Match"] = etags[atomUrl];
        const atomRes = await fetch(atomUrl, {
          headers: atomHeaders,
          signal: AbortSignal.timeout(4000),
        });
        if (atomRes.status === 304) {
          githubCachedCount++;
          continue;
        }
        if (atomRes.ok) {
          const et = atomRes.headers.get("etag");
          if (et) etags[atomUrl] = et;
          const xml = await atomRes.text();
          const entryMatch = xml.match(/<entry>([\s\S]*?)<\/entry>/);
          if (entryMatch?.[1]) {
            const linkTag = entryMatch[1].match(/releases\/tag\/([^"&<]+)/);
            const updatedTag = entryMatch[1].match(/<updated>([^<]+)<\/updated>/);
            const tag = linkTag?.[1] ? decodeURIComponent(linkTag[1]) : null;
            if (tag) {
              githubOkCount++;
              repos[key] = {
                ...repos[key],
                latestRelease: tag,
                latestReleaseAt: updatedTag?.[1] || repos[key].latestReleaseAt,
                pushedAt:
                  updatedTag?.[1] &&
                  isLaterIso(updatedTag[1], repos[key].pushedAt)
                    ? updatedTag[1]
                    : repos[key].pushedAt,
              };
            }
          }
        }
      } catch {
        // Non-fatal fallback
      }
    }
  }

  // 4. Core builder recent public push activity (only if rate limit budget allows)
  for (const login of BUILDER_WATCH_LOGINS) {
    if (latestRateLimit !== null && latestRateLimit <= 15 && !env.GITHUB_TOKEN) {
      break;
    }
    const evUrl = `https://api.github.com/users/${encodeURIComponent(login)}/events/public?per_page=15`;
    const evRes = await fetchGithubJson<
      Array<{ type?: string; created_at?: string; repo?: { name?: string } }>
    >(evUrl, etags, env.GITHUB_TOKEN);
    if (evRes.rateLimitRemaining !== undefined) {
      latestRateLimit = evRes.rateLimitRemaining;
    }
    if (evRes.status === "ok" && Array.isArray(evRes.data)) {
      githubOkCount++;
      const pushes = evRes.data.filter((e) => e.type === "PushEvent");
      const latest = pushes[0];
      builderActivity[login.toLowerCase()] = {
        login,
        latestPushAt: latest?.created_at || null,
        latestRepo: latest?.repo?.name || null,
        recentPushCount: pushes.length,
      };
    } else if (evRes.status === "not_modified") {
      githubCachedCount++;
    }
  }

  // 5. Best-effort public X feed check
  const xResult = await fetchBestEffortXPosts(base.xPosts || []);

  // Merge newly discovered repos (prefer freshly fetched, prune archived/forked/private)
  const newReposMap = new Map<string, LiveRepoSnapshot>();
  for (const prevNew of base.newRepos || []) {
    const key = prevNew.name.toLowerCase();
    if (KNOWN_SLUGS.has(key) || droppedNewKeys.has(key)) continue;
    const latest = repos[key] || prevNew;
    if (latest.archived) continue;
    newReposMap.set(key, latest);
  }
  for (const fresh of discoveredNew) {
    if (!fresh.archived) {
      newReposMap.set(fresh.name.toLowerCase(), fresh);
    }
  }
  const newRepos = Array.from(newReposMap.values())
    .sort((a, b) => (isLaterIso(b.pushedAt, a.pushedAt) ? 1 : isLaterIso(a.pushedAt, b.pushedAt) ? -1 : 0))
    .slice(0, 12);

  const githubState: LiveSnapshot["sources"]["github"]["state"] =
    githubOkCount > 0
      ? "ok"
      : githubCachedCount > 0
        ? "cached"
        : "degraded";

  const snapshot: LiveSnapshot = {
    version: 1,
    syncedAt: nowIso,
    baselineGeneratedAt: workerCatalog.generatedAt,
    repos,
    newRepos,
    xPosts: xResult.posts,
    builderActivity,
    sources: {
      github: {
        state: githubState,
        checkedAt: nowIso,
        note:
          githubState === "ok"
            ? githubErrorNote
              ? `Synced releases via Atom fallback (${githubErrorNote} on REST API)`
              : `Synced ${Object.keys(repos).length} repos (${newRepos.length} newly discovered)`
            : githubState === "cached"
              ? "Unchanged via ETag cache"
              : githubErrorNote || "Upstream rate-limited; serving baseline",
        rateLimitRemaining: latestRateLimit,
      },
      x: {
        state: xResult.state,
        checkedAt: nowIso,
        note: xResult.note,
      },
    },
  };

  // Never pin a cold-start degraded fallback into KV — allow immediate retry once upstream recovers
  const isColdStartDegraded = !previous && githubState === "degraded";

  if (env.LIVE_KV && !isColdStartDegraded) {
    // Re-check latest KV record right before writing to prevent concurrent regression
    const latestRecord = await readCachedRecord(env);
    if (
      latestRecord &&
      isLaterIso(latestRecord.snapshot.syncedAt, base.syncedAt)
    ) {
      // Another worker committed a newer snapshot since we read `base`.
      // If we didn't fetch fresh 200 data, never overwrite the newer snapshot.
      if (githubOkCount === 0) {
        return latestRecord.snapshot;
      }
      // Monotonically preserve any newer stars/forks/pushedAt from the concurrent winner
      for (const [k, latestRepo] of Object.entries(latestRecord.snapshot.repos)) {
        const cur = snapshot.repos[k];
        if (!cur) {
          snapshot.repos[k] = latestRepo;
        } else {
          snapshot.repos[k] = {
            ...cur,
            stars: Math.max(cur.stars, latestRepo.stars),
            forks: Math.max(cur.forks, latestRepo.forks),
            pushedAt: isLaterIso(latestRepo.pushedAt, cur.pushedAt)
              ? latestRepo.pushedAt
              : cur.pushedAt,
            latestRelease: cur.latestRelease || latestRepo.latestRelease,
            latestReleaseAt: cur.latestReleaseAt || latestRepo.latestReleaseAt,
          };
        }
      }
    }

    const record: StoredLiveRecord = {
      version: 2,
      snapshot,
      etags,
    };
    await env.LIVE_KV.put(KV_SNAPSHOT_KEY, JSON.stringify(record), {
      expirationTtl: SNAPSHOT_TTL_SECONDS,
    });
  }

  return snapshot;
}

export async function readCachedRecord(
  env: WorkerEnv,
): Promise<{ snapshot: LiveSnapshot; etags: ETagMap } | null> {
  if (!env.LIVE_KV) return null;
  try {
    const raw = await env.LIVE_KV.get<StoredLiveRecord | LiveSnapshot>(
      KV_SNAPSHOT_KEY,
      "json",
    );
    if (!raw) return null;
    if (
      raw.version === 2 &&
      "snapshot" in raw &&
      raw.snapshot &&
      raw.snapshot.version === 1 &&
      raw.snapshot.repos
    ) {
      return {
        snapshot: raw.snapshot,
        etags:
          raw.etags && typeof raw.etags === "object" ? raw.etags : {},
      };
    }
    if (raw.version === 1 && "repos" in raw && raw.repos) {
      // Legacy unbundled v1 KV entry: safely start with empty ETags
      return { snapshot: raw, etags: {} };
    }
  } catch {
    return null;
  }
  return null;
}

export async function readCachedSnapshot(
  env: WorkerEnv,
): Promise<LiveSnapshot | null> {
  const record = await readCachedRecord(env);
  return record?.snapshot ?? null;
}

export async function getLiveSnapshot(
  env: WorkerEnv,
  ctx?: ExecutionContext,
  forceRefresh = false,
): Promise<{ snapshot: LiveSnapshot; cacheState: "HIT" | "MISS" | "STALE" }> {
  const cachedRecord = await readCachedRecord(env);

  if (!cachedRecord) {
    const fresh = await runLiveSync(env, null, null);
    return { snapshot: fresh, cacheState: "MISS" };
  }

  const { snapshot: cached, etags: cachedEtags } = cachedRecord;
  const ageMs = Date.now() - Date.parse(cached.syncedAt);
  const canManualRefresh =
    forceRefresh && (Number.isNaN(ageMs) || ageMs > MANUAL_REFRESH_COOLDOWN_MS);

  if (canManualRefresh) {
    const fresh = await runLiveSync(env, cached, cachedEtags);
    return { snapshot: fresh, cacheState: "MISS" };
  }

  const effectiveStaleMs =
    cached.sources?.github?.state === "degraded"
      ? DEGRADED_STALE_AFTER_MS
      : STALE_AFTER_MS;

  if (Number.isNaN(ageMs) || ageMs > effectiveStaleMs) {
    if (ctx) {
      ctx.waitUntil(runLiveSync(env, cached, cachedEtags));
      return { snapshot: cached, cacheState: "STALE" };
    }
    const fresh = await runLiveSync(env, cached, cachedEtags);
    return { snapshot: fresh, cacheState: "MISS" };
  }

  return { snapshot: cached, cacheState: "HIT" };
}
