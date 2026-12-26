import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  useNavigate,
  useRouter,
  useRouterState,
} from "@tanstack/react-router";
import { NuqsAdapter } from "nuqs/adapters/tanstack-router";
import { useQueryStates } from "nuqs";
import { CommandPalette } from "./components/CommandPalette";
import { Footer } from "./components/Footer";
import { Navbar } from "./components/Navbar";
import { ProductDrawer } from "./components/ProductDrawer";
import { ShortcutsModal } from "./components/ShortcutsModal";
import { useAnomalyDataset } from "./data/anomalyQuery";
import type { BuilderProfile } from "./data/types";
import {
  canPopTrackedDrawerEntry,
  decideProductCloseMode,
  decideProductOpenMode,
} from "./lib/productHistory";
import {
  ProductNavProvider,
  safeDecodeURIComponent,
} from "./lib/productNavContext";
import { itemParser } from "./lib/urlState";
import { FeedPage } from "./routes/FeedPage";
import { GraphPage } from "./routes/GraphPage";
import { IndexPage } from "./routes/IndexPage";
import { MediaPage } from "./routes/MediaPage";
import { StackPage } from "./routes/StackPage";
import { TeamPage } from "./routes/TeamPage";

function isTypingTarget(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if ((el as HTMLElement).isContentEditable) return true;
  return false;
}

function RootShell() {
  const router = useRouter();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { dataset, isLiveSynced, syncedAgo } = useAnomalyDataset();
  const [{ item: selectedSlug, product: productQuerySlug }, setProductParams] =
    useQueryStates({
      item: itemParser,
      product: itemParser,
    });

  // Sync /p/<slug> or /?product=<slug> seamlessly into the ProductDrawer
  const pathProductSlug = useMemo(() => {
    const m = pathname.match(/^\/p\/([^/]+)$/i);
    return m?.[1] ? safeDecodeURIComponent(m[1]) : null;
  }, [pathname]);

  const effectiveSlug = selectedSlug || productQuerySlug || pathProductSlug;
  const pushedDrawerOriginRef = useRef<{
    index: number;
    pathname: string;
  } | null>(null);

  useEffect(() => {
    if (!effectiveSlug) {
      pushedDrawerOriginRef.current = null;
    }
  }, [effectiveSlug]);

  const openProduct = useCallback(
    (slug: string) => {
      const mode = decideProductOpenMode({
        slug,
        currentPathSlug: pathProductSlug,
        currentEffectiveSlug: effectiveSlug,
      });

      if (mode.kind === "path-replace") {
        navigate({
          to: "/p/$slug",
          params: { slug: mode.slug },
          search: (prev: Record<string, unknown>) => ({
            ...prev,
            item: undefined,
            product: undefined,
          }),
          replace: true,
        });
        return;
      }

      if (mode.kind === "query-push") {
        const currentIndex = router.history.location.state.__TSR_index ?? 0;
        pushedDrawerOriginRef.current = {
          index: currentIndex,
          pathname,
        };
        setProductParams(
          { item: mode.slug, product: null },
          { history: "push", scroll: false },
        );
        return;
      }

      setProductParams(
        { item: mode.slug, product: null },
        { history: "replace", scroll: false },
      );
    },
    [pathProductSlug, effectiveSlug, pathname, router, navigate, setProductParams],
  );

  const closeProduct = useCallback(() => {
    const origin = pushedDrawerOriginRef.current;
    const currentIndex = router.history.location.state.__TSR_index ?? null;
    const canPop = canPopTrackedDrawerEntry({
      pushedFromIndex: origin?.index ?? null,
      currentHistoryIndex: currentIndex,
      pushedPathname: origin?.pathname ?? null,
      currentPathname: pathname,
    });
    const mode = decideProductCloseMode({
      currentPathSlug: pathProductSlug,
      canPopDrawerHistory: canPop,
    });

    pushedDrawerOriginRef.current = null;

    if (mode.kind === "path-to-index") {
      navigate({
        to: "/",
        search: (prev: Record<string, unknown>) => ({
          ...prev,
          item: undefined,
          product: undefined,
        }),
        replace: true,
      });
      return;
    }

    if (mode.kind === "history-back") {
      router.history.back();
      return;
    }

    setProductParams(
      { item: null, product: null },
      { history: "replace", scroll: false },
    );
  }, [pathProductSlug, pathname, router, navigate, setProductParams]);

  const builderMap = useMemo(() => {
    const map = new Map<string, BuilderProfile>();
    for (const b of dataset.builders) {
      map.set(b.handle.toLowerCase(), b);
    }
    return map;
  }, [dataset.builders]);

  const selectedProduct = useMemo(() => {
    if (!effectiveSlug) return null;
    const target = effectiveSlug.toLowerCase();
    return (
      dataset.products.find((p) => p.slug.toLowerCase() === target) || null
    );
  }, [dataset.products, effectiveSlug]);

  const [showTop, setShowTop] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [gChordActive, setGChordActive] = useState(false);
  const gChordTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 720);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Global keyboard navigation: Cmd+K, ?, and g-chords (g i / g f / g t / g m / g s / g g)
  useEffect(() => {
    const clearChord = () => {
      if (gChordTimerRef.current) {
        window.clearTimeout(gChordTimerRef.current);
        gChordTimerRef.current = null;
      }
      setGChordActive(false);
    };

    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        clearChord();
        setShortcutsOpen(false);
        setCommandOpen((o) => !o);
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTypingTarget(document.activeElement)) return;
      if (commandOpen) return;

      if (e.key === "?") {
        e.preventDefault();
        clearChord();
        setShortcutsOpen((o) => !o);
        return;
      }

      if (shortcutsOpen) return;

      // Handle second key of `g <x>` chord
      if (gChordTimerRef.current !== null) {
        const k = e.key.toLowerCase();
        const map: Record<string, "/" | "/feed" | "/team" | "/media" | "/stack" | "/graph"> = {
          i: "/",
          f: "/feed",
          t: "/team",
          m: "/media",
          s: "/stack",
          g: "/graph",
        };
        if (map[k]) {
          e.preventDefault();
          clearChord();
          pushedDrawerOriginRef.current = null;
          navigate({
            to: map[k],
            search: (prev: Record<string, unknown>) => ({
              ...prev,
              item: undefined,
              product: undefined,
            }),
          });
          return;
        }
        clearChord();
      }

      if (e.key === "g" && !e.shiftKey) {
        e.preventDefault();
        setGChordActive(true);
        gChordTimerRef.current = window.setTimeout(() => {
          gChordTimerRef.current = null;
          setGChordActive(false);
        }, 900);
      }
    };

    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      clearChord();
    };
  }, [commandOpen, shortcutsOpen, selectedProduct, navigate, closeProduct]);

  const isOverlayOpen = Boolean(selectedProduct || commandOpen || shortcutsOpen);
  const productNavValue = useMemo(
    () => ({
      effectiveSlug,
      isOverlayOpen,
      openProduct,
      closeProduct,
    }),
    [effectiveSlug, isOverlayOpen, openProduct, closeProduct],
  );

  return (
    <ProductNavProvider value={productNavValue}>
      <div className="flex min-h-screen flex-col bg-black text-white">
        <Navbar
          totalProducts={dataset.stats.indexedProducts}
          totalDispatches={dataset.stats.dispatchesCount}
          isLiveSynced={isLiveSynced}
          syncedAgo={syncedAgo}
          onOpenCommand={() => setCommandOpen(true)}
          onOpenShortcuts={() => setShortcutsOpen(true)}
        />
        <main className="flex-1">
          <Outlet />
        </main>
        <Footer />

        {/* Subtle chord indicator when `g` is pressed */}
        {gChordActive && (
          <div
            aria-live="polite"
            className="fixed bottom-5 left-5 z-40 border border-white/25 bg-[#08080a]/95 px-3 py-2 font-mono-tech text-[11px] text-white/80 shadow-xl backdrop-blur-md sm:bottom-7 sm:left-7"
          >
            <span className="mr-2 border border-white/30 px-1 py-0.5 text-white">
              g
            </span>
            <span className="text-white/66">
              i Index · f Feed · t Team · m Films · s Stack · g Graph
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Back to top"
          className={`fixed right-5 bottom-5 z-30 flex h-9 w-9 cursor-pointer items-center justify-center border border-white/[0.16] bg-black/85 text-white/65 backdrop-blur-md transition-all duration-200 hover:border-white/50 hover:text-white sm:right-7 sm:bottom-7 ${
            showTop && !selectedProduct && !commandOpen && !shortcutsOpen
              ? "translate-y-0 opacity-100"
              : "pointer-events-none translate-y-2 opacity-0"
          }`}
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>

        <ProductDrawer
          product={selectedProduct}
          allProducts={dataset.products}
          builderMap={builderMap}
          dispatches={dataset.dispatches}
          isTopMost={!commandOpen && !shortcutsOpen}
          onSelectSlug={openProduct}
          onClose={closeProduct}
        />
        <CommandPalette
          open={commandOpen}
          dataset={dataset}
          onSelectProduct={openProduct}
          onClose={() => setCommandOpen(false)}
        />
        <ShortcutsModal
          open={shortcutsOpen}
          isTopMost={!commandOpen}
          onClose={() => setShortcutsOpen(false)}
        />
      </div>
    </ProductNavProvider>
  );
}

function RootLayout() {
  return (
    <NuqsAdapter>
      <RootShell />
    </NuqsAdapter>
  );
}

function IndexRouteComponent() {
  const { dataset, isLiveSynced, syncedAgo, liveChangeCount } =
    useAnomalyDataset();
  const builderMap = useMemo(() => {
    const map = new Map<string, BuilderProfile>();
    for (const b of dataset.builders) map.set(b.handle.toLowerCase(), b);
    return map;
  }, [dataset.builders]);
  return (
    <IndexPage
      dataset={dataset}
      builderMap={builderMap}
      isLiveSynced={isLiveSynced}
      syncedAgo={syncedAgo}
      liveChangeCount={liveChangeCount}
    />
  );
}

function FeedRouteComponent() {
  const { dataset } = useAnomalyDataset();
  return <FeedPage dataset={dataset} />;
}

function TeamRouteComponent() {
  const { dataset } = useAnomalyDataset();
  return <TeamPage dataset={dataset} />;
}

function MediaRouteComponent() {
  const { dataset } = useAnomalyDataset();
  return <MediaPage dataset={dataset} />;
}

function StackRouteComponent() {
  const { dataset } = useAnomalyDataset();
  return <StackPage dataset={dataset} />;
}

function GraphRouteComponent() {
  const { dataset } = useAnomalyDataset();
  return <GraphPage dataset={dataset} />;
}

const rootRoute = createRootRoute({
  component: RootLayout,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: IndexRouteComponent,
});

const productDeepLinkRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/p/$slug",
  component: IndexRouteComponent,
});

const feedRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/feed",
  component: FeedRouteComponent,
});

const teamRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/team",
  component: TeamRouteComponent,
});

const mediaRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/media",
  component: MediaRouteComponent,
});

const stackRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/stack",
  component: StackRouteComponent,
});

const graphRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/graph",
  component: GraphRouteComponent,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  productDeepLinkRoute,
  feedRoute,
  teamRoute,
  mediaRoute,
  stackRoute,
  graphRoute,
]);

export const router = createRouter({
  routeTree,
  defaultPreload: "intent",
  scrollRestoration: true,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
