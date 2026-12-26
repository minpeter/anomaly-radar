import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { ProductTable } from "./ProductTable";
import type { BuilderProfile, ProductItem } from "../data/types";

const MOCK_BUILDERS = new Map<string, BuilderProfile>([
  [
    "lukeparkerdev",
    {
      handle: "LukeParkerDev",
      githubLogin: "LukeParkerDev",
      name: "Luke Parker",
      role: "Core Engineer",
      bio: "Systems & agent tooling",
      avatar: "/assets/avatars/LukeParkerDev.jpg",
      followers: 12000,
      website: null,
      location: null,
      xUrl: "https://x.com/LukeParkerDev",
      githubUrl: "https://github.com/LukeParkerDev",
      productSlugs: ["opencode"],
      postCount: 24,
    },
  ],
  [
    "kitlangton",
    {
      handle: "kitlangton",
      githubLogin: "kitlangton",
      name: "Kit Langton",
      role: "Native Apps",
      bio: "Local-first macOS & Rust tools",
      avatar: "/assets/avatars/kitlangton.jpg",
      followers: 18000,
      website: null,
      location: null,
      xUrl: "https://x.com/kitlangton",
      githubUrl: "https://github.com/kitlangton",
      productSlugs: ["hex"],
      postCount: 19,
    },
  ],
  [
    "thdxr",
    {
      handle: "thdxr",
      githubLogin: "thdxr",
      name: "Dax Raad",
      role: "Co-founder",
      bio: "OpenCode & SST",
      avatar: "/assets/avatars/thdxr.jpg",
      followers: 45000,
      website: null,
      location: null,
      xUrl: "https://x.com/thdxr",
      githubUrl: "https://github.com/thdxr",
      productSlugs: ["sst", "openauth"],
      postCount: 41,
    },
  ],
]);

const MOCK_PRODUCTS: ProductItem[] = [
  {
    slug: "opencode",
    name: "OpenCode",
    tagline: "The open source coding agent for any model — Terminal, Native Desktop & SDK.",
    description: "Open source coding agent.",
    category: "Flagship",
    status: "flagship",
    featured: true,
    stars: 236200,
    forks: 14200,
    language: "Rust",
    license: "MIT",
    latestRelease: "v2.6.7",
    pushedAt: "2026-12-25T10:00:00Z",
    createdAt: "2025-05-01T00:00:00Z",
    homepage: "https://opencode.ai",
    githubUrl: "https://github.com/anomalyco/opencode",
    xUrl: "https://x.com/opencode",
    builders: [{ handle: "LukeParkerDev", name: "Luke Parker", commits: 420 }],
    wordmark: "/assets/brand/opencode-wordmark-dark.svg",
    logo: "/assets/logos/opencode.png",
    heroImage: null,
    gallery: [],
    video: "/assets/brand/antarctica-title.m4v",
    highlights: ["Multi-provider", "Native Desktop"],
    topics: ["agent", "coding", "rust"],
    live: {
      starDelta: 1520,
      forkDelta: 84,
      hasNewRelease: true,
      recentlyPushed: true,
    },
  },
  {
    slug: "hex",
    name: "Hex",
    tagline: "Free, local-first voice dictation for macOS, Windows & Linux.",
    description: "Local voice dictation.",
    category: "Native Apps",
    status: "active",
    stars: 11800,
    forks: 620,
    language: "Rust",
    license: "MIT",
    latestRelease: "v3.9.1",
    pushedAt: "2026-12-24T19:00:00Z",
    createdAt: "2025-02-01T00:00:00Z",
    homepage: null,
    githubUrl: "https://github.com/kitlangton/Hex",
    xUrl: null,
    builders: [{ handle: "kitlangton", name: "Kit Langton", commits: 280 }],
    wordmark: null,
    logo: "/assets/logos/hex.svg",
    heroImage: null,
    gallery: [],
    video: "/assets/brand/rebase-title.mp4",
    highlights: ["Offline Whisper", "Instant paste"],
    topics: ["voice", "macos", "rust"],
    live: {
      starDelta: 597,
      forkDelta: 22,
      hasNewRelease: false,
      recentlyPushed: true,
    },
  },
  {
    slug: "sst",
    name: "SST",
    tagline: "Build full-stack apps on your own infrastructure with Ion.",
    description: "Infrastructure as code.",
    category: "Core Stack",
    status: "active",
    stars: 26400,
    forks: 1940,
    language: "Go",
    license: "MIT",
    latestRelease: "v3.14.0",
    pushedAt: "2026-12-22T15:30:00Z",
    createdAt: "2020-07-01T00:00:00Z",
    homepage: "https://sst.dev",
    githubUrl: "https://github.com/sst/sst",
    xUrl: null,
    builders: [{ handle: "thdxr", name: "Dax Raad", commits: 910 }],
    wordmark: null,
    logo: "/assets/logos/sst.svg",
    heroImage: null,
    gallery: [],
    video: null,
    highlights: ["Zero-config Live Dev", "Multi-cloud"],
    topics: ["infra", "typescript", "go"],
  },
];

const meta: Meta<typeof ProductTable> = {
  title: "Index/ProductTable",
  component: ProductTable,
  tags: ["autodocs"],
  args: {
    products: MOCK_PRODUCTS,
    builderMap: MOCK_BUILDERS,
    onSelect: fn(),
  },
};

export default meta;
type Story = StoryObj<typeof ProductTable>;

export const CatalogLedger: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Hex")).toBeVisible();
    await expect(canvas.getByText("SST")).toBeVisible();
    const productHeader = canvas.getByRole("columnheader", { name: /Product/i });
    await userEvent.click(productHeader);
    await userEvent.click(canvas.getByText("Hex"));
    await expect(args.onSelect).toHaveBeenCalledWith("hex");
  },
};
