import {
  parseAsBoolean,
  parseAsString,
  parseAsStringLiteral,
} from "nuqs";

export const SORT_OPTIONS = ["featured", "stars", "recent", "name"] as const;
export type SortOption = (typeof SORT_OPTIONS)[number];

export const VIEW_OPTIONS = ["grid", "table"] as const;
export type ViewOption = (typeof VIEW_OPTIONS)[number];

export const STATUS_OPTIONS = [
  "all",
  "new",
  "flagship",
  "active",
  "experimental",
  "shipped",
  "archived",
] as const;
export type StatusFilter = (typeof STATUS_OPTIONS)[number];

export const MEDIA_KIND_OPTIONS = [
  "all",
  "video",
  "screenshot",
  "logo",
  "brand",
] as const;
export type MediaKindFilter = (typeof MEDIA_KIND_OPTIONS)[number];

export const FEED_MEDIA_OPTIONS = ["all", "video", "image"] as const;
export type FeedMediaFilter = (typeof FEED_MEDIA_OPTIONS)[number];

export const GRAPH_LAYOUT_OPTIONS = ["constellation", "orbit"] as const;
export type GraphLayoutOption = (typeof GRAPH_LAYOUT_OPTIONS)[number];

export const catalogParsers = {
  q: parseAsString.withDefault(""),
  cat: parseAsString.withDefault("all"),
  builder: parseAsString.withDefault("all"),
  lang: parseAsString.withDefault("all"),
  status: parseAsStringLiteral(STATUS_OPTIONS).withDefault("all"),
  sort: parseAsStringLiteral(SORT_OPTIONS).withDefault("featured"),
  view: parseAsStringLiteral(VIEW_OPTIONS).withDefault("grid"),
  videoOnly: parseAsBoolean.withDefault(false),
  liveOnly: parseAsBoolean.withDefault(false),
};

export const feedParsers = {
  q: parseAsString.withDefault(""),
  builder: parseAsString.withDefault("all"),
  media: parseAsStringLiteral(FEED_MEDIA_OPTIONS).withDefault("all"),
};

export const mediaParsers = {
  q: parseAsString.withDefault(""),
  media: parseAsStringLiteral(MEDIA_KIND_OPTIONS).withDefault("all"),
};

export const graphParsers = {
  mode: parseAsStringLiteral(GRAPH_LAYOUT_OPTIONS).withDefault("constellation"),
  node: parseAsString,
  cat: parseAsString.withDefault("all"),
  layer: parseAsString.withDefault("all"),
  collab: parseAsBoolean.withDefault(false),
  labels: parseAsBoolean.withDefault(false),
  q: parseAsString.withDefault(""),
};

export const itemParser = parseAsString;
