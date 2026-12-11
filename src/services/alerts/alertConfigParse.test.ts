import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { parseAlertsConfig } from './alertConfigParse';

function persisted(strategyId: unknown, channels = {
  email: true,
  discord: true,
  webhook: true,
}) {
  return {
    version: 1,
    rules: [
      {
        id: 'rule-1',
        symbol: 'BTCUSDT',
        displaySymbol: 'BTC/USDT',
        timeframe: '1h',
        ...(strategyId === undefined ? {} : { strategyId }),
        side: 'buy',
        channels,
      },
    ],
    destinations: [
      { id: 'dest-discord-1', kind: 'discord', label: 'discord…abcd', createdAt: 1 },
      { id: 'dest-webhook-1', kind: 'webhook', label: 'https://…', createdAt: 2 },
    ],
    email: { address: 'user@example.com', verified: true },
    secretKeys: { 'dest-discord-1': 'gainzalgo.alert.dest.dest-discord-1' },
  };
}

describe('parseAlertsConfig legacy EMA migration', () => {
  it('migrates legacy demo-ema-9-21 rules to sma_20_44 and disarms all channels', () => {
    const { config, migratedLegacyStrategy } = parseAlertsConfig(
      persisted('demo-ema-9-21'),
      '15m',
    );
    assert.equal(migratedLegacyStrategy, true);
    assert.equal(config.rules[0].strategyId, 'sma_20_44');
    assert.deepEqual(config.rules[0].channels, {
      email: false,
      discord: false,
      webhook: false,
    });
    // Rule shape other than strategy/channels is preserved.
    assert.equal(config.rules[0].id, 'rule-1');
    assert.equal(config.rules[0].timeframe, '1h');
    assert.equal(config.rules[0].side, 'buy');
  });

  it('preserves email, destinations, and secretKeys when disarming', () => {
    const { config } = parseAlertsConfig(persisted('demo-ema-9-21'), '15m');
    assert.equal(config.email?.address, 'user@example.com');
    assert.equal(config.destinations.length, 2);
    assert.deepEqual(
      config.destinations.map((d) => d.id),
      ['dest-discord-1', 'dest-webhook-1'],
    );
    assert.deepEqual(config.secretKeys, {
      'dest-discord-1': 'gainzalgo.alert.dest.dest-discord-1',
    });
  });

  it('treats rules with a missing strategyId as legacy and disarms them', () => {
    const { config, migratedLegacyStrategy } = parseAlertsConfig(
      persisted(undefined),
      '15m',
    );
    assert.equal(migratedLegacyStrategy, true);
    assert.equal(config.rules[0].channels.email, false);
  });

  it('is idempotent: sma_20_44 rules keep their armed channels', () => {
    const { config, migratedLegacyStrategy } = parseAlertsConfig(
      persisted('sma_20_44'),
      '15m',
    );
    assert.equal(migratedLegacyStrategy, false);
    assert.equal(config.rules[0].strategyId, 'sma_20_44');
    assert.deepEqual(config.rules[0].channels, {
      email: true,
      discord: true,
      webhook: true,
    });

    // Re-parsing a migrated config does not disarm anything further/again.
    const migrated = parseAlertsConfig(persisted('demo-ema-9-21'), '15m').config;
    const again = parseAlertsConfig(migrated, '15m');
    assert.equal(again.migratedLegacyStrategy, false);
    assert.equal(again.config.rules[0].strategyId, 'sma_20_44');
  });

  it('falls back to a default sma_20_44 rule for unusable input', () => {
    const { config, migratedLegacyStrategy } = parseAlertsConfig(null, '15m');
    assert.equal(migratedLegacyStrategy, false);
    assert.equal(config.rules[0].strategyId, 'sma_20_44');
  });
});
