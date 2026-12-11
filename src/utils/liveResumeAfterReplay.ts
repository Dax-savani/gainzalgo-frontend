/**
 * After exiting Replay, live market data should resume without forcing a full
 * Binance resubscribe when the socket is already healthy. Gap reconciliation
 * still runs so long-duration Replay does not leave a hole in the series.
 */
export function shouldReconnectSocketAfterLiveResume(socketStatus: string | null | undefined): boolean {
  return socketStatus !== 'connected';
}
