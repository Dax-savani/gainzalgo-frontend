import type {
  ChartBridgeInboundMessage,
  ChartBridgeOutboundMessage,
} from '../types/chart';
import type { Candle } from '../types/market';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isCandle(value: unknown): value is Candle {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.time === 'number' &&
    typeof value.open === 'number' &&
    typeof value.high === 'number' &&
    typeof value.low === 'number' &&
    typeof value.close === 'number' &&
    typeof value.volume === 'number'
  );
}

export function parseInboundChartMessage(
  raw: string,
): ChartBridgeInboundMessage | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!isRecord(parsed) || typeof parsed.type !== 'string') {
    return null;
  }

  switch (parsed.type) {
    case 'ready':
      return { type: 'ready' };
    case 'error':
      if (typeof parsed.message !== 'string') {
        return null;
      }
      return { type: 'error', message: parsed.message };
    case 'candleSelect': {
      const time =
        parsed.time === null
          ? null
          : typeof parsed.time === 'number'
            ? parsed.time
            : null;
      const candle =
        parsed.candle === null
          ? null
          : isCandle(parsed.candle)
            ? parsed.candle
            : null;
      if (parsed.time !== null && typeof parsed.time !== 'number') {
        return null;
      }
      if (parsed.candle !== null && !isCandle(parsed.candle)) {
        return null;
      }
      return { type: parsed.type, time, candle };
    }
    case 'crosshairMove': {
      const time =
        parsed.time === null
          ? null
          : typeof parsed.time === 'number'
            ? parsed.time
            : null;
      const price =
        parsed.price === null || parsed.price === undefined
          ? null
          : typeof parsed.price === 'number'
            ? parsed.price
            : null;
      const candle =
        parsed.candle === null
          ? null
          : isCandle(parsed.candle)
            ? parsed.candle
            : null;
      if (parsed.time !== null && typeof parsed.time !== 'number') {
        return null;
      }
      if (
        parsed.price != null &&
        parsed.price !== undefined &&
        typeof parsed.price !== 'number'
      ) {
        return null;
      }
      if (parsed.candle !== null && !isCandle(parsed.candle)) {
        return null;
      }
      return { type: 'crosshairMove', time, price, candle };
    }
    case 'chartClick': {
      const time =
        parsed.time === null
          ? null
          : typeof parsed.time === 'number'
            ? parsed.time
            : null;
      const price =
        parsed.price === null
          ? null
          : typeof parsed.price === 'number'
            ? parsed.price
            : null;
      const candle =
        parsed.candle === null
          ? null
          : isCandle(parsed.candle)
            ? parsed.candle
            : null;
      if (parsed.time !== null && typeof parsed.time !== 'number') {
        return null;
      }
      if (parsed.price !== null && typeof parsed.price !== 'number') {
        return null;
      }
      if (parsed.candle !== null && !isCandle(parsed.candle)) {
        return null;
      }
      return { type: 'chartClick', time, price, candle };
    }
    case 'drawingHit': {
      if (parsed.id !== null && typeof parsed.id !== 'string') {
        return null;
      }
      if (parsed.time !== null && typeof parsed.time !== 'number') {
        return null;
      }
      if (parsed.price !== null && typeof parsed.price !== 'number') {
        return null;
      }
      return {
        type: 'drawingHit',
        id: parsed.id,
        time: parsed.time,
        price: parsed.price,
      };
    }
    case 'freehandPoint': {
      if (
        parsed.phase !== 'start' &&
        parsed.phase !== 'move' &&
        parsed.phase !== 'end'
      ) {
        return null;
      }
      if (parsed.time !== null && typeof parsed.time !== 'number') {
        return null;
      }
      if (parsed.price !== null && typeof parsed.price !== 'number') {
        return null;
      }
      return {
        type: 'freehandPoint',
        time: parsed.time,
        price: parsed.price,
        phase: parsed.phase,
      };
    }
    case 'drawingPointer': {
      if (
        parsed.phase !== 'start' &&
        parsed.phase !== 'move' &&
        parsed.phase !== 'end' &&
        parsed.phase !== 'cancel'
      ) {
        return null;
      }
      if (
        parsed.target !== 'empty' &&
        parsed.target !== 'body' &&
        parsed.target !== 'handle'
      ) {
        return null;
      }
      if (parsed.time !== null && typeof parsed.time !== 'number') {
        return null;
      }
      if (parsed.price !== null && typeof parsed.price !== 'number') {
        return null;
      }
      if (parsed.drawingId !== null && typeof parsed.drawingId !== 'string') {
        return null;
      }
      if (
        parsed.handleIndex !== null &&
        parsed.handleIndex !== 0 &&
        parsed.handleIndex !== 1
      ) {
        return null;
      }
      return {
        type: 'drawingPointer',
        phase: parsed.phase,
        time: parsed.time,
        price: parsed.price,
        target: parsed.target,
        drawingId: parsed.drawingId,
        handleIndex: parsed.handleIndex,
        moved: parsed.moved === true,
      };
    }
    case 'drawingsRenderStatus': {
      if (
        typeof parsed.unresolved !== 'number' ||
        typeof parsed.rendered !== 'number' ||
        typeof parsed.total !== 'number'
      ) {
        return null;
      }
      return {
        type: 'drawingsRenderStatus',
        unresolved: parsed.unresolved,
        rendered: parsed.rendered,
        total: parsed.total,
      };
    }
    default:
      return null;
  }
}

export function serializeOutboundChartMessage(
  message: ChartBridgeOutboundMessage,
): string {
  return JSON.stringify(message);
}
