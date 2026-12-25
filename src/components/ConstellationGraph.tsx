import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Maximize2, Minus, Plus, RotateCcw } from "lucide-react";
import type {
  ConstellationGraphData,
  GraphLayoutMode,
  GraphNode,
} from "../lib/graphModel";

interface ConstellationGraphProps {
  graph: ConstellationGraphData;
  layoutMode: GraphLayoutMode;
  visibleNodeIds: Set<string>;
  selectedNodeId: string | null;
  searchHighlightIds: Set<string> | null;
  showAllLabels: boolean;
  onSelectNode: (nodeId: string | null) => void;
  onOpenProduct: (slug: string) => void;
}

interface Camera {
  x: number; // world center X
  y: number; // world center Y
  scale: number;
}

interface RenderNodePos {
  x: number;
  y: number;
  tx: number;
  ty: number;
}

export function ConstellationGraph({
  graph,
  layoutMode,
  visibleNodeIds,
  selectedNodeId,
  searchHighlightIds,
  showAllLabels,
  onSelectNode,
  onOpenProduct,
}: ConstellationGraphProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 960, h: 620 });

  const cameraRef = useRef<Camera>({ x: 0, y: 0, scale: 0.92 });
  const targetCameraRef = useRef<Camera>({ x: 0, y: 0, scale: 0.92 });
  const positionsRef = useRef<Map<string, RenderNodePos>>(new Map());
  const avatarImagesRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const dragRef = useRef<{
    mode: "pan" | "node" | null;
    nodeId?: string;
    startX: number;
    startY: number;
    camStartX: number;
    camStartY: number;
    moved: boolean;
  }>({
    mode: null,
    startX: 0,
    startY: 0,
    camStartX: 0,
    camStartY: 0,
    moved: false,
  });
  const pinchRef = useRef<{ dist: number; scale: number } | null>(null);
  const lastClickRef = useRef<{ id: string; at: number } | null>(null);

  // Sync animated node target coordinates whenever graph or layoutMode changes
  useEffect(() => {
    const posMap = positionsRef.current;
    for (const node of graph.nodes) {
      const tx = layoutMode === "orbit" ? node.orbitX : node.x;
      const ty = layoutMode === "orbit" ? node.orbitY : node.y;
      const existing = posMap.get(node.id);
      if (existing) {
        existing.tx = tx;
        existing.ty = ty;
      } else {
        posMap.set(node.id, { x: tx, y: ty, tx, ty });
      }
    }
  }, [graph, layoutMode]);

  // Preload builder avatars for crisp circular portrait rendering on Canvas
  useEffect(() => {
    for (const node of graph.nodes) {
      if (node.kind !== "builder" || !node.builder?.avatar) continue;
      if (avatarImagesRef.current.has(node.id)) continue;
      const img = new Image();
      img.decoding = "async";
      img.src = node.builder.avatar;
      avatarImagesRef.current.set(node.id, img);
    }
  }, [graph.nodes]);

  // ResizeObserver for crisp HiDPI sizing
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({ w: Math.round(rect.width), h: Math.round(rect.height) });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const fitToView = useCallback(() => {
    const visibleNodes = graph.nodes.filter((n) => visibleNodeIds.has(n.id));
    const list = visibleNodes.length > 0 ? visibleNodes : graph.nodes;
    if (list.length === 0) return;

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const n of list) {
      const pos = positionsRef.current.get(n.id);
      const x = pos ? pos.tx : layoutMode === "orbit" ? n.orbitX : n.x;
      const y = pos ? pos.ty : layoutMode === "orbit" ? n.orbitY : n.y;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }

    const spanX = Math.max(240, maxX - minX + 190);
    const spanY = Math.max(240, maxY - minY + 190);
    const pad = size.w < 640 ? 0.86 : 0.9;
    const scale = Math.min(1.35, Math.max(0.32, Math.min((size.w * pad) / spanX, (size.h * pad) / spanY)));

    targetCameraRef.current = {
      x: (minX + maxX) / 2,
      y: (minY + maxY) / 2,
      scale,
    };
  }, [graph.nodes, visibleNodeIds, layoutMode, size.w, size.h]);

  // Fit on initial mount, resize, or layout change
  useEffect(() => {
    fitToView();
  }, [fitToView]);

  // World <-> Screen conversions
  const screenToWorld = useCallback(
    (sx: number, sy: number) => {
      const cam = cameraRef.current;
      return {
        x: (sx - size.w / 2) / cam.scale + cam.x,
        y: (sy - size.h / 2) / cam.scale + cam.y,
      };
    },
    [size.w, size.h],
  );

  const hitTest = useCallback(
    (sx: number, sy: number): GraphNode | null => {
      const { x, y } = screenToWorld(sx, sy);
      const cam = cameraRef.current;
      const hitPad = Math.max(6, 10 / cam.scale);
      // Test builders first so portraits are easy to grab
      let best: GraphNode | null = null;
      let bestDist = Infinity;

      for (const node of graph.nodes) {
        if (!visibleNodeIds.has(node.id)) continue;
        const pos = positionsRef.current.get(node.id);
        const nx = pos ? pos.x : node.x;
        const ny = pos ? pos.y : node.y;
        const d = Math.hypot(x - nx, y - ny);
        const threshold = node.radius + hitPad;
        if (d <= threshold && d < bestDist) {
          best = node;
          bestDist = d;
        }
      }
      return best;
    },
    [graph.nodes, visibleNodeIds, screenToWorld],
  );

  // Active focus set (hover overrides selected for immediate preview; selected stays pinned)
  const focusId = hoveredId || selectedNodeId;
  const focusNeighborSet = useMemo(() => {
    if (!focusId) return null;
    const set = new Set<string>([focusId]);
    const neigh = graph.neighbors.get(focusId);
    if (neigh) {
      for (const n of neigh) set.add(n);
    }
    return set;
  }, [focusId, graph.neighbors]);

  // Main 60fps Canvas render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size.w * dpr);
    canvas.height = Math.round(size.h * dpr);

    let rafId = 0;

    const draw = () => {
      // Smooth camera interpolation
      const cam = cameraRef.current;
      const tCam = targetCameraRef.current;
      cam.x += (tCam.x - cam.x) * 0.16;
      cam.y += (tCam.y - cam.y) * 0.16;
      cam.scale += (tCam.scale - cam.scale) * 0.16;

      // Smooth node position interpolation
      for (const pos of positionsRef.current.values()) {
        pos.x += (pos.tx - pos.x) * 0.16;
        pos.y += (pos.ty - pos.y) * 0.16;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Pure black ground
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, size.w, size.h);

      // Subtle architectural coordinate grid in screen space
      const gridStep = Math.max(36, Math.round(72 * cam.scale));
      const offX = ((size.w / 2 - cam.x * cam.scale) % gridStep + gridStep) % gridStep;
      const offY = ((size.h / 2 - cam.y * cam.scale) % gridStep + gridStep) % gridStep;

      ctx.strokeStyle = "rgba(255, 255, 255, 0.032)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gx = offX; gx < size.w; gx += gridStep) {
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, size.h);
      }
      for (let gy = offY; gy < size.h; gy += gridStep) {
        ctx.moveTo(0, gy);
        ctx.lineTo(size.w, gy);
      }
      ctx.stroke();

      // Enter world transform
      ctx.translate(size.w / 2, size.h / 2);
      ctx.scale(cam.scale, cam.scale);
      ctx.translate(-cam.x, -cam.y);

      // Orbit layout radial guides & layer titles
      if (layoutMode === "orbit") {
        ctx.save();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
        ctx.lineWidth = 1 / cam.scale;
        ctx.setLineDash([4 / cam.scale, 6 / cam.scale]);
        for (const r of [185, 386]) {
          ctx.beginPath();
          ctx.arc(0, 0, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.setLineDash([]);

        ctx.font = `500 ${10 / Math.max(0.65, Math.min(1.1, cam.scale))}px "IBM Plex Mono", monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        for (const ring of graph.stackRings) {
          const lx = Math.cos(ring.midAngle) * 476;
          const ly = Math.sin(ring.midAngle) * 476;
          ctx.fillStyle = "rgba(255, 255, 255, 0.34)";
          ctx.fillText(
            `${ring.index} · ${ring.name.split("&")[0].trim().toUpperCase()}`,
            lx,
            ly,
          );
        }
        ctx.restore();
      } else {
        // Subtle origin crosshair in Constellation mode
        ctx.save();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.055)";
        ctx.lineWidth = 1 / cam.scale;
        ctx.beginPath();
        ctx.arc(0, 0, 210, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Draw edges (dimmed pass first, highlighted pass on top)
      const highlightedEdges: Array<{
        x1: number;
        y1: number;
        x2: number;
        y2: number;
        weight: number;
      }> = [];

      for (const edge of graph.edges) {
        if (!visibleNodeIds.has(edge.source) || !visibleNodeIds.has(edge.target)) {
          continue;
        }
        const p1 = positionsRef.current.get(edge.source);
        const p2 = positionsRef.current.get(edge.target);
        if (!p1 || !p2) continue;

        const isHighlighted =
          focusId !== null &&
          (edge.source === focusId || edge.target === focusId);

        if (isHighlighted) {
          highlightedEdges.push({
            x1: p1.x,
            y1: p1.y,
            x2: p2.x,
            y2: p2.y,
            weight: edge.weight,
          });
          continue;
        }

        const isSearchDimmed =
          searchHighlightIds !== null &&
          !searchHighlightIds.has(edge.source) &&
          !searchHighlightIds.has(edge.target);

        const alpha = focusId
          ? 0.028
          : isSearchDimmed
            ? 0.025
            : 0.11;

        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.lineWidth = (0.75 + edge.weight * 0.2) / cam.scale;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }

      // Highlighted edges on top
      for (const he of highlightedEdges) {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.68)";
        ctx.lineWidth = Math.min(2.2, 0.9 + he.weight * 0.45) / cam.scale;
        ctx.beginPath();
        ctx.moveTo(he.x1, he.y1);
        ctx.lineTo(he.x2, he.y2);
        ctx.stroke();
      }

      // Draw product nodes first, then builder nodes on top
      const drawNode = (node: GraphNode) => {
        if (!visibleNodeIds.has(node.id)) return;
        const pos = positionsRef.current.get(node.id);
        if (!pos) return;

        const isFocused = focusId === node.id;
        const isSelected = selectedNodeId === node.id;
        const isNeighbor = focusNeighborSet ? focusNeighborSet.has(node.id) : true;
        const isSearchMatch =
          searchHighlightIds === null || searchHighlightIds.has(node.id);

        const dimmed =
          (focusId !== null && !isNeighbor) ||
          (focusId === null && !isSearchMatch);

        const alpha = dimmed ? 0.12 : 1;

        ctx.save();
        ctx.globalAlpha = alpha;

        if (node.kind === "product") {
          const r = node.radius * (isFocused ? 1.24 : 1);
          const isFlagshipOrNew =
            node.product?.status === "flagship" || node.product?.status === "new";

          if (isFocused || isSelected) {
            // Subtle precision halo ring
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, r + 6 / cam.scale, 0, Math.PI * 2);
            ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
            ctx.lineWidth = 1 / cam.scale;
            ctx.stroke();
          }

          if (isFlagshipOrNew) {
            // Crisp rotated diamond for Flagship / Dec '26 drops
            ctx.beginPath();
            ctx.moveTo(pos.x, pos.y - r * 1.15);
            ctx.lineTo(pos.x + r * 1.15, pos.y);
            ctx.lineTo(pos.x, pos.y + r * 1.15);
            ctx.lineTo(pos.x - r * 1.15, pos.y);
            ctx.closePath();
            ctx.fillStyle =
              node.product?.status === "flagship"
                ? "#fafafa"
                : "rgba(250, 250, 250, 0.82)";
            ctx.fill();
            ctx.strokeStyle = "#000000";
            ctx.lineWidth = 1.2 / cam.scale;
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
            ctx.fillStyle = isFocused
              ? "#ffffff"
              : "rgba(255, 255, 255, 0.56)";
            ctx.fill();
            ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
            ctx.lineWidth = 0.8 / cam.scale;
            ctx.stroke();
          }

          // Live delta subtle pulse ring if product has live update
          if (
            !dimmed &&
            (node.product?.live?.hasNewRelease ||
              (node.product?.live?.starDelta ?? 0) > 0)
          ) {
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, r + 3.5 / cam.scale, 0, Math.PI * 2);
            ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
            ctx.lineWidth = 0.9 / cam.scale;
            ctx.stroke();
          }
        } else {
          // Builder node with circular portrait
          const r = node.radius * (isFocused ? 1.12 : 1);
          const img = avatarImagesRef.current.get(node.id);

          if (isFocused || isSelected) {
            ctx.beginPath();
            ctx.arc(pos.x, pos.y, r + 5 / cam.scale, 0, Math.PI * 2);
            ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
            ctx.lineWidth = 1.2 / cam.scale;
            ctx.stroke();
          }

          ctx.save();
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();

          ctx.fillStyle = "#141418";
          ctx.fillRect(pos.x - r, pos.y - r, r * 2, r * 2);

          if (img && img.complete && img.naturalWidth > 0) {
            if (!isFocused && !isSelected) {
              ctx.filter = "grayscale(100%) contrast(1.06)";
            }
            ctx.drawImage(img, pos.x - r, pos.y - r, r * 2, r * 2);
            ctx.filter = "none";
          }
          ctx.restore();

          // Outer crisp hairline border
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
          ctx.strokeStyle =
            isFocused || isSelected
              ? "#ffffff"
              : "rgba(255, 255, 255, 0.42)";
          ctx.lineWidth = (isFocused || isSelected ? 1.8 : 1.1) / cam.scale;
          ctx.stroke();
        }

        // Crisp monospace labels
        const shouldLabel =
          isFocused ||
          isSelected ||
          (focusId !== null && isNeighbor) ||
          (searchHighlightIds !== null && isSearchMatch) ||
          showAllLabels ||
          node.kind === "builder" ||
          (node.kind === "product" &&
            (node.product?.status === "flagship" ||
              (node.product?.stars ?? 0) >= 5000 ||
              cam.scale >= 1.18));

        if (shouldLabel && !dimmed) {
          const fontSize =
            (node.kind === "builder" ? 10.5 : 10) /
            Math.max(0.7, Math.min(1.25, cam.scale));
          ctx.font = `${isFocused || isSelected ? "600" : "400"} ${fontSize}px "IBM Plex Mono", monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "top";
          const labelY = pos.y + node.radius + 5 / cam.scale;
          const text = node.label;

          // Subtle dark backing for legibility over crossing edges
          const metrics = ctx.measureText(text);
          const padX = 3.5 / cam.scale;
          const padY = 1.5 / cam.scale;
          ctx.fillStyle = "rgba(0, 0, 0, 0.78)";
          ctx.fillRect(
            pos.x - metrics.width / 2 - padX,
            labelY - padY,
            metrics.width + padX * 2,
            fontSize + padY * 2,
          );

          ctx.fillStyle =
            isFocused || isSelected
              ? "#ffffff"
              : node.kind === "builder"
                ? "rgba(255, 255, 255, 0.86)"
                : "rgba(255, 255, 255, 0.66)";
          ctx.fillText(text, pos.x, labelY);
        }

        ctx.restore();
      };

      for (const n of graph.nodes) {
        if (n.kind === "product") drawNode(n);
      }
      for (const n of graph.nodes) {
        if (n.kind === "builder") drawNode(n);
      }

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [
    graph,
    layoutMode,
    visibleNodeIds,
    selectedNodeId,
    hoveredId,
    focusId,
    focusNeighborSet,
    searchHighlightIds,
    showAllLabels,
    size.w,
    size.h,
  ]);

  // Pointer & Wheel interaction handlers
  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      const rect = e.currentTarget.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const before = screenToWorld(sx, sy);

      const factor = e.deltaY < 0 ? 1.14 : 0.88;
      const nextScale = Math.min(3.2, Math.max(0.28, targetCameraRef.current.scale * factor));
      targetCameraRef.current = {
        scale: nextScale,
        x: before.x - (sx - size.w / 2) / nextScale,
        y: before.y - (sy - size.h / 2) / nextScale,
      };
    },
    [screenToWorld, size.w, size.h],
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.button !== 0) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const hit = hitTest(sx, sy);

      e.currentTarget.setPointerCapture(e.pointerId);
      if (hit) {
        dragRef.current = {
          mode: "node",
          nodeId: hit.id,
          startX: sx,
          startY: sy,
          camStartX: targetCameraRef.current.x,
          camStartY: targetCameraRef.current.y,
          moved: false,
        };
      } else {
        dragRef.current = {
          mode: "pan",
          startX: sx,
          startY: sy,
          camStartX: targetCameraRef.current.x,
          camStartY: targetCameraRef.current.y,
          moved: false,
        };
      }
    },
    [hitTest],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      const drag = dragRef.current;

      if (drag.mode === "pan") {
        const dx = sx - drag.startX;
        const dy = sy - drag.startY;
        if (Math.hypot(dx, dy) > 4) drag.moved = true;
        const cam = targetCameraRef.current;
        targetCameraRef.current = {
          ...cam,
          x: drag.camStartX - dx / cam.scale,
          y: drag.camStartY - dy / cam.scale,
        };
        return;
      }

      if (drag.mode === "node" && drag.nodeId) {
        const dx = sx - drag.startX;
        const dy = sy - drag.startY;
        if (Math.hypot(dx, dy) > 5) {
          drag.moved = true;
          const world = screenToWorld(sx, sy);
          const pos = positionsRef.current.get(drag.nodeId);
          if (pos) {
            pos.tx = world.x;
            pos.ty = world.y;
          }
        }
        return;
      }

      const hit = hitTest(sx, sy);
      setHoveredId(hit ? hit.id : null);
    },
    [hitTest, screenToWorld],
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const drag = dragRef.current;
      const rect = e.currentTarget.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;

      if (!drag.moved) {
        const hit = hitTest(sx, sy);
        if (hit) {
          const now = Date.now();
          if (
            hit.kind === "product" &&
            hit.product &&
            lastClickRef.current &&
            lastClickRef.current.id === hit.id &&
            now - lastClickRef.current.at < 360
          ) {
            onOpenProduct(hit.product.slug);
          } else {
            onSelectNode(hit.id === selectedNodeId ? null : hit.id);
          }
          lastClickRef.current = { id: hit.id, at: now };
        } else {
          onSelectNode(null);
        }
      }

      dragRef.current.mode = null;
      dragRef.current.nodeId = undefined;
    },
    [hitTest, onOpenProduct, onSelectNode, selectedNodeId],
  );

  // Two-finger touch pinch-to-zoom support on mobile
  const handleTouchStart = useCallback((e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 2) {
      const [a, b] = [e.touches[0], e.touches[1]];
      pinchRef.current = {
        dist: Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY),
        scale: targetCameraRef.current.scale,
      };
    }
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 2 && pinchRef.current) {
      const [a, b] = [e.touches[0], e.touches[1]];
      const dist = Math.hypot(b.clientX - a.clientX, b.clientY - a.clientY);
      const ratio = dist / Math.max(10, pinchRef.current.dist);
      targetCameraRef.current = {
        ...targetCameraRef.current,
        scale: Math.min(3.2, Math.max(0.28, pinchRef.current.scale * ratio)),
      };
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    pinchRef.current = null;
  }, []);

  const zoomBy = (mult: number) => {
    targetCameraRef.current = {
      ...targetCameraRef.current,
      scale: Math.min(3.2, Math.max(0.28, targetCameraRef.current.scale * mult)),
    };
  };

  return (
    <div
      ref={containerRef}
      className="relative h-[64vh] min-h-[480px] max-h-[820px] w-full overflow-hidden border border-white/[0.12] bg-black select-none"
    >
      <canvas
        ref={canvasRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => setHoveredId(null)}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={`h-full w-full touch-none ${
          hoveredId ? "cursor-pointer" : "cursor-grab active:cursor-grabbing"
        }`}
      />

      {/* Minimal zoom & reset control rail */}
      <div className="absolute top-3 right-3 flex flex-col border border-white/[0.14] bg-black/85 backdrop-blur-md">
        <button
          type="button"
          onClick={() => zoomBy(1.25)}
          aria-label="Zoom in"
          title="Zoom in"
          className="flex h-8 w-8 cursor-pointer items-center justify-center border-b border-white/[0.08] text-white/60 transition-colors hover:bg-white/[0.06] hover:text-white"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => zoomBy(0.8)}
          aria-label="Zoom out"
          title="Zoom out"
          className="flex h-8 w-8 cursor-pointer items-center justify-center border-b border-white/[0.08] text-white/60 transition-colors hover:bg-white/[0.06] hover:text-white"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={fitToView}
          aria-label="Fit graph to view"
          title="Reset & fit view"
          className="flex h-8 w-8 cursor-pointer items-center justify-center text-white/60 transition-colors hover:bg-white/[0.06] hover:text-white"
        >
          {selectedNodeId ? (
            <RotateCcw className="h-3.5 w-3.5" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {/* Subtle legend top-left */}
      <div className="pointer-events-none absolute top-3 left-3 hidden sm:flex items-center gap-4 border border-white/[0.1] bg-black/80 px-3 py-1.5 font-mono-tech text-[10px] text-white/66 backdrop-blur-md">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border border-white/60 bg-white/15" />
          Builder
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rotate-45 bg-white" />
          Flagship / Dec &rsquo;26
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-white/55" />
          Release
        </span>
        <span className="text-white/58">· Drag to pan · Scroll to zoom</span>
      </div>
    </div>
  );
}
