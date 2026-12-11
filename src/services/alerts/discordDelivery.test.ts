import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { DemoSignal } from '../../types/signals';
import { sendDiscordAlert } from './discordDelivery';
import { buildWebhookPayload, sendGenericWebhook } from './webhookDelivery';

const signal: DemoSignal = {
  side: 'buy',
  symbol: 'BTCUSDT',
  timeframe: '15m',
  strategyId: 'sma_20_44',
  strategyLabel: 'MA 20/44',
  candleTime: 100,
  signalPrice: 42000,
  generatedAt: 1,
  isDemoStrategy: true,
};

describe('alert delivery mocks', () => {
  it('sends a mocked Discord success and handles 429', async () => {
    const ok = await sendDiscordAlert({
      webhookUrl: 'https://discord.com/api/webhooks/1/token',
      signal,
      fetchImpl: async () =>
        new Response(null, { status: 204 }) as unknown as Response,
    });
    assert.equal(ok.ok, true);

    const limited = await sendDiscordAlert({
      webhookUrl: 'https://discord.com/api/webhooks/1/token',
      signal,
      fetchImpl: async () =>
        new Response(null, { status: 429 }) as unknown as Response,
    });
    assert.equal(limited.status, 'rate_limited');
  });

  it('rejects invalid webhook URLs and reports mocked failures', async () => {
    const invalid = await sendGenericWebhook({
      webhookUrl: 'http://localhost/hook',
      signal,
      eventId: 'e1',
    });
    assert.equal(invalid.status, 'unavailable');

    const failed = await sendGenericWebhook({
      webhookUrl: 'https://example.com/hook',
      signal,
      eventId: 'e1',
      fetchImpl: async () =>
        new Response('nope', { status: 500 }) as unknown as Response,
    });
    assert.equal(failed.ok, false);
    assert.equal(failed.status, 'failed');
  });

  it('builds a webhook payload with SMA 20/44 wording and the signal strategy id', () => {
    const payload = buildWebhookPayload(signal, 'e1');
    assert.equal(payload.strategy, 'sma_20_44');
    assert.equal(payload.strategyLabel, 'SMA 20/44');
    assert.equal(payload.isDemoStrategy, true);
  });
});
