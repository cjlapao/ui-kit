import { useCallback, useEffect, useRef, useState } from "react";
import {
  labelMaxWidth,
  labelPalette,
  parseColor,
  paintLabelPanel,
  placeLabels,
  type KeepOut,
  type LabelEntry,
} from "../../../../common/labels";
import { TRUE_COLOR_HEX } from "../chart/engine/theme";
import type { TrueColor } from "../../theme/Theme";
import {
  fitNetwork,
  zoomAt,
  type NetworkModel,
  type PositionedNode,
} from "./model";
import type { NetworkGraphViewport } from "./types";

// One chip font for every canvas label in the kit, so zoom graduates text identically.
const LABEL_FONT = "12px Inter, system-ui, sans-serif";
// A computed background counts as no surface only when it is truly empty — the shared
// parser knows every notation Chrome answers with, alpha zero included.
const noSurface = (value: string) => !value || value === "transparent" || parseColor(value)?.[3] === 0;

interface CanvasOptions {
  active: boolean;
  model: NetworkModel;
  nodes: PositionedNode[];
  visible: Set<string>;
  selected: string | null;
  focused: string | null;
  /** Node under the pointer: preview ring + label + un-dim, never selection. */
  hovered: string | null;
  highlighted: Set<string>;
  tone: TrueColor;
  showLabels: boolean;
  onViewportChange?: (view: NetworkGraphViewport) => void;
}

export function useNetworkCanvas(options: CanvasOptions) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const view = useRef<NetworkGraphViewport>({ x: 0, y: 0, zoom: 1 });
  const size = useRef({ width: 1, height: 1 });
  const latest = useRef(options);
  const frame = useRef<number | null>(null);
  const [zoom, setZoom] = useState(1);
  const colors = useRef(new Map<string, string>());
  const textColor = useRef("#737373");
  const backgroundColor = useRef("#ffffff");

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const {
      model,
      nodes,
      visible,
      selected,
      focused,
      hovered,
      highlighted,
      tone,
      showLabels,
    } = latest.current;
    const { width, height } = size.current;
    const v = view.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (
      canvas.width !== Math.round(width * dpr) ||
      canvas.height !== Math.round(height * dpr)
    ) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.translate(v.x, v.y);
    ctx.scale(v.zoom, v.zoom);
    const groupTones = new Map(model.groups.map((g) => [g.id, g.tone]));
    const color = (t: TrueColor) => colors.current.get(t) ?? TRUE_COLOR_HEX[t];
    const nodeTone = (n: PositionedNode) =>
      n.tone ?? groupTones.get(n.community ?? "") ?? tone;
    const neighbors =
      selected !== null ? model.adjacency.get(selected) : undefined;
    const pathNodes = new Set<string>();
    if (highlighted.size)
      for (const edge of model.edges)
        if (highlighted.has(edge.id)) {
          pathNodes.add(edge.source);
          pathNodes.add(edge.target);
        }
    // Group edge strokes by paint to avoid a Canvas draw call for every edge.
    const batches = new Map<
      string,
      { color: string; active: boolean; edges: typeof model.edges }
    >();
    for (const edge of model.edges) {
      if (!visible.has(edge.source) || !visible.has(edge.target)) continue;
      const active =
        highlighted.has(edge.id) ||
        (selected !== null &&
          (edge.source === selected || edge.target === selected));
      const stroke = color(edge.tone ?? nodeTone(edge.from));
      const key = `${stroke}:${active}`;
      const batch = batches.get(key) ?? { color: stroke, active, edges: [] };
      batch.edges.push(edge);
      batches.set(key, batch);
    }
    for (const active of [false, true])
      for (const batch of batches.values()) {
        if (batch.active !== active) continue;
        ctx.beginPath();
        ctx.strokeStyle = batch.color;
        ctx.globalAlpha = active
          ? 0.95
          : selected !== null || highlighted.size
            ? 0.08
            : 0.28;
        ctx.lineWidth = (active ? 1.8 : 0.7) / v.zoom;
        for (const edge of batch.edges) {
          if (edge.source === edge.target) {
            ctx.moveTo(edge.from.x + 12, edge.from.y - 10);
            ctx.arc(edge.from.x, edge.from.y - 10, 12, 0, Math.PI * 2);
          } else {
            ctx.moveTo(edge.from.x, edge.from.y);
            ctx.lineTo(edge.to.x, edge.to.y);
          }
        }
        ctx.stroke();
      }
    for (const node of nodes) {
      const sx = node.x * v.zoom + v.x,
        sy = node.y * v.zoom + v.y;
      if (sx < -50 || sx > width + 50 || sy < -50 || sy > height + 50) continue;
      const active =
        node.id === selected ||
        node.id === focused ||
        node.id === hovered ||
        neighbors?.has(node.id) ||
        pathNodes.has(node.id);
      ctx.globalAlpha =
        selected !== null || highlighted.size ? (active ? 1 : 0.22) : 1;
      ctx.fillStyle = color(nodeTone(node));
      ctx.beginPath();
      ctx.arc(
        node.x,
        node.y,
        Math.max(node.radius, 1.5 / v.zoom),
        0,
        Math.PI * 2,
      );
      ctx.fill();
      if (node.id === selected || node.id === focused) {
        ctx.strokeStyle = color(nodeTone(node));
        ctx.lineWidth = 1.5 / v.zoom;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius + 4 / v.zoom, 0, Math.PI * 2);
        ctx.stroke();
      } else if (node.id === hovered) {
        // Softer preview ring; selected/focused keep theirs alone.
        ctx.strokeStyle = color(nodeTone(node));
        ctx.globalAlpha = 0.9;
        ctx.lineWidth = 1 / v.zoom;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius + 3 / v.zoom, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = active ? 1 : 0.22;
      }
    }
    ctx.globalAlpha = 1;
    // Screen-space label chips, painted last so nothing covers them and their
    // keep-outs protect every dot. Hot nodes place first and never drop.
    const hot = (id: string) => id === selected || id === focused || id === hovered;
    const keepOuts: KeepOut[] = [];
    const entries: LabelEntry[] = [];
    for (const node of nodes) {
      const sx = node.x * v.zoom + v.x,
        sy = node.y * v.zoom + v.y;
      if (sx < -50 || sx > width + 50 || sy < -50 || sy > height + 50) continue;
      // Disc plus its selection ring; the pad pushes the corners outside it, so
      // a hub never blocks its own label while neighbours still keep their dots clear.
      const radius = Math.max(node.radius * v.zoom, 1.5) + 4;
      keepOuts.push({ x: sx, y: sy, radius });
      const priority = hot(node.id);
      if (
        priority ||
        (showLabels && v.zoom >= 0.8 && nodes.length <= 250)
      )
        entries.push({
          id: node.id,
          x: sx,
          y: sy,
          text: (node.label ?? node.id).slice(0, 80),
          priority,
          pad: Math.max(12, radius + 5),
        });
    }
    if (entries.length) {
      entries.sort((a, b) => Number(b.priority ?? false) - Number(a.priority ?? false));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = LABEL_FONT;
      const panel = labelPalette(backgroundColor.current, textColor.current);
      for (const placed of placeLabels(entries, {
        width,
        height,
        maxWidth: labelMaxWidth(v.zoom),
        measure: (text) => ctx.measureText(text).width,
        keepOuts,
      }))
        paintLabelPanel(ctx, placed, panel, { font: LABEL_FONT });
    }
  }, []);
  const requestDraw = useCallback(() => {
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      draw();
    });
  }, [draw]);
  // Tween state for reveal/fit animations. Any public update() — drag,
  // wheel, fit, focus — cancels an in-flight tween so the user always wins.
  const panFrame = useRef<number | null>(null);
  const cancelPan = useCallback(() => {
    if (panFrame.current !== null) {
      cancelAnimationFrame(panFrame.current);
      panFrame.current = null;
    }
  }, []);
  const update = useCallback(
    (next: NetworkGraphViewport) => {
      cancelPan();
      view.current = next;
      setZoom(next.zoom);
      requestDraw();
      latest.current.onViewportChange?.({ ...next });
    },
    [requestDraw, cancelPan],
  );
  const animateView = useCallback(
    (target: NetworkGraphViewport, onDone?: () => void) => {
      cancelPan();
      const from = { ...view.current };
      if (
        from.x === target.x &&
        from.y === target.y &&
        from.zoom === target.zoom
      ) {
        onDone?.();
        return;
      }
      const commit = (v: NetworkGraphViewport) => {
        view.current = v;
        setZoom(v.zoom);
        requestDraw();
        latest.current.onViewportChange?.({ ...v });
      };
      if (
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        commit(target);
        onDone?.();
        return;
      }
      const start = Date.now();
      const step = () => {
        panFrame.current = requestAnimationFrame(() => {
          const t = Math.min(1, (Date.now() - start) / 300);
          const e = 1 - Math.pow(1 - t, 3);
          commit({
            x: from.x + (target.x - from.x) * e,
            y: from.y + (target.y - from.y) * e,
            zoom: from.zoom + (target.zoom - from.zoom) * e,
          });
          if (t < 1) step();
          else {
            panFrame.current = null;
            onDone?.();
          }
        });
      };
      step();
    },
    [cancelPan, requestDraw],
  );
  /** Shortest animated pan that brings a node just inside the viewport. */
  const revealNode = useCallback(
    (node: PositionedNode, center = false) => {
      const v = view.current;
      const { width, height } = size.current;
      if (center) {
        animateView({
          ...v,
          x: width / 2 - node.x * v.zoom,
          y: height / 2 - node.y * v.zoom,
        });
        return;
      }
      // Below fitNetwork's 32px half-padding so a just-fitted node never
      // triggers a redundant nudge.
      const margin = 8 + Math.max(node.radius, 1.5 / v.zoom) * v.zoom;
      const sx = node.x * v.zoom + v.x,
        sy = node.y * v.zoom + v.y;
      let dx = 0,
        dy = 0;
      if (sx < margin) dx = margin - sx;
      else if (sx > width - margin) dx = width - margin - sx;
      if (sy < margin) dy = margin - sy;
      else if (sy > height - margin) dy = height - margin - sy;
      if (dx === 0 && dy === 0) return;
      animateView({ ...v, x: v.x + dx, y: v.y + dy });
    },
    [animateView],
  );
  /** Animated fit of the visible graph into the current canvas box. */
  const animateFit = useCallback(
    (onDone?: () => void) =>
      animateView(
        fitNetwork(latest.current.nodes, size.current.width, size.current.height),
        onDone,
      ),
    [animateView],
  );
  const fit = useCallback(
    () =>
      update(
        fitNetwork(
          latest.current.nodes,
          size.current.width,
          size.current.height,
        ),
      ),
    [update],
  );
  const zoomBy = useCallback(
    (factor: number, x = size.current.width / 2, y = size.current.height / 2) =>
      update(zoomAt(view.current, factor, x, y)),
    [update],
  );
  const focusNode = useCallback(
    (node: PositionedNode) => {
      update({
        ...view.current,
        x: size.current.width / 2 - node.x * view.current.zoom,
        y: size.current.height / 2 - node.y * view.current.zoom,
      });
    },
    [update],
  );

  useEffect(() => {
    latest.current = options;
    requestDraw();
  }, [options, requestDraw]);
  useEffect(() => {
    fit();
  }, [options.model, fit]);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const measure = () => {
      const rect = canvas.getBoundingClientRect();
      const old = size.current;
      size.current = {
        width: Math.max(1, rect.width),
        height: Math.max(1, rect.height),
      };
      if (old.width === 1) fit();
      else
        update({
          ...view.current,
          x: view.current.x + (size.current.width - old.width) / 2,
          y: view.current.y + (size.current.height - old.height) / 2,
        });
    };
    const readColors = () => {
      const style = getComputedStyle(canvas);
      const dark = !!canvas.closest(".dark");
      colors.current = new Map(
        Object.keys(TRUE_COLOR_HEX).map((tone) => [
          tone,
          style
            .getPropertyValue(`--color-${tone}-${dark ? 400 : 600}`)
            .trim() || TRUE_COLOR_HEX[tone],
        ]),
      );
      textColor.current = style.color;
      // The chip follows the surface behind the transparent canvas: walk up from the
      // canvas for the first element that actually paints a background.
      let background = "";
      for (
        let element: HTMLElement | null = canvas;
        element;
        element = element.parentElement
      ) {
        const fill = getComputedStyle(element).backgroundColor;
        if (!noSurface(fill)) {
          background = fill;
          break;
        }
      }
      backgroundColor.current = background || "#ffffff";
      requestDraw();
    };
    const resize = new ResizeObserver(measure);
    resize.observe(canvas);
    measure();
    readColors();
    const theme = new MutationObserver(readColors);
    for (
      let element: HTMLElement | null = canvas;
      element;
      element = element.parentElement
    )
      theme.observe(element, {
        attributes: true,
        attributeFilter: ["class", "style", "data-color-scheme"],
      });
    window.addEventListener("resize", measure);
    return () => {
      resize.disconnect();
      theme.disconnect();
      window.removeEventListener("resize", measure);
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      if (panFrame.current !== null) cancelAnimationFrame(panFrame.current);
      frame.current = null;
    };
  }, [fit, update, requestDraw, options.active]);
  return {
    canvasRef,
    view,
    zoom,
    update,
    fit,
    zoomBy,
    focusNode,
    revealNode,
    animateFit,
  };
}
