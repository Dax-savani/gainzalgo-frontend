/**
 * Calculated multiline OHLC layout rules used by ChartStatusLine.
 * These are logical-width checks — not physical-device measurements.
 *
 * Normal layout (3 content rows including status):
 *   TF · status
 *   O  H  L
 *   C  change%
 */

export interface OhlcStatusLayout {
  /** Close and signed change share one row in the normal layout. */
  closeSharesRowWithChange: boolean;
  estimatedRowCount: number;
}

export function getOhlcStatusLayout(_width?: number): OhlcStatusLayout {
  return {
    closeSharesRowWithChange: true,
    // status + OHL + (C + change)
    estimatedRowCount: 3,
  };
}
