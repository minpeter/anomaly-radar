export type ProductCategory =
  | "Flagship"
  | "Core Stack"
  | "Native Apps"
  | "Agent Tools"
  | "Systems & Blood"
  | "Dev & Infra"
  | "Creative & Media"
  | "Labs & Arcade";

export type ProductStatus = "flagship" | "new" | "active" | "experimental" | "archived";

export interface BuilderCredit {
  handle: string;
  name: string;
  commits?: number;
}

export interface ProductItem {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: ProductCategory;
  status: ProductStatus;
  featured?: boolean;
  stars: number;
  forks: number;
  language: string;
  license: string | null;
  latestRelease: string | null;
  pushedAt: string;
  createdAt: string;
  homepage: string | null;
  githubUrl: string | null;
  xUrl: string | null;
  builders: BuilderCredit[];
  wordmark: string | null;
  logo: string | null;
  heroImage: string | null;
  gallery: string[];
  video: string | null;
  highlights: string[];
  topics: string[];
  stackLayer?: string;
  live?: ProductLiveOverlay;
}

export interface ProductLiveOverlay {
  starDelta: number;
  forkDelta: number;
  hasNewRelease: boolean;
  liveRelease?: string | null;
  recentlyPushed: boolean;
  isNewlyDiscovered?: boolean;
  latestCommitMessage?: string | null;
  latestCommitAt?: string | null;
}

export interface LiveRepoSnapshot {
  fullName: string;
  name: string;
  owner: string;
  stars: number;
  forks: number;
  pushedAt: string;
  createdAt?: string;
  description?: string | null;
  language?: string | null;
  homepage?: string | null;
  htmlUrl: string;
  latestRelease?: string | null;
  latestReleaseAt?: string | null;
  topics?: string[];
  archived?: boolean;
}

export interface LiveXPost {
  id: string;
  handle: string;
  text: string;
  url: string;
  createdAt: string;
}

export interface LiveSourceStatus {
  state: "ok" | "cached" | "degraded" | "skipped";
  checkedAt: string;
  note?: string;
  rateLimitRemaining?: number | null;
}

export interface LiveSnapshot {
  version: 1;
  syncedAt: string;
  baselineGeneratedAt: string;
  repos: Record<string, LiveRepoSnapshot>;
  newRepos: LiveRepoSnapshot[];
  xPosts: LiveXPost[];
  builderActivity: Record<
    string,
    {
      login: string;
      latestPushAt: string | null;
      latestRepo: string | null;
      recentPushCount: number;
    }
  >;
  sources: {
    github: LiveSourceStatus;
    x: LiveSourceStatus;
  };
}

export interface WorkerCatalogProduct {
  slug: string;
  name: string;
  tagline: string;
  category: ProductCategory;
  status: ProductStatus;
  stars: number;
  forks: number;
  language: string;
  latestRelease: string | null;
  pushedAt: string;
  githubUrl: string | null;
  homepage: string | null;
  heroImage: string | null;
  logo: string | null;
  builders: Array<{ handle: string; name: string }>;
  stackLayer?: string;
}

export interface WorkerCatalogBuilder {
  handle: string;
  githubLogin: string | null;
  name: string;
  role: string;
  bio: string;
  avatar: string;
  productSlugs: string[];
  isOrg?: boolean;
}

export interface WorkerCatalog {
  generatedAt: string;
  asOfDate: string;
  stats: AnomalyDataset["stats"];
  products: WorkerCatalogProduct[];
  builders: WorkerCatalogBuilder[];
}

export interface BuilderProfile {
  handle: string;
  githubLogin: string | null;
  name: string;
  role: string;
  bio: string;
  avatar: string;
  followers: number | null;
  website: string | null;
  location: string | null;
  xUrl: string | null;
  githubUrl: string | null;
  productSlugs: string[];
  postCount: number;
  isOrg?: boolean;
}

export interface DispatchItem {
  id: string;
  date: string;
  builderHandle: string;
  builderName: string;
  builderAvatar: string;
  productSlug: string | null;
  productName: string;
  summary: string;
  tweetUrl: string;
  externalLinks: string[];
  mediaType: "video" | "image" | "none";
  thumbnail: string | null;
  video: string | null;
}

export interface MediaAssetItem {
  id: string;
  title: string;
  subtitle: string;
  productSlug: string | null;
  kind: "video" | "screenshot" | "logo" | "brand";
  src: string;
  poster?: string | null;
  url?: string | null;
}

export interface StackLayer {
  id: string;
  index: string;
  name: string;
  subtitle: string;
  description: string;
  productSlugs: string[];
}

export interface AnomalyDataset {
  generatedAt: string;
  asOfDate: string;
  stats: {
    totalOrgRepos: number;
    indexedProducts: number;
    totalStars: number;
    buildersCount: number;
    dispatchesCount: number;
    localAssetsCount: number;
    videosCount: number;
  };
  products: ProductItem[];
  builders: BuilderProfile[];
  dispatches: DispatchItem[];
  mediaVault: MediaAssetItem[];
  stackLayers: StackLayer[];
}
