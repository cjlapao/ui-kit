import { forwardRef, useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import "./knowledge.css";
import Checkbox from "../Checkbox";
import { GridBackground } from "../GridBackground";
import IconButton from "../IconButton";
import Panel from "../Panel";
import ScrollArea from "../ScrollArea";
import { buildKnowledgeScene } from "../../../../common/knowledge/model";
import { cssMinHeight, cssMinHeightPx } from "../../../../common/utils/cssLength";
import type { KnowledgeScenePoint, KnowledgeRelationship } from "../../../../common/knowledge/model";
import { labelMaxWidth, labelPalette, parseColor, paintLabelPanel, placeLabels, type KeepOut, type LabelEntry } from "../../../../common/labels";
import { resolveControlChain, useKnowledgeCopy, useKnowledgeState } from "./shared";
import type { KnowledgeMapHandle, KnowledgeMapProps } from "./types";
import { COMPONENT_FORMATS, type ComponentFormat, type TrueColor } from "../../theme";

// Canvas hex per cluster, with the same-index TrueColor name — the hex paints
// the canvas, the name paints the legend checkbox. The palette is the
// NetworkGraph community palette, so a topic reads the same in both graphs.
const COLORS = ["#0891b2", "#d97706", "#059669", "#e11d48", "#6366f1", "#8b5cf6"];
const TONES: TrueColor[] = ["cyan", "amber", "emerald", "rose", "indigo", "violet"];
const NO_RELATIONSHIPS: readonly KnowledgeRelationship[] = [];
interface Camera { x: number; y: number; zoom: number }
const INITIAL_CAMERA: Camera = { x: 0, y: 0, zoom: 1 };
// One chip font for every canvas label in the kit, so zoom graduates text identically.
const LABEL_FONT = "12px Inter, system-ui, sans-serif";
// The mobile rung gets chips that graduate with the canvas itself — a fixed
// 12px is a shout when the card is two thumbs wide (the desktop chip claims
// ~14% of its card; a fixed size would claim a third here). One px per ~34px
// of canvas, floored where Inter stays legible, capped at the kit's chip.
const LABEL_FONT_FAMILY = "Inter, system-ui, sans-serif";
const mobileLabelFontPx = (canvasWidth: number) => Math.max(7, Math.min(10, Math.round(canvasWidth / 34)));
const mobileLabelFont = (canvasWidth: number) => `${mobileLabelFontPx(canvasWidth)}px ${LABEL_FONT_FAMILY}`;
// A computed background counts as no surface only when it is truly empty — the shared
// parser knows every notation Chrome answers with, alpha zero included.
const noSurface = (value: string) => !value || value === "transparent" || parseColor(value)?.[3] === 0;
/** The map's view ladder — `COMPONENT_FORMATS` itself, never a private
 * union: `desktop` and `tablet` dock the topic legend right (≥600px) or
 * below it, `mobile` hands the card to the map and breaks the legend out
 * into a bottom strip that raises a sheet over the canvas. */
export const KNOWLEDGE_MAP_FORMATS = COMPONENT_FORMATS;
export type KnowledgeMapFormat = ComponentFormat;

export const KnowledgeMap = forwardRef<KnowledgeMapHandle, KnowledgeMapProps>(function KnowledgeMap({ memories, points, relationships = NO_RELATIONSHIPS, selectedId, defaultSelectedId = null,
  onSelectionChange, highlightedIds = [], selectedTopic, onTopicSelect, legendPosition = "auto", legendMaxHeight, showLegend = true, format = "desktop", showTitleDivider = false, height = 360, minHeight, fullHeight = false, glow = true, showControls = true, onShowLibrary, hoverHighlight = true, grid = true, gridTone = "auto",
  showLabels = true,
  autoRevealSelected = true, autoCenterSelected = true, autoFitOnInspector = false, onViewportChange,
  size: controlSize = "sm", controlsTone = "auto",
  onDiagnostics, labels, className = "", loading = false, loaderType = "skeleton", loaderMessage, disabled = false, ...surface }, ref) {
  const copy = useKnowledgeCopy(labels), helpId = useId(), sheetId = useId();
  // The mobile rung is the only one that breaks the legend out of the card;
  // tablet draws the desktop composition — the ladder's standing rule.
  const isMobile = format === "mobile";
  // One chain for the map's chrome — the camera pill and the legend's Select all.
  const chain = resolveControlChain({ tone: surface.tone, variant: surface.variant, controlsTone });
  // NetworkGraph's lattice: a dot pattern behind the canvas, with the same
  // escape hatches — false hides it, an object overrides GridBackground.
  // "auto" paints it in the card's control-chain accent; untinted floors to
  // the same kit blue the chain itself lands on.
  const gridEnabled = grid !== false;
  const gridOverrides = typeof grid === "object" ? grid : undefined;
  const resolvedGridTone = gridTone === "auto" ? chain.controlsTone : gridTone;
  const scene = useMemo(() => buildKnowledgeScene(memories, points), [memories, points]);
  const [selection, select] = useKnowledgeState(selectedId, defaultSelectedId, onSelectionChange);
  const canvasRef = useRef<HTMLCanvasElement>(null), hostRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; camera: Camera; moved: boolean } | null>(null);
  // The minHeight floor: a number clamps the fixed-mode height at its source
  // (seed included), while the CSS min-height — px from a number, verbatim
  // from a string — floors the host box the measure below reads. Unset (or
  // invalid) leaves every style exactly as it was before the prop existed.
  const minHeightPx = cssMinHeightPx(minHeight);
  const minHeightCss = cssMinHeight(minHeight);
  const minHeightStr = typeof minHeight === "string" ? minHeightCss : undefined;
  const [camera, setCamera] = useState(INITIAL_CAMERA), [size, setSize] = useState({ width: 640, height: minHeightPx !== undefined ? Math.max(height, minHeightPx) : height });
  // The graph's passive hover preview: an id, never a selection. Paint reads
  // it through a gate so disabled/loading canvases can never show a rim.
  const [hovered, setHovered] = useState<string | null>(null);
  const hoverId = hoverHighlight && !disabled && !loading ? hovered : null;
  const highlighted = useMemo(() => new Set(highlightedIds), [highlightedIds]);
  // The enabled topic set — null means every cluster is on, an array lights
  // exactly those, [] is the legend with every box empty. Paint and the
  // legend both read this one gate; the checkboxes write through
  // onTopicSelect, the NetworkGraph communities filter's own grammar.
  const hasTopicGate = selectedTopic != null;
  const topicFilter = useMemo(() => new Set(selectedTopic ?? []), [selectedTopic]);
  const clusters = useMemo(() => {
    const groups = new Map<string, { x: number; y: number; count: number; radius: number; color: string; tone: TrueColor }>();
    const names = [...new Set(scene.points.map(point => point.clusterId))].sort();
    const colors = new Map(names.map((name, index) => [name, { color: COLORS[index % COLORS.length]!, tone: TONES[index % TONES.length]! }]));
    for (const point of scene.points) {
      const group = groups.get(point.clusterId) ?? { x: 0, y: 0, count: 0, radius: 0, ...colors.get(point.clusterId)! };
      group.x += point.x; group.y += point.y; group.count++; groups.set(point.clusterId, group);
    }
    for (const group of groups.values()) { group.x /= group.count; group.y /= group.count; }
    // The blob's reach decides the label's pad, second pass now the centre is known.
    for (const point of scene.points) {
      const group = groups.get(point.clusterId);
      if (group) group.radius = Math.max(group.radius, Math.hypot(point.x - group.x, point.y - group.y));
    }
    return groups;
  }, [scene]);
  // Legend placement, the NetworkGraph way: an observed 600px fit decides
  // right-versus-bottom in "auto"; explicit positions skip the observer.
  const layoutRef = useRef<HTMLDivElement>(null);
  const [hasLegendSpace, setHasLegendSpace] = useState(true);
  // The fullHeight bottom legend caps its scroll against the measured layout
  // height — "100%" resolved against an indefinite flex box and let the
  // checkbox list stretch to its natural height, crushing the canvas.
  const [layoutHeight, setLayoutHeight] = useState(0);
  const legendOnRight = legendPosition === "right" || (legendPosition === "auto" && hasLegendSpace);
  // A percentage ceiling needs a measured box, so the observer below runs
  // for it too, not just for "auto" placement and fullHeight.
  const legendPercent = typeof legendMaxHeight === "string" ? /^(\d+(?:\.\d+)?)%$/.exec(legendMaxHeight.trim()) : null;
  const legendPercentValue = legendPercent ? Number(legendPercent[1]) : null;
  useEffect(() => {
    const element = layoutRef.current;
    if (!element || (legendPosition !== "auto" && !fullHeight && legendPercentValue === null)) return;
    const measure = () => { const box = element.getBoundingClientRect(); setHasLegendSpace(box.width >= 600); setLayoutHeight(box.height); };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure); observer.observe(element);
    return () => observer.disconnect();
  }, [legendPosition, fullHeight, legendPercentValue]);
  const geometry = useMemo(() => {
    const byId = new Map(scene.points.map(point => [point.memoryId, point]));
    const diagnostics = [...scene.diagnostics];
    const edges = relationships.flatMap(edge => {
      const source = byId.get(edge.source), target = byId.get(edge.target);
      if (!source || !target) { diagnostics.push({ code: "missing-endpoint", id: edge.id }); return []; }
      return [{ ...edge, source, target }];
    });
    return { edges, diagnostics };
  }, [scene, relationships]);
  useEffect(() => { onDiagnostics?.(geometry.diagnostics); }, [geometry.diagnostics, onDiagnostics]);
  const sizeRef = useRef(size);
  const bounds = useMemo(() => {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const point of scene.points) { minX = Math.min(minX, point.x); maxX = Math.max(maxX, point.x); minY = Math.min(minY, point.y); maxY = Math.max(maxY, point.y); }
    return scene.points.length ? { x: (minX + maxX) / 2, y: (minY + maxY) / 2, width: Math.max(80, maxX - minX), height: Math.max(80, maxY - minY) } : { x: 0, y: 0, width: 640, height: 360 };
  }, [scene]);
  const fitZoom = Math.max(.000001, Math.min((size.width - 100) / bounds.width, (size.height - 100) / bounds.height, 3));
  const transform = useCallback((point: { x: number; y: number }) => ({
    x: (point.x - bounds.x) * fitZoom * camera.zoom + size.width / 2 + camera.x,
    y: (point.y - bounds.y) * fitZoom * camera.zoom + size.height / 2 + camera.y,
  }), [bounds, fitZoom, camera, size]);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size.width * ratio; canvas.height = size.height * ratio;
    ctx.scale(ratio, ratio); ctx.clearRect(0, 0, size.width, size.height);
    // The playbook's surface pair: the theme-aware text colour off the canvas,
    // and the first real background up the ancestor chain — the docs card rides
    // an oklch wash, so transparency is parseColor's answer, never a regex.
    const textColor = getComputedStyle(canvas).color;
    let background = "#ffffff";
    for (let el: HTMLElement | null = canvas; el; el = el.parentElement) {
      const value = getComputedStyle(el).backgroundColor;
      if (!noSurface(value)) { background = value; break; }
    }
    for (const edge of geometry.edges) {
      const a = transform(edge.source), b = transform(edge.target);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = textColor; ctx.globalAlpha = .22; ctx.setLineDash([3, 5]); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    }
    // Hot chips claim their corners first as priority labels; cluster names then
    // walk every corner that is clear of dots and chips alike — the four corners
    // around a centroid rarely all fall, and a legend checkbox still names any
    // cluster whose chip the crowding dropped.
    const hotLabels: LabelEntry[] = [], clusterLabels: LabelEntry[] = [], keepOuts: KeepOut[] = [];
    const fades = new Map<string, number>();
    for (const [name, cluster] of clusters) {
      const center = transform(cluster);
      if (center.x < -160 || center.x > size.width + 160 || center.y < -160 || center.y > size.height + 160) continue;
      if (glow) {
        const radius = Math.min(150, 65 * Math.sqrt(camera.zoom));
        const gradient = ctx.createRadialGradient(center.x, center.y, 0, center.x, center.y, radius);
        gradient.addColorStop(0, `${cluster.color}25`); gradient.addColorStop(1, `${cluster.color}00`);
        ctx.fillStyle = gradient; ctx.fillRect(center.x - radius, center.y - radius, radius * 2, radius * 2);
      }
      if (showLabels) {
        // The centroid is the anchor, not the old −65 px guess, and the blob is
        // the fat anchor: its on-screen reach plus the keep-out recipe becomes
        // the pad, so the first corner already stands outside the dots.
        clusterLabels.push({ id: `cluster:${name}`, x: center.x, y: center.y, text: (name || copy("ungrouped")).slice(0, 80), pad: Math.max(12, cluster.radius * fitZoom * camera.zoom + 15) });
        if (hasTopicGate && !topicFilter.has(name)) fades.set(`cluster:${name}`, .35);
      }
    }
    for (const point of scene.points) {
      const position = transform(point);
      if (position.x < -20 || position.x > size.width + 20 || position.y < -20 || position.y > size.height + 20) continue;
      const selected = point.memoryId === selection, marked = highlighted.has(point.memoryId), preview = !selected && !marked && point.memoryId === hoverId;
      // Every painted dot is a keep-out at its true screen radius — the rim, not
      // just the disc, keeps chips from landing on the ring the map draws.
      keepOuts.push({ x: position.x, y: position.y, radius: selected ? 10 : marked ? 8 : preview ? 7 : 3 });
      ctx.globalAlpha = hasTopicGate && !topicFilter.has(point.memory.topic ?? "") && !selected && !marked && !preview ? .2 : 1;
      ctx.fillStyle = clusters.get(point.clusterId)!.color;
      ctx.beginPath(); ctx.arc(position.x, position.y, selected ? 6 : marked ? 5 : 3, 0, Math.PI * 2); ctx.fill();
      if (selected || marked) { ctx.strokeStyle = textColor; ctx.lineWidth = selected ? 2 : 1; ctx.beginPath(); ctx.arc(position.x, position.y, selected ? 10 : 8, 0, Math.PI * 2); ctx.stroke(); }
      else if (preview) {
        // The graph's softer preview rim — a tone-colored whisper; selected
        // and marked points keep their own rims alone.
        ctx.strokeStyle = clusters.get(point.clusterId)!.color; ctx.globalAlpha = .9; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(position.x, position.y, 7, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      }
      if (showLabels && (selected || preview)) {
        // The hot point's title is a chip too, with pad past its own rim so the
        // first corner candidate already clears the ring.
        hotLabels.push({ id: `node:${point.memoryId}`, x: position.x, y: position.y, text: point.memory.title.slice(0, 80), priority: true, pad: Math.max(12, (selected ? 10 : preview ? 7 : 3) + 5) });
      }
      ctx.globalAlpha = 1;
    }
    if (showLabels && (hotLabels.length || clusterLabels.length)) {
      // Labels paint last, in screen space: priority-first, dots are keep-outs,
      // the palette from the walked surface — the canvas label playbook's order.
      const entries = [...hotLabels, ...clusterLabels];
      const panel = labelPalette(background, textColor);
      const labelFont = isMobile ? mobileLabelFont(size.width) : LABEL_FONT;
      ctx.font = labelFont;
      for (const placed of placeLabels(entries, { width: size.width, height: size.height, maxWidth: labelMaxWidth(camera.zoom), measure: text => ctx.measureText(text).width, keepOuts, ...(isMobile ? { labelHeight: mobileLabelFontPx(size.width) + 6 } : {}) })) {
        ctx.globalAlpha = fades.get(placed.id) ?? 1;
        paintLabelPanel(ctx, placed, panel, { font: labelFont });
      }
      ctx.globalAlpha = 1;
    }
  }); // Paint on React updates only; idle maps have no animation loop. Theme changes also repaint below.
  useEffect(() => {
    // Theme classes can change above the component without changing its props.
    const observer = new MutationObserver(() => setSize(value => ({ ...value })));
    for (let node: HTMLElement | null = hostRef.current; node; node = node.parentElement) observer.observe(node, { attributes: true, attributeFilter: ["class", "data-color-scheme", "style"] });
    return () => observer.disconnect();
  }, []);
  // Every camera change funnels through this commit so the ref mirrors the
  // state for the pan animation and the viewport callback, exactly like
  // NetworkGraph's viewport commits.
  const cameraRef = useRef<Camera>(camera);
  const commitCamera = useCallback((next: Camera | ((current: Camera) => Camera)) => {
    setCamera(current => { const value = typeof next === "function" ? next(current) : next; cameraRef.current = value; return value; });
  }, []);
  useEffect(() => { onViewportChange?.({ ...camera }); }, [camera, onViewportChange]);
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    // NetworkGraph measures its canvas box the same way, which also keeps the
    // docked inspector's dock animation driving the reveal choreography.
    const update = () => {
      const rect = host.getBoundingClientRect();
      // Full-height mode takes the canvas box from the stretched host, like
      // NetworkGraph's fullHeight; a string floor also reads the host, whose
      // CSS min-height the rect already reflects; otherwise the height prop
      // rules, with a numeric floor clamped in.
      const next = { width: Math.max(1, rect.width), height: fullHeight || minHeightStr !== undefined ? Math.max(120, rect.height) : Math.max(120, height, minHeightPx ?? 0) };
      const prev = sizeRef.current;
      if (prev.width === next.width && prev.height === next.height) return;
      // NetworkGraph holds its viewport across container resizes; the map
      // does the same while zoomed in — holding the scene's absolute scale
      // and centring so the docked inspector opening can push a selected
      // point out of view for the reveal choreography to act on. At the fit
      // pose (zoom 1) the map keeps auto-fitting itself to the new box.
      const cam = cameraRef.current;
      if (Math.abs(cam.zoom - 1) > 1e-6 && scene.points.length) {
        const fit = (w: number, h: number) => Math.max(.000001, Math.min((w - 100) / bounds.width, (h - 100) / bounds.height, 3));
        const oldFit = fit(prev.width, prev.height), newFit = fit(next.width, next.height);
        if (oldFit !== newFit) commitCamera(current => ({ zoom: current.zoom * (oldFit / newFit), x: current.x + (prev.width - next.width) / 2, y: current.y + (prev.height - next.height) / 2 }));
      }
      sizeRef.current = next;
      setSize(next);
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update); observer.observe(host);
    return () => observer.disconnect();
  }, [height, minHeight, fullHeight, bounds, scene.points.length, commitCamera]);
  const panFrame = useRef<number | null>(null);
  const cancelPan = useCallback(() => { if (panFrame.current !== null) { cancelAnimationFrame(panFrame.current); panFrame.current = null; } }, []);
  // The graph's 300ms cubic ease-out pan; reduced motion jumps straight to
  // the target camera, the same contract NetworkGraph's canvas keeps.
  const animateView = useCallback((target: Camera, onDone?: () => void) => {
    cancelPan();
    const from = cameraRef.current;
    if (from.x === target.x && from.y === target.y && from.zoom === target.zoom) { onDone?.(); return; }
    const commit = (v: Camera) => { cameraRef.current = v; setCamera(v); };
    if (typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) { commit(target); onDone?.(); return; }
    const start = Date.now();
    const step = () => {
      panFrame.current = requestAnimationFrame(() => {
        const t = Math.min(1, (Date.now() - start) / 300), e = 1 - Math.pow(1 - t, 3);
        commit({ x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e, zoom: from.zoom + (target.zoom - from.zoom) * e });
        if (t < 1) step(); else { panFrame.current = null; onDone?.(); }
      });
    };
    step();
  }, [cancelPan]);
  // NetworkGraph's revealNode: with center (autoCenterSelected, the default)
  // glide the point to the middle of the canvas box; otherwise the shortest
  // animated pan that brings it just inside — margin math in fixed screen
  // pixels past the 10px selected rim, already-inside points a no-op.
  const revealPoint = useCallback((point: { x: number; y: number }, center = false) => {
    const v = cameraRef.current, margin = 18;
    if (center) {
      animateView({ zoom: v.zoom, x: -(point.x - bounds.x) * fitZoom * v.zoom, y: -(point.y - bounds.y) * fitZoom * v.zoom });
      return;
    }
    const sx = (point.x - bounds.x) * fitZoom * v.zoom + size.width / 2 + v.x;
    const sy = (point.y - bounds.y) * fitZoom * v.zoom + size.height / 2 + v.y;
    let dx = 0, dy = 0;
    if (sx < margin) dx = margin - sx; else if (sx > size.width - margin) dx = size.width - margin - sx;
    if (sy < margin) dy = margin - sy; else if (sy > size.height - margin) dy = size.height - margin - sy;
    if (dx === 0 && dy === 0) return;
    animateView({ x: v.x + dx, y: v.y + dy, zoom: v.zoom });
  }, [animateView, bounds, fitZoom, size]);
  const zoom = useCallback((factor: number, anchor = { x: size.width / 2, y: size.height / 2 }) => {
    cancelPan();
    commitCamera(current => {
      const next = Math.max(.25, Math.min(24, current.zoom * factor)), scale = next / current.zoom;
      return { zoom: next, x: anchor.x - size.width / 2 - (anchor.x - size.width / 2 - current.x) * scale,
        y: anchor.y - size.height / 2 - (anchor.y - size.height / 2 - current.y) * scale };
    });
  }, [cancelPan, commitCamera, size.width, size.height]);
  // Auto-reveal/auto-fit, NetworkGraph's rule on this camera: once the dock
  // transition (240ms) has settled the canvas box, ease the selected point
  // into view — centered when autoCenterSelected (the default), otherwise by
  // the shortest pan — autoFitOnInspector preceding it with an animated fit
  // of the whole scene into the shrunken box. The choreography
  // fires on selection changes only, exactly like the graph's effect: the
  // dock's own resize must NOT re-run it (that would clear the pending
  // 260ms timer, and the re-run no longer counts as an opening, silently
  // killing the fit), so the live reveal/fit closures ride along in a ref —
  // they read the freshest size when the timer finally lands, post-dock.
  const cameraMove = useRef({ reveal: revealPoint, fit: animateView });
  cameraMove.current = { reveal: revealPoint, fit: animateView };
  useImperativeHandle(ref, () => ({ centerOnNode: id => {
    if (disabled || loading) return;
    const point = scene.points.find(item => item.memoryId === id);
    if (point) { cancelPan(); cameraMove.current.reveal(point, true); }
  } }), [scene, disabled, loading, cancelPan]);
  const wasSelected = useRef(false);
  useEffect(() => {
    const opening = !!selection && !wasSelected.current;
    wasSelected.current = !!selection;
    if (!selection || disabled || loading) return;
    if (!autoRevealSelected && !autoFitOnInspector) return;
    const positioned = scene.points.find(point => point.memoryId === selection);
    if (!positioned) return;
    const reduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => {
      if (opening && autoFitOnInspector) cameraMove.current.fit(INITIAL_CAMERA, () => { if (autoRevealSelected) cameraMove.current.reveal(positioned, autoCenterSelected); });
      else if (autoRevealSelected) cameraMove.current.reveal(positioned, autoCenterSelected);
    }, reduced ? 0 : 260);
    return () => clearTimeout(timer);
  }, [selection, disabled, loading, autoRevealSelected, autoCenterSelected, autoFitOnInspector, scene]);
  useEffect(() => cancelPan, [cancelPan]);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const wheel = (event: WheelEvent) => {
      if (disabled || loading || !(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      const rect = canvas.getBoundingClientRect();
      zoom(event.deltaY < 0 ? 1.15 : 1 / 1.15, { x: event.clientX - rect.left, y: event.clientY - rect.top });
    };
    canvas.addEventListener("wheel", wheel, { passive: false });
    return () => canvas.removeEventListener("wheel", wheel);
  }, [disabled, loading, zoom]);
  function hit(x: number, y: number): KnowledgeScenePoint | undefined {
    let nearest: KnowledgeScenePoint | undefined, distance = 144;
    for (const point of scene.points) { const position = transform(point), squared = (position.x - x) ** 2 + (position.y - y) ** 2; if (squared < distance) { nearest = point; distance = squared; } }
    return nearest;
  }
  const selectableRelationships = geometry.edges.filter(edge => edge.source.memoryId === selection || edge.target.memoryId === selection);
  // The legend's enabled-set grammar, the NetworkGraph communities filter's
  // own: Select all is tri-state, a row toggle adds or drops one topic, and
  // the whole set writes out through one onTopicSelect call.
  const legendNames = [...clusters.keys()];
  const allTopicsOn = !hasTopicGate || (legendNames.length > 0 && legendNames.every(name => topicFilter.has(name)));
  const someTopicsOn = hasTopicGate && legendNames.some(name => topicFilter.has(name));
  const toggleTopic = (name: string, on: boolean) => {
    const base = selectedTopic ?? legendNames;
    onTopicSelect?.(on ? [...base, name] : base.filter(topic => topic !== name));
  };
  // The legend gate in one place: the docked legend and the mobile strip
  // stand or fall together — no callback, no legend, no strip either.
  const legendGate = !loading && showLegend && !!onTopicSelect && clusters.size > 0;
  // Mobile open state, internal: the sheet is momentary chrome, not
  // application state — the consumer owns the enabled set, never the sheet.
  // It closes itself the moment the gate goes away (loading, empty scene,
  // callback gone, showLegend false).
  const [sheetOpen, setSheetOpen] = useState(false);
  useEffect(() => { if (!legendGate) setSheetOpen(false); }, [legendGate]);
  // The camera pill rides above the strip when the sheet is closed and
  // above the sheet itself when it is open; both heights are measured so
  // the pill never lands on a control. The strip row is measured, not just
  // its button — the row's bottom clearance padding is part of the zone the
  // pill must clear. The floors keep the corner honest before the first
  // layout pass (a 40px button plus its 3.5rem clearance inside the pill's
  // own corner, and the sheet's floor).
  const stripRowRef = useRef<HTMLDivElement>(null), sheetRef = useRef<HTMLDivElement>(null);
  const [chrome, setChrome] = useState({ strip: 0, sheet: 0 });
  useLayoutEffect(() => {
    setChrome({
      strip: isMobile && legendGate ? Math.max(96, stripRowRef.current?.offsetHeight ?? 0) : 0,
      sheet: isMobile && legendGate && sheetOpen ? Math.max(120, sheetRef.current?.offsetHeight ?? 0) : 0,
    });
  }, [isMobile, legendGate, sheetOpen, size.height, clusters.size]);
  // The strip's count readout: the whole set on reads as one number, a
  // filtered set as enabled-of-total, so the closed strip still reports what
  // the map is showing. The swatch is the first enabled cluster's own color;
  // all-on is a neutral chip — nothing singled out.
  const enabledTopics = legendNames.filter(name => topicFilter.has(name));
  const stripLabel = `${copy("topic")} · ${allTopicsOn ? copy("topicTags", { count: legendNames.length }) : copy("topicOn", { on: enabledTopics.length, total: legendNames.length })}`;
  const stripSwatch = !hasTopicGate || allTopicsOn ? undefined : enabledTopics[0];
  // The NetworkGraph legend, verbatim in look: uppercase legend, tri-state
  // Select all, one tone-colored Checkbox per cluster with the count riding
  // right in tabular figures. It filters; it is not a caption. Shown by
  // default whenever the callback exists — showLegend={false} opts out, and
  // any enabled set keeps filtering while the consumer owns its own control.
  // It scrolls in the kit's ScrollArea when it outgrows the column — and it
  // finishes before the camera pill's corner: the pill floats at the card's
  // bottom-right (outside the canvas box, so the legend never shoves it to
  // the middle of the map), and the legend wrapper reserves the pill's zone
  // with bottom padding, so no checkbox ever hides behind the pill.
  // The host's ceiling wins outright — pixels pass straight through, any
  // other CSS length rides on the frame, and a percentage resolves against
  // the measured layout box (the kit's cap holds until that first measure).
  // Unset, the docked cap stands; the fullHeight bottom column can no longer
  // ask for "100%" — an indefinite flex box makes that a no-op — so it takes
  // a real slice of the measured layout height, floor 96px. The mobile sheet
  // reads the canvas box it floats in instead: 55% of it, 320px cap, 120px
  // floor.
  const legendOwnCap = (): number | string | undefined => {
    if (typeof legendMaxHeight === "number") return Number.isFinite(legendMaxHeight) && legendMaxHeight > 0 ? Math.floor(legendMaxHeight) : undefined;
    if (typeof legendMaxHeight === "string") {
      const value = legendMaxHeight.trim();
      if (!value) return undefined;
      return legendPercentValue !== null ? layoutHeight > 0 ? Math.max(96, Math.floor((layoutHeight * legendPercentValue) / 100)) : undefined : value;
    }
    return undefined;
  };
  const legendCap = legendOwnCap() ?? (fullHeight
    ? legendOnRight ? "100%" : Math.max(96, Math.floor(layoutHeight * .45))
    : Math.max(96, Math.max(120, height) - 16 - (showControls ? 56 : 0)));
  const sheetCap = legendOwnCap() ?? Math.max(120, Math.min(320, Math.round(size.height * .55)));
  const legendItems = onTopicSelect && <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-3">
    <legend className="mb-3 text-xs font-semibold uppercase tracking-widest">{copy("topic")}</legend>
    <Checkbox size={controlSize} tone={chain.controlsTone} label={copy("selectAll")}
      checked={allTopicsOn} indeterminate={someTopicsOn && !allTopicsOn}
      onChange={event => onTopicSelect(event.target.checked ? legendNames : [])} />
    {[...clusters.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([name, cluster]) => <div key={name || "—"} className="flex items-center justify-between gap-2">
      <Checkbox size={controlSize} tone={cluster.tone} label={name || copy("ungrouped")} checked={!hasTopicGate || topicFilter.has(name)} onChange={event => toggleTopic(name, event.target.checked)} />
      <span className="text-xs tabular-nums opacity-60">{cluster.count}</span>
    </div>)}
  </fieldset>;
  const legendContent = legendGate && !isMobile && <ScrollArea horizontal={false} viewportClassName="overscroll-contain" style={{ maxHeight: legendCap }}>{legendItems}</ScrollArea>;
  const showSkeleton = loading && loaderType === "skeleton";
  return <Panel variant="elevated" padding="none" disabled={disabled} {...surface} tone={chain.cardTone} loading={loading && !showSkeleton} loaderType={loaderType} loaderMessage={loaderMessage ?? copy("loading")} flexBody={fullHeight || undefined} className={`kit-knowledge kit-knowledge-map ${className}`} aria-busy={loading}>
    {/* The map title rides the panel's own chrome; the hairline under it is
        opt-in, since the elevated panel edge already separates the regions. */}
    <div className={`kit-knowledge-toolbar${showTitleDivider ? "" : " kit-knowledge-toolbar--bare"}`}><strong>{copy("map")}</strong></div>
    {/* Canvas and legend share one flex row (or column, when the legend
        drops below) — NetworkGraph's layoutRef contract, with the placement
        recorded on the element for CSS and tests to read. */}
    <div ref={layoutRef} className={`kit-knowledge-map-layout relative flex min-w-0 gap-4${fullHeight ? " min-h-0 flex-1" : ""}`} style={{ flexDirection: isMobile ? "column" : legendOnRight ? "row" : "column" }} data-legend-position={isMobile ? "sheet" : legendOnRight ? "right" : "bottom"} data-sheet-open={isMobile && sheetOpen ? "true" : undefined}>
      <div ref={hostRef} className={`kit-knowledge-canvas min-w-0 flex-1${fullHeight ? " kit-knowledge-canvas--fill" : ""}`} data-hovered={hoverId ?? undefined} style={{ height: fullHeight ? undefined : Math.max(120, height, minHeightPx ?? 0), minHeight: fullHeight ? minHeightCss : minHeightStr, ...(gridEnabled ? { "--kit-knowledge-map-grid-color": `var(--color-${resolvedGridTone}-500)` } : {}) } as React.CSSProperties}>
      {gridEnabled && <GridBackground className="kit-knowledge-map-grid" pattern="dots" size={32} lineColor="var(--kit-knowledge-map-grid-color, var(--color-blue-500, #3b82f6))" dotSize={1.5} opacity={0.35} fade="radial" {...gridOverrides} />}
      {showSkeleton && <div className="kit-knowledge-map-skeleton animate-pulse motion-reduce:animate-none" role="status" aria-label={typeof loaderMessage === "string" ? loaderMessage : copy("loading")}><div aria-hidden="true">{Array.from({ length: 15 }, (_, index) => <span key={index} />)}</div></div>}
      <canvas ref={canvasRef} className="relative" style={{ width: "100%", height: "100%", display: showSkeleton ? "none" : undefined }} tabIndex={disabled || loading ? -1 : 0} role="img" aria-label={copy("map")} aria-describedby={helpId}
        onKeyDown={event => {
          if (disabled || loading) return;
          cancelPan(); // a key always wins over an in-flight reveal
          if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "+", "=", "-", "Home", "Escape"].includes(event.key)) event.preventDefault();
          if (event.key === "+" || event.key === "=") zoom(1.3);
          else if (event.key === "-") zoom(1 / 1.3);
          else if (event.key === "Home") commitCamera(INITIAL_CAMERA);
          else if (event.key === "Escape") { if (isMobile && sheetOpen) setSheetOpen(false); else select(null); }
          else if (event.key.startsWith("Arrow")) commitCamera(current => ({ ...current, x: current.x + (event.key === "ArrowLeft" ? 32 : event.key === "ArrowRight" ? -32 : 0), y: current.y + (event.key === "ArrowUp" ? 32 : event.key === "ArrowDown" ? -32 : 0) }));
        }}
        onPointerDown={event => { if (disabled || loading || event.button !== 0) return; cancelPan(); event.currentTarget.setPointerCapture?.(event.pointerId); drag.current = { x: event.clientX, y: event.clientY, camera, moved: false }; }}
        onPointerMove={event => { const start = drag.current;
          if (start) { if (disabled || loading) return; const dx = event.clientX - start.x, dy = event.clientY - start.y; if (Math.hypot(dx, dy) > 4) start.moved = true; if (start.moved) { setHovered(null); commitCamera({ ...start.camera, x: start.camera.x + dx, y: start.camera.y + dy }); } return; }
          // Passive hover highlight — a preview, never a selection. Same
          // strict hit test as click-select; setState bails out when the id
          // is unchanged, so mouse moves stay cheap.
          if (disabled || loading || !hoverHighlight) return;
          const rect = event.currentTarget.getBoundingClientRect(), point = hit(event.clientX - rect.left, event.clientY - rect.top);
          setHovered(point?.memoryId ?? null); }}
        onPointerLeave={() => setHovered(null)}
        onPointerUp={event => { const start = drag.current; drag.current = null; if (!start || disabled || loading || start.moved) return; if (isMobile && sheetOpen) setSheetOpen(false); const rect = event.currentTarget.getBoundingClientRect(), point = hit(event.clientX - rect.left, event.clientY - rect.top); select(point?.memoryId ?? null); }}
        onPointerCancel={() => { drag.current = null; }} onLostPointerCapture={() => { drag.current = null; }} />
      {!loading && !scene.points.length && <p className="kit-knowledge-map-empty" role="status">{copy("empty")}</p>}
      {/* The mobile sheet floats inside the canvas box, bottom-flush, with no
          backdrop: the map stays visible above it, and a tap on that visible
          canvas (or Escape) puts it away. Same fieldset markup as the docked
          legend — the filters are the same filters. */}
      {isMobile && legendGate && sheetOpen && <div id={sheetId} ref={sheetRef} role="group" aria-label={copy("topic")} className="kit-knowledge-map-sheet bg-white/95 backdrop-blur dark:bg-neutral-900/95">
        <ScrollArea horizontal={false} viewportClassName="overscroll-contain" style={{ maxHeight: sheetCap }}>{legendItems}</ScrollArea>
      </div>}
      </div>
      {/* The legend breathes like NetworkGraph's — the canvas runs edge to
          edge, the checkboxes keep the panel's own inset on their side, and
          the reserved bottom padding keeps the column finishing clear of the
          camera pill's corner. */}
      {legendContent && <div className={`min-w-0${legendOnRight ? " shrink-0" : " kit-knowledge-map-legend"}`} style={{ width: legendOnRight ? 192 : "100%", padding: legendOnRight ? `1rem 1rem ${showControls ? "3.5rem" : "1rem"} 0` : `0 1rem ${showControls ? "3.5rem" : "1rem"} 1rem` }}>{legendContent}</div>}
      {/* The mobile strip — the legend's always-visible handle at the card's
          bottom edge. A button, so the sheet's opener is in the tab order
          and carries the expanded state; the canvas keeps none of it. */}
      {isMobile && legendGate && <div ref={stripRowRef} className="kit-knowledge-map-strip-row shrink-0" style={{ padding: `0 1rem ${showControls ? "3.5rem" : "1rem"} 1rem` }}>
        <button type="button" disabled={disabled} aria-expanded={sheetOpen} aria-controls={sheetId} onClick={() => setSheetOpen(open => !open)} title={sheetOpen ? copy("hideTopicFilters") : copy("showTopicFilters")} className="kit-knowledge-map-strip">
          <span aria-hidden="true" className="kit-knowledge-map-strip-swatch" style={stripSwatch ? { backgroundColor: clusters.get(stripSwatch)!.color, opacity: 1 } : undefined} />
          <span className="min-w-0 flex-1 truncate">{stripLabel}</span>
          <svg aria-hidden="true" className="kit-knowledge-map-strip-chevron" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
        </button>
      </div>}
      {/* The camera pill — the NetworkGraph cluster's own look: ghost xs
          IconButtons in the map's control tone, a tabular percent readout
          between the zoom steps, and a reset that clears selection and refits
          like the graph's. It anchors to the layout, not the canvas box, so
          it holds the card's true bottom-right corner even when the legend
          column shares the row — the legend finishes above the zone it owns. */}
      {showControls && !loading && <div className="absolute bottom-3 right-3 z-10 flex items-center gap-0.5 rounded-lg border border-neutral-200 bg-white/90 p-1 shadow-sm backdrop-blur dark:border-neutral-700 dark:bg-neutral-900/90" style={isMobile && legendGate ? { bottom: 12 + chrome.strip + (sheetOpen ? chrome.sheet + 8 : 0) } : undefined}>
        <IconButton size="xs" variant="ghost" color={chain.controlsTone} disabled={disabled} srLabel={copy("fit")} tooltip={copy("fit")} onClick={() => { cancelPan(); commitCamera(INITIAL_CAMERA); }} icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9V5a1 1 0 0 1 1-1h4" /><path d="M15 4h4a1 1 0 0 1 1 1v4" /><path d="M20 15v4a1 1 0 0 1-1 1h-4" /><path d="M9 20H5a1 1 0 0 1-1-1v-4" /></svg>} />
        <IconButton size="xs" variant="ghost" color={chain.controlsTone} disabled={disabled || camera.zoom <= .25} srLabel={copy("zoomOut")} tooltip={copy("zoomOut")} onClick={() => zoom(1 / 1.3)} icon={<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true"><path d="M6 12h12" /></svg>} />
        <span className="min-w-[3.5ch] px-1 text-center text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400" aria-label={copy("zoom")}>{Math.round(camera.zoom * 100)}%</span>
        <IconButton size="xs" variant="ghost" color={chain.controlsTone} disabled={disabled || camera.zoom >= 24} srLabel={copy("zoomIn")} tooltip={copy("zoomIn")} onClick={() => zoom(1.3)} icon="Add" />
        <IconButton size="xs" variant="ghost" color={chain.controlsTone} disabled={disabled} srLabel={copy("reset")} tooltip={copy("reset")} onClick={() => { cancelPan(); select(null); commitCamera(INITIAL_CAMERA); }} icon="Reset" />
        {/* The way back — the same grammar as the library's map button: an
            action at the end of the track, the ViewRows glyph, never part of
            the camera itself. */}
        {onShowLibrary && <IconButton size="xs" variant="ghost" color={chain.controlsTone} disabled={disabled} srLabel={copy("showLibrary")} tooltip={copy("showLibrary")} onClick={onShowLibrary} icon="ViewRows" />}
      </div>}
    </div>
    {/* The layout prose lives for the canvas's aria-describedby only — the
        legend itself says the same thing on screen, better. */}
    <p id={helpId} className="sr-only">{copy(scene.projected ? "projectionNote" : "topicLayout")} {copy("mapHelp")}</p>
    {!loading && selectableRelationships.length > 0 && <section className="kit-knowledge-relationships"><h4>{copy("relationships")}</h4><ul>{selectableRelationships.map(edge => <li key={edge.id}>{edge.source.memory.title} · {edge.label} · {edge.target.memory.title}</li>)}</ul></section>}
  </Panel>;
});
