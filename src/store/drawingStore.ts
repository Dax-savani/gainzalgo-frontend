import { create } from 'zustand';

import {
  DRAWING_TEXT_MAX_LENGTH,
  FREEHAND_MAX_POINTS,
  UNDO_HISTORY_LIMIT,
  getDrawingToolDefinition,
} from '../constants/drawingToolsCatalog';
import { DEFAULT_CHART_PREFERENCES } from '../constants/chartPreferencesDefaults';
import type {
  ChartDrawing,
  ChartPoint,
  DrawingAppearance,
  DrawingHistoryAction,
  DrawingInteractionMode,
  DrawingToolId,
} from '../types/drawings';
import {
  downsampleFreehandPoints,
  isValidPoint,
  pointsEqual,
  validateAnnotationText,
  validateLongPosition,
  validateShortPosition,
} from '../utils/drawingGeometry';
import {
  applyDrawingAppearance,
  buildTrendPreview,
  cloneDrawing,
  drawingsEqual,
  replaceDrawingInList,
  setDrawingLocked,
  translateDrawing,
  updateDrawingAnchor,
} from '../utils/drawingInteraction';

function createId(): string {
  return `draw_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function defaultAppearance(): DrawingAppearance {
  const d = DEFAULT_CHART_PREFERENCES.drawings;
  return {
    color: d.color,
    lineWidth: d.lineWidth,
    opacity: d.opacity,
    lineStyle: d.lineStyle,
  };
}

function pushUndo(
  undoStack: DrawingHistoryAction[],
  action: DrawingHistoryAction,
): { undoStack: DrawingHistoryAction[]; redoStack: DrawingHistoryAction[] } {
  const next = [...undoStack, action];
  return {
    undoStack:
      next.length > UNDO_HISTORY_LIMIT
        ? next.slice(next.length - UNDO_HISTORY_LIMIT)
        : next,
    redoStack: [],
  };
}

function commitDrawing(
  state: DrawingState,
  drawing: ChartDrawing,
): Partial<DrawingState> {
  return {
    drawings: [...state.drawings, drawing],
    selectedTool: 'cursor',
    selectedDrawingId: drawing.id,
    interaction: { kind: 'idle' },
    pendingMeasure: null,
    ...pushUndo(state.undoStack, { type: 'add', drawing }),
  };
}

interface DrawingState {
  drawings: ChartDrawing[];
  selectedTool: DrawingToolId;
  /** Authoritative single selection; null when none. */
  selectedDrawingId: string | null;
  interaction: DrawingInteractionMode;
  undoStack: DrawingHistoryAction[];
  redoStack: DrawingHistoryAction[];
  /** Temporary measure result (not persisted in drawings). */
  pendingMeasure: {
    start: ChartPoint;
    end: ChartPoint;
  } | null;
  setSelectedTool: (tool: DrawingToolId) => void;
  cancelInteraction: () => void;
  selectDrawing: (id: string | null) => void;
  placePoint: (input: {
    symbol: string;
    time: number | null;
    price: number | null;
    appearance?: DrawingAppearance;
  }) => { completed: boolean; drawing?: ChartDrawing; error?: string; needsText?: boolean };
  updatePlacementPreview: (point: ChartPoint | null) => void;
  getPlacementPreview: () => ChartDrawing | null;
  beginAnchorDrag: (drawingId: string, handleIndex: 0 | 1) => boolean;
  updateAnchorDrag: (point: ChartPoint) => void;
  endAnchorDrag: (commit: boolean) => void;
  beginBodyDrag: (drawingId: string, origin: ChartPoint) => boolean;
  updateBodyDrag: (point: ChartPoint) => void;
  endBodyDrag: (commit: boolean) => void;
  updateSelectedAppearance: (patch: Partial<DrawingAppearance>) => void;
  toggleSelectedLock: () => void;
  deleteSelected: () => void;
  appendFreehandPoint: (point: ChartPoint) => void;
  finishFreehand: (input: {
    symbol: string;
    appearance?: DrawingAppearance;
  }) => ChartDrawing | null;
  commitTextAnnotation: (input: {
    symbol: string;
    text: string;
    appearance?: DrawingAppearance;
  }) => { ok: boolean; error?: string; drawing?: ChartDrawing };
  eraseAt: (input: {
    time: number | null;
    price: number | null;
    hitDrawingId?: string | null;
  }) => ChartDrawing | null;
  removeDrawingById: (id: string) => void;
  undo: () => void;
  redo: () => void;
  clearAll: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
  setDrawings: (drawings: ChartDrawing[]) => void;
  clearPendingMeasure: () => void;
}

export const useDrawingStore = create<DrawingState>((set, get) => ({
  drawings: [],
  selectedTool: 'cursor',
  selectedDrawingId: null,
  interaction: { kind: 'idle' },
  undoStack: [],
  redoStack: [],
  pendingMeasure: null,

  setSelectedTool: (tool) => {
    const def = getDrawingToolDefinition(tool);
    // Final assessment scope: only Cross + Horizontal/Trend/Vertical lines.
    if (!def || !def.supported) {
      set({
        selectedTool: 'cursor',
        selectedDrawingId: null,
        interaction: { kind: 'idle' },
        pendingMeasure: null,
      });
      return;
    }

    if (tool === 'cursor') {
      set({
        selectedTool: 'cursor',
        interaction: { kind: 'idle' },
        pendingMeasure: null,
      });
      return;
    }

    set({
      selectedTool: tool,
      selectedDrawingId: null,
      interaction: {
        kind: 'placing',
        tool,
        anchors: [],
        required: Math.max(1, def.anchors),
        previewEnd: null,
      },
      pendingMeasure: null,
    });
  },

  cancelInteraction: () => {
    const { interaction } = get();
    if (interaction.kind === 'dragging-anchor') {
      get().endAnchorDrag(false);
    } else if (interaction.kind === 'dragging-body') {
      get().endBodyDrag(false);
    }
    set({
      selectedTool: 'cursor',
      selectedDrawingId: null,
      interaction: { kind: 'idle' },
      pendingMeasure: null,
    });
  },

  selectDrawing: (id) => {
    if (id == null) {
      set({ selectedDrawingId: null, interaction: { kind: 'idle' } });
      return;
    }
    const exists = get().drawings.some((item) => item.id === id);
    if (!exists) {
      set({ selectedDrawingId: null });
      return;
    }
    set({
      selectedDrawingId: id,
      selectedTool: 'cursor',
      interaction: { kind: 'idle' },
      pendingMeasure: null,
    });
  },

  placePoint: ({ symbol, time, price, appearance }) => {
    const state = get();
    const look = appearance ?? defaultAppearance();

    if (
      state.interaction.kind === 'dragging-anchor' ||
      state.interaction.kind === 'dragging-body'
    ) {
      return { completed: false };
    }

    if (state.interaction.kind === 'erasing') {
      return { completed: false, error: 'Tap a drawing to erase.' };
    }

    if (state.interaction.kind === 'freehand') {
      return { completed: false, error: 'Drag to draw freehand.' };
    }

    if (state.interaction.kind === 'awaitingText') {
      return { completed: false, needsText: true };
    }

    if (state.interaction.kind !== 'placing') {
      return { completed: false };
    }

    if (!isValidPoint(time, price)) {
      return { completed: false, error: 'Select a valid time/price on the chart.' };
    }

    const point: ChartPoint = { time, price: price as number };
    // Ignore duplicate consecutive taps at the same anchor.
    const last = state.interaction.anchors[state.interaction.anchors.length - 1];
    if (last && pointsEqual(last, point)) {
      return { completed: false };
    }

    const anchors = [...state.interaction.anchors, point];
    const tool = state.interaction.tool;
    const required = state.interaction.required;

    if (anchors.length < required) {
      set({
        interaction: {
          kind: 'placing',
          tool,
          anchors,
          required,
          previewEnd: null,
        },
      });
      return { completed: false };
    }

    // Complete
    if (tool === 'measure') {
      set({
        pendingMeasure: { start: anchors[0], end: anchors[1] },
        selectedTool: 'cursor',
        selectedDrawingId: null,
        interaction: { kind: 'idle' },
      });
      return { completed: true };
    }

    const drawing = buildDrawingFromAnchors(tool, symbol, anchors, look);
    if (!drawing) {
      if (tool === 'longPosition' || tool === 'shortPosition') {
        const err =
          tool === 'longPosition'
            ? validateLongPosition(anchors[0].price, anchors[1].price, anchors[2].price)
            : validateShortPosition(anchors[0].price, anchors[1].price, anchors[2].price);
        set({
          interaction: {
            kind: 'placing',
            tool,
            anchors: [],
            required,
            previewEnd: null,
          },
        });
        return { completed: false, error: err ?? 'Invalid geometry.' };
      }
      if (
        anchors.length >= 2 &&
        pointsEqual(anchors[0], anchors[anchors.length - 1])
      ) {
        return { completed: false, error: 'Anchors must differ.' };
      }
      return { completed: false, error: 'Could not create drawing.' };
    }

    if (tool === 'text' || tool === 'note') {
      set({
        interaction: {
          kind: 'awaitingText',
          tool,
          time: anchors[0].time,
          price: anchors[0].price,
        },
      });
      return { completed: false, needsText: true };
    }

    set((s) => commitDrawing(s, drawing));
    return { completed: true, drawing };
  },

  updatePlacementPreview: (point) => {
    const { interaction } = get();
    if (interaction.kind !== 'placing') {
      return;
    }
    if (interaction.tool !== 'trendLine' || interaction.anchors.length !== 1) {
      return;
    }
    set({
      interaction: {
        ...interaction,
        previewEnd: point,
      },
    });
  },

  getPlacementPreview: () => {
    const { interaction } = get();
    if (
      interaction.kind !== 'placing' ||
      interaction.tool !== 'trendLine' ||
      interaction.anchors.length !== 1 ||
      !interaction.previewEnd
    ) {
      return null;
    }
    return buildTrendPreview({
      symbol: 'BTCUSDT',
      start: interaction.anchors[0],
      end: interaction.previewEnd,
      appearance: defaultAppearance(),
    });
  },

  beginAnchorDrag: (drawingId, handleIndex) => {
    const drawing = get().drawings.find((item) => item.id === drawingId);
    if (!drawing || drawing.locked) {
      return false;
    }
    if (
      drawing.type !== 'trendLine' &&
      drawing.type !== 'horizontalLine' &&
      drawing.type !== 'verticalLine'
    ) {
      return false;
    }
    set({
      selectedDrawingId: drawingId,
      selectedTool: 'cursor',
      interaction: {
        kind: 'dragging-anchor',
        drawingId,
        handleIndex,
        before: cloneDrawing(drawing),
      },
    });
    return true;
  },

  updateAnchorDrag: (point) => {
    const { interaction, drawings } = get();
    if (interaction.kind !== 'dragging-anchor') {
      return;
    }
    if (!isValidPoint(point.time, point.price)) {
      return;
    }
    const current = drawings.find((item) => item.id === interaction.drawingId);
    if (!current) {
      return;
    }
    const next = updateDrawingAnchor(current, interaction.handleIndex, point);
    if (!next) {
      return;
    }
    set({ drawings: replaceDrawingInList(drawings, next) });
  },

  endAnchorDrag: (commit) => {
    const { interaction, drawings } = get();
    if (interaction.kind !== 'dragging-anchor') {
      return;
    }
    const current = drawings.find((item) => item.id === interaction.drawingId);
    if (!commit || !current || drawingsEqual(interaction.before, current)) {
      set({
        drawings: replaceDrawingInList(drawings, interaction.before),
        interaction: { kind: 'idle' },
        selectedDrawingId: interaction.drawingId,
      });
      return;
    }
    set((state) => ({
      interaction: { kind: 'idle' },
      selectedDrawingId: interaction.drawingId,
      ...pushUndo(state.undoStack, {
        type: 'update',
        before: interaction.before,
        after: cloneDrawing(current),
      }),
    }));
  },

  beginBodyDrag: (drawingId, origin) => {
    const drawing = get().drawings.find((item) => item.id === drawingId);
    if (!drawing || drawing.locked) {
      return false;
    }
    if (
      drawing.type !== 'trendLine' &&
      drawing.type !== 'horizontalLine' &&
      drawing.type !== 'verticalLine'
    ) {
      return false;
    }
    set({
      selectedDrawingId: drawingId,
      selectedTool: 'cursor',
      interaction: {
        kind: 'dragging-body',
        drawingId,
        before: cloneDrawing(drawing),
        origin,
      },
    });
    return true;
  },

  updateBodyDrag: (point) => {
    const { interaction, drawings } = get();
    if (interaction.kind !== 'dragging-body') {
      return;
    }
    if (!isValidPoint(point.time, point.price)) {
      return;
    }
    const next = translateDrawing(interaction.before, {
      time: point.time - interaction.origin.time,
      price: point.price - interaction.origin.price,
    });
    if (!next) {
      return;
    }
    set({ drawings: replaceDrawingInList(drawings, next) });
  },

  endBodyDrag: (commit) => {
    const { interaction, drawings } = get();
    if (interaction.kind !== 'dragging-body') {
      return;
    }
    const current = drawings.find((item) => item.id === interaction.drawingId);
    if (!commit || !current || drawingsEqual(interaction.before, current)) {
      set({
        drawings: replaceDrawingInList(drawings, interaction.before),
        interaction: { kind: 'idle' },
        selectedDrawingId: interaction.drawingId,
      });
      return;
    }
    set((state) => ({
      interaction: { kind: 'idle' },
      selectedDrawingId: interaction.drawingId,
      ...pushUndo(state.undoStack, {
        type: 'update',
        before: interaction.before,
        after: cloneDrawing(current),
      }),
    }));
  },

  updateSelectedAppearance: (patch) => {
    const { selectedDrawingId, drawings } = get();
    if (!selectedDrawingId) {
      return;
    }
    const current = drawings.find((item) => item.id === selectedDrawingId);
    if (!current) {
      return;
    }
    const after = applyDrawingAppearance(current, patch);
    if (drawingsEqual(current, after)) {
      return;
    }
    set((state) => ({
      drawings: replaceDrawingInList(state.drawings, after),
      ...pushUndo(state.undoStack, {
        type: 'update',
        before: cloneDrawing(current),
        after: cloneDrawing(after),
      }),
    }));
  },

  toggleSelectedLock: () => {
    const { selectedDrawingId, drawings } = get();
    if (!selectedDrawingId) {
      return;
    }
    const current = drawings.find((item) => item.id === selectedDrawingId);
    if (!current) {
      return;
    }
    const after = setDrawingLocked(current, !current.locked);
    set((state) => ({
      drawings: replaceDrawingInList(state.drawings, after),
      ...pushUndo(state.undoStack, {
        type: 'update',
        before: cloneDrawing(current),
        after: cloneDrawing(after),
      }),
    }));
  },

  deleteSelected: () => {
    const { selectedDrawingId } = get();
    if (!selectedDrawingId) {
      return;
    }
    get().removeDrawingById(selectedDrawingId);
  },

  appendFreehandPoint: (point) => {
    const { interaction } = get();
    if (interaction.kind !== 'freehand') {
      return;
    }
    if (!isValidPoint(point.time, point.price)) {
      return;
    }
    const next = [...interaction.points, point];
    set({
      interaction: {
        kind: 'freehand',
        points:
          next.length > FREEHAND_MAX_POINTS
            ? downsampleFreehandPoints(next)
            : next,
      },
    });
  },

  finishFreehand: ({ symbol, appearance }) => {
    const { interaction } = get();
    if (interaction.kind !== 'freehand' || interaction.points.length < 2) {
      set({ selectedTool: 'cursor', interaction: { kind: 'idle' } });
      return null;
    }
    const drawing: ChartDrawing = {
      id: createId(),
      type: 'freehand',
      symbol,
      points: downsampleFreehandPoints(interaction.points),
      appearance: appearance ?? defaultAppearance(),
      createdAt: Date.now(),
    };
    set((s) => commitDrawing(s, drawing));
    return drawing;
  },

  commitTextAnnotation: ({ symbol, text, appearance }) => {
    const { interaction } = get();
    if (interaction.kind !== 'awaitingText') {
      return { ok: false, error: 'No text placement in progress.' };
    }
    const error = validateAnnotationText(text, DRAWING_TEXT_MAX_LENGTH);
    if (error) {
      return { ok: false, error };
    }
    const drawing: ChartDrawing = {
      id: createId(),
      type: interaction.tool,
      symbol,
      time: interaction.time,
      price: interaction.price,
      text: text.trim(),
      appearance: appearance ?? defaultAppearance(),
      createdAt: Date.now(),
    };
    set((s) => commitDrawing(s, drawing));
    return { ok: true, drawing };
  },

  eraseAt: ({ hitDrawingId }) => {
    if (!hitDrawingId) {
      return null;
    }
    const drawing = get().drawings.find((d) => d.id === hitDrawingId) ?? null;
    if (!drawing) {
      return null;
    }
    get().removeDrawingById(hitDrawingId);
    return drawing;
  },

  removeDrawingById: (id) => {
    const drawing = get().drawings.find((d) => d.id === id);
    if (!drawing) {
      return;
    }
    const keepErasing =
      get().selectedTool === 'eraser' || get().interaction.kind === 'erasing';
    set((state) => ({
      drawings: state.drawings.filter((d) => d.id !== id),
      selectedDrawingId:
        state.selectedDrawingId === id ? null : state.selectedDrawingId,
      // Eraser stays active until the user cancels or picks another tool.
      selectedTool: keepErasing ? 'eraser' : 'cursor',
      interaction: keepErasing
        ? { kind: 'erasing' as const }
        : { kind: 'idle' as const },
      ...pushUndo(state.undoStack, { type: 'remove', drawing }),
    }));
  },

  undo: () => {
    const { undoStack, drawings, redoStack } = get();
    if (undoStack.length === 0) {
      return;
    }
    const action = undoStack[undoStack.length - 1];
    let nextDrawings = drawings;
    let selectedDrawingId: string | null = null;
    if (action.type === 'add') {
      nextDrawings = drawings.filter((d) => d.id !== action.drawing.id);
    } else if (action.type === 'remove') {
      nextDrawings = [...drawings, action.drawing];
      selectedDrawingId = action.drawing.id;
    } else if (action.type === 'clear') {
      nextDrawings = action.drawings;
    } else if (action.type === 'update') {
      nextDrawings = replaceDrawingInList(drawings, action.before);
      selectedDrawingId = action.before.id;
    }
    set({
      drawings: nextDrawings,
      undoStack: undoStack.slice(0, -1),
      redoStack: [...redoStack, action],
      selectedTool: 'cursor',
      selectedDrawingId,
      interaction: { kind: 'idle' },
      pendingMeasure: null,
    });
  },

  redo: () => {
    const { redoStack, drawings, undoStack } = get();
    if (redoStack.length === 0) {
      return;
    }
    const action = redoStack[redoStack.length - 1];
    let nextDrawings = drawings;
    let selectedDrawingId: string | null = null;
    if (action.type === 'add') {
      nextDrawings = [...drawings, action.drawing];
      selectedDrawingId = action.drawing.id;
    } else if (action.type === 'remove') {
      nextDrawings = drawings.filter((d) => d.id !== action.drawing.id);
    } else if (action.type === 'clear') {
      nextDrawings = [];
    } else if (action.type === 'update') {
      nextDrawings = replaceDrawingInList(drawings, action.after);
      selectedDrawingId = action.after.id;
    }
    set({
      drawings: nextDrawings,
      redoStack: redoStack.slice(0, -1),
      undoStack: [...undoStack, action],
      selectedTool: 'cursor',
      selectedDrawingId,
      interaction: { kind: 'idle' },
      pendingMeasure: null,
    });
  },

  clearAll: () => {
    const { drawings } = get();
    if (drawings.length === 0) {
      return;
    }
    set((state) => ({
      drawings: [],
      selectedTool: 'cursor',
      selectedDrawingId: null,
      interaction: { kind: 'idle' },
      pendingMeasure: null,
      ...pushUndo(state.undoStack, { type: 'clear', drawings: [...drawings] }),
    }));
  },

  canUndo: () => get().undoStack.length > 0,
  canRedo: () => get().redoStack.length > 0,

  setDrawings: (drawings) => {
    set({
      drawings,
      undoStack: [],
      redoStack: [],
      selectedTool: 'cursor',
      selectedDrawingId: null,
      interaction: { kind: 'idle' },
      pendingMeasure: null,
    });
  },

  clearPendingMeasure: () => set({ pendingMeasure: null }),
}));

function buildDrawingFromAnchors(
  tool: DrawingToolId,
  symbol: string,
  anchors: ChartPoint[],
  appearance: DrawingAppearance,
): ChartDrawing | null {
  const base = {
    id: createId(),
    symbol,
    appearance,
    createdAt: Date.now(),
    locked: false,
  };

  switch (tool) {
    case 'horizontalLine':
      return { ...base, type: 'horizontalLine', price: anchors[0].price };
    case 'verticalLine':
      return { ...base, type: 'verticalLine', time: anchors[0].time };
    case 'horizontalRay':
      return {
        ...base,
        type: 'horizontalRay',
        startTime: anchors[0].time,
        startPrice: anchors[0].price,
        endTime: anchors[0].time + 1,
        endPrice: anchors[0].price,
      };
    case 'trendLine':
    case 'arrowLine':
    case 'doubleArrow':
    case 'ray':
    case 'extendedLine': {
      if (pointsEqual(anchors[0], anchors[1])) {
        return null;
      }
      return {
        ...base,
        type: tool,
        startTime: anchors[0].time,
        startPrice: anchors[0].price,
        endTime: anchors[1].time,
        endPrice: anchors[1].price,
      };
    }
    case 'fibRetracement':
      return {
        ...base,
        type: 'fibRetracement',
        startTime: anchors[0].time,
        startPrice: anchors[0].price,
        endTime: anchors[1].time,
        endPrice: anchors[1].price,
      };
    case 'fibExtension':
      return {
        ...base,
        type: 'fibExtension',
        aTime: anchors[0].time,
        aPrice: anchors[0].price,
        bTime: anchors[1].time,
        bPrice: anchors[1].price,
        cTime: anchors[2].time,
        cPrice: anchors[2].price,
      };
    case 'abcdPattern':
      return {
        ...base,
        type: 'abcdPattern',
        points: [anchors[0], anchors[1], anchors[2], anchors[3]],
      };
    case 'trianglePattern':
    case 'triangle':
      return {
        ...base,
        type: tool === 'triangle' ? 'triangle' : 'trianglePattern',
        points: [anchors[0], anchors[1], anchors[2]],
      };
    case 'longPosition': {
      if (validateLongPosition(anchors[0].price, anchors[1].price, anchors[2].price)) {
        return null;
      }
      return {
        ...base,
        type: 'longPosition',
        entryTime: anchors[0].time,
        entryPrice: anchors[0].price,
        targetPrice: anchors[1].price,
        stopPrice: anchors[2].price,
        endTime: Math.max(anchors[0].time, anchors[1].time, anchors[2].time) + 1,
      };
    }
    case 'shortPosition': {
      if (validateShortPosition(anchors[0].price, anchors[1].price, anchors[2].price)) {
        return null;
      }
      return {
        ...base,
        type: 'shortPosition',
        entryTime: anchors[0].time,
        entryPrice: anchors[0].price,
        targetPrice: anchors[1].price,
        stopPrice: anchors[2].price,
        endTime: Math.max(anchors[0].time, anchors[1].time, anchors[2].time) + 1,
      };
    }
    case 'rectangle':
    case 'roundedRectangle':
    case 'ellipse':
    case 'circle':
      return {
        ...base,
        type: tool,
        startTime: anchors[0].time,
        startPrice: anchors[0].price,
        endTime: anchors[1].time,
        endPrice: anchors[1].price,
      };
    case 'checkmark':
    case 'crossMarker':
    case 'upArrow':
    case 'downArrow':
      return {
        ...base,
        type: tool,
        time: anchors[0].time,
        price: anchors[0].price,
      };
    case 'text':
    case 'note':
      // Handled via awaitingText
      return null;
    case 'priceRange':
      return {
        ...base,
        type: 'priceRange',
        time: anchors[0].time,
        startPrice: anchors[0].price,
        endPrice: anchors[1].price,
      };
    case 'dateRange':
      return {
        ...base,
        type: 'dateRange',
        startTime: anchors[0].time,
        endTime: anchors[1].time,
        price: anchors[0].price,
      };
    case 'priceDateRange':
      return {
        ...base,
        type: 'priceDateRange',
        startTime: anchors[0].time,
        startPrice: anchors[0].price,
        endTime: anchors[1].time,
        endPrice: anchors[1].price,
      };
    default:
      return null;
  }
}
