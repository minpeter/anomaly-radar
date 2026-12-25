import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const ROOT = process.cwd();
const GH_JSON_PATH = path.join(ROOT, "research/github_and_sites.json");
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";

interface GithubRepoApi {
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  homepage: string | null;
  archived: boolean;
  fork: boolean;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  default_branch: string;
  created_at: string;
  updated_at: string;
  pushed_at: string;
  license?: { spdx_id?: string | null } | null;
}

async function ghFetch<T>(url: string): Promise<T | null> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "anomaly-radar-sync/1.1 (+https://anomaly.minpeter.com)",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;

  try {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(12000) });
    if (!res.ok) {
      console.warn(`[sync] GitHub ${res.status} for ${url}`);
      return null;
    }
    return (await res.json()) as T;
  } catch (err) {
    console.warn(`[sync] Network error for ${url}:`, err);
    return null;
  }
}

async function fetchAllOrgRepos(org: string): Promise<GithubRepoApi[]> {
  const all: GithubRepoApi[] = [];
  for (let page = 1; page <= 5; page++) {
    const batch = await ghFetch<GithubRepoApi[]>(
      `https://api.github.com/orgs/${org}/repos?per_page=100&sort=pushed&direction=desc&page=${page}`,
    );
    if (!batch || batch.length === 0) break;
    all.push(...batch);
    if (batch.length < 100) break;
  }
  return all;
}

async function main() {
  const raw = JSON.parse(fs.readFileSync(GH_JSON_PATH, "utf8"));
  console.log("[sync] Fetching @anomalyco repositories from GitHub...");
  const orgRepos = await fetchAllOrgRepos("anomalyco");
  const sstRepo = await ghFetch<GithubRepoApi>(
    "https://api.github.com/repos/sst/sst",
  );

  if (orgRepos.length === 0) {
    console.warn(
      "[sync] Could not fetch @anomalyco repos (rate-limited or offline). Keeping existing research snapshot and recompiling.",
    );
  } else {
    const repoMap = new Map<string, GithubRepoApi>();
    for (const r of orgRepos) repoMap.set(r.name.toLowerCase(), r);
    if (sstRepo) repoMap.set("sst", sstRepo);

    // Update all_repos_index
    const existingIndex = new Map<string, any>();
    for (const r of raw.all_repos_index || []) {
      existingIndex.set(String(r.name).toLowerCase(), r);
    }
    for (const r of orgRepos) {
      const key = r.name.toLowerCase();
      existingIndex.set(key, {
        ...(existingIndex.get(key) || {}),
        name: r.name,
        stars: r.stargazers_count,
        description: r.description || "",
        homepage: r.homepage || "",
        html_url: r.html_url,
        language: r.language,
        topics: r.topics || [],
        updated_at: r.updated_at,
        archived: r.archived,
      });
    }
    raw.all_repos_index = Array.from(existingIndex.values()).sort(
      (a, b) => (b.stars || 0) - (a.stars || 0),
    );

    // Update detailed products entries in place
    let updatedProducts = 0;
    const knownProductSlugs = new Set<string>();
    for (const p of raw.products || []) {
      const key = String(p.slug || "").toLowerCase();
      knownProductSlugs.add(key);
      const fresh = repoMap.get(key);
      if (!fresh) continue;
      p.stars = Math.max(p.stars || 0, fresh.stargazers_count);
      p.forks_count = Math.max(p.forks_count || 0, fresh.forks_count);
      p.open_issues_count = fresh.open_issues_count;
      p.pushed_at = fresh.pushed_at || p.pushed_at;
      p.updated_at = fresh.updated_at || p.updated_at;
      if (fresh.description) p.description = fresh.description;
      if (fresh.homepage) p.homepage = fresh.homepage;
      if (fresh.language) p.language = fresh.language;
      if (fresh.topics?.length) p.topics = fresh.topics;
      p.archived = fresh.archived;
      updatedProducts++;
    }

    // Fetch latest release tags for active repos (respecting rate limit)
    const releaseTargets = [
      ["anomalyco", "opencode"],
      ["anomalyco", "rune"],
      ["anomalyco", "darkline"],
      ["anomalyco", "hex"],
      ["anomalyco", "opentui"],
      ["anomalyco", "blood"],
      ["anomalyco", "baku"],
      ["anomalyco", "tear"],
      ["anomalyco", "psychoscript"],
      ["anomalyco", "openmono"],
      ["anomalyco", "crypt"],
      ["anomalyco", "isocast"],
      ["anomalyco", "thorn"],
      ["anomalyco", "thermite"],
      ["anomalyco", "browse"],
      ["anomalyco", "opencode-mobile"],
      ["anomalyco", "spaceman"],
      ["anomalyco", "nightmail"],
      ["anomalyco", "strobe"],
      ["anomalyco", "casket"],
      ["anomalyco", "opentunnel"],
      ["anomalyco", "openauth"],
      ["sst", "sst"],
    ];

    for (const [owner, repo] of releaseTargets) {
      const rel = await ghFetch<{ tag_name?: string; published_at?: string }>(
        `https://api.github.com/repos/${owner}/${repo}/releases/latest`,
      );
      if (!rel?.tag_name) continue;
      const target = (raw.products || []).find(
        (p: any) => String(p.slug || "").toLowerCase() === repo.toLowerCase(),
      );
      if (target) {
        target.latest_release = {
          ...(typeof target.latest_release === "object"
            ? target.latest_release
            : {}),
          tag_name: rel.tag_name,
          published_at: rel.published_at || new Date().toISOString(),
        };
      }
    }

    raw.generated_at = new Date().toISOString();
    if (raw.organization) {
      raw.organization.public_repos = Math.max(
        raw.organization.public_repos || 0,
        orgRepos.length,
      );
    }
    if (raw.counts) {
      raw.counts.total_repos_in_org_jsonl = raw.all_repos_index.length;
    }

    fs.writeFileSync(GH_JSON_PATH, JSON.stringify(raw, null, 2));
    console.log(
      `[sync] Updated research/github_and_sites.json (${orgRepos.length} org repos, ${updatedProducts} matched products).`,
    );
  }

  // Recompile generated.json + workerCatalog.json
  const compile = spawnSync("bun", ["run", "scripts/compile-data.ts"], {
    stdio: "inherit",
    cwd: ROOT,
  });
  if (compile.status !== 0) {
    process.exit(compile.status || 1);
  }

  // Regenerate PNG OG cards if script exists
  const ogScript = path.join(ROOT, "scripts/generate-og.ts");
  if (fs.existsSync(ogScript)) {
    const og = spawnSync("bun", ["run", "scripts/generate-og.ts"], {
      stdio: "inherit",
      cwd: ROOT,
    });
    if (og.status !== 0) {
      process.exit(og.status || 1);
    }
  }
}

main().catch((err) => {
  console.error("[sync] Fatal error:", err);
  process.exit(1);
});
