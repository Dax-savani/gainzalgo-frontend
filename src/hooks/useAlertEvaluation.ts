import { useEffect, useMemo, useRef } from 'react';

import { deliverAlertEvent } from '../services/alerts/alertDelivery';
import {
  evaluateAlertRules,
  toAlertEventRecord,
} from '../services/alerts/alertEvaluator';
import { useAlertsStore } from '../store/useAlertsStore';
import type { Candle, Timeframe } from '../types/market';
import type { ChartSignalMarker } from '../types/signals';
import { buildChartSignalMarkers } from '../utils/signalEngine';

interface UseAlertEvaluationOptions {
  /**
   * Candles for chart markers — must be the visible Replay series during Replay
   * (aggregate-trade reconstructions included), otherwise the live series.
   */
  markerCandles: Candle[];
  /**
   * Live market series for alert delivery evaluation.
   * Replay never delivers; this series is ignored for markers.
   */
  evaluationCandles: Candle[];
  timeframe: Timeframe;
  isReplay: boolean;
}

export function useAlertEvaluation({
  markerCandles,
  evaluationCandles,
  timeframe,
  isReplay,
}: UseAlertEvaluationOptions) {
  const saved = useAlertsStore((state) => state.saved);
  const hydrated = useAlertsStore((state) => state.hydrated);
  const lastEvaluated = useAlertsStore((state) => state.lastEvaluated);
  const recentEventIds = useAlertsStore((state) => state.recentEventIds);
  const setEvaluationCursor = useAlertsStore((state) => state.setEvaluationCursor);
  const pushEvent = useAlertsStore((state) => state.pushEvent);

  const bootstrappedRef = useRef<Record<string, boolean>>({});
  const deliveringRef = useRef(false);

  const markers: ChartSignalMarker[] = useMemo(
    () => buildChartSignalMarkers(markerCandles, timeframe),
    [markerCandles, timeframe],
  );

  useEffect(() => {
    if (!hydrated || evaluationCandles.length === 0) {
      return;
    }

    const key = `${timeframe}`;
    const isHistoricalBootstrap = !bootstrappedRef.current[key];
    const matchingRules = saved.rules.filter(
      (rule) => rule.timeframe === timeframe && rule.symbol === 'BTCUSDT',
    );

    const evaluation = evaluateAlertRules({
      candles: evaluationCandles,
      timeframe,
      rules: matchingRules,
      recentEventIds,
      lastEvaluated,
      isReplay,
      isHistoricalBootstrap,
    });

    if (isHistoricalBootstrap) {
      bootstrappedRef.current[key] = true;
      void setEvaluationCursor(
        evaluation.nextLastEvaluated,
        evaluation.nextRecentEventIds,
      );
      return;
    }

    if (isReplay || evaluation.deliverable.length === 0 || deliveringRef.current) {
      return;
    }

    deliveringRef.current = true;
    void (async () => {
      try {
        for (const item of evaluation.deliverable) {
          const delivery = await deliverAlertEvent({
            signal: item.signal,
            rule: item.rule,
            eventId: item.eventId,
            destinations: saved.destinations.map((dest) => ({
              id: dest.id,
              kind: dest.kind,
            })),
            emailAddress: saved.email?.address ?? null,
            emailVerified: saved.email?.verified === true,
          });
          pushEvent(
            toAlertEventRecord({
              signal: item.signal,
              ruleId: item.rule.id,
              eventId: item.eventId,
              delivery,
            }),
          );
        }
        await setEvaluationCursor(
          evaluation.nextLastEvaluated,
          evaluation.nextRecentEventIds,
        );
      } finally {
        deliveringRef.current = false;
      }
    })();
  }, [
    evaluationCandles,
    hydrated,
    isReplay,
    lastEvaluated,
    pushEvent,
    recentEventIds,
    saved.destinations,
    saved.email?.address,
    saved.email?.verified,
    saved.rules,
    setEvaluationCursor,
    timeframe,
  ]);

  return { markers };
}
