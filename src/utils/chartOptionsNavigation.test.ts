import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  resolveChartOptionsScrollY,
  resolveChartOptionsSection,
  resolveSupportedChartType,
  shouldApplyTimeframeChange,
  shouldScrollChartOptionsToTimeframe,
  shouldShowChartOptions,
  shouldStartReplayFromOptions,
} from './chartOptionsNavigation';

describe('chartOptionsNavigation', () => {
  it('blocks timeframe changes during Replay and no-ops current TF', () => {
    assert.equal(
      shouldApplyTimeframeChange({
        next: '1h',
        current: '15m',
        replayActive: true,
      }),
      false,
    );
    assert.equal(
      shouldApplyTimeframeChange({
        next: '15m',
        current: '15m',
        replayActive: false,
      }),
      false,
    );
    assert.equal(
      shouldApplyTimeframeChange({
        next: '1h',
        current: '15m',
        replayActive: false,
      }),
      true,
    );
  });

  it('prevents starting a second Replay session from Chart options', () => {
    assert.equal(shouldStartReplayFromOptions({ replayActive: false }), true);
    assert.equal(shouldStartReplayFromOptions({ replayActive: true }), false);
  });

  it('resolves only supported chart series types', () => {
    assert.equal(resolveSupportedChartType('bars'), 'bars');
    assert.equal(resolveSupportedChartType('area'), 'area');
    assert.equal(resolveSupportedChartType('candles'), 'candles');
    assert.equal(resolveSupportedChartType('heikin'), 'candles');
    assert.equal(resolveSupportedChartType('hollow'), 'candles');
  });

  it('hides Chart options while Alerts is open', () => {
    assert.equal(
      shouldShowChartOptions({
        chartOptionsOpen: true,
        alertsPanelOpen: false,
      }),
      true,
    );
    assert.equal(
      shouldShowChartOptions({
        chartOptionsOpen: true,
        alertsPanelOpen: true,
      }),
      false,
    );
  });

  it('maps menu and timeframe entry points to distinct sections', () => {
    assert.equal(resolveChartOptionsSection('menu'), 'top');
    assert.equal(resolveChartOptionsSection('timeframe'), 'timeframe');
    assert.equal(shouldScrollChartOptionsToTimeframe('top'), false);
    assert.equal(shouldScrollChartOptionsToTimeframe('timeframe'), true);
    assert.equal(shouldScrollChartOptionsToTimeframe(undefined), false);
  });

  it('scrolls to measured TIMEFRAME Y for shortcut and resets for menu', () => {
    assert.equal(
      resolveChartOptionsScrollY({
        section: 'timeframe',
        timeframeSectionY: 420,
      }),
      420,
    );
    assert.equal(
      resolveChartOptionsScrollY({
        section: 'timeframe',
        timeframeSectionY: null,
      }),
      0,
    );
    assert.equal(
      resolveChartOptionsScrollY({
        section: 'top',
        timeframeSectionY: 420,
      }),
      0,
    );
    assert.equal(
      resolveChartOptionsScrollY({
        section: 'timeframe',
        timeframeSectionY: -12,
      }),
      0,
    );
  });

  it('supports repeated open cycles across both entry points', () => {
    const cycles: Array<'menu' | 'timeframe'> = [
      'timeframe',
      'menu',
      'timeframe',
      'menu',
      'timeframe',
    ];
    const measuredY = 512;
    for (const entry of cycles) {
      const section = resolveChartOptionsSection(entry);
      const y = resolveChartOptionsScrollY({
        section,
        timeframeSectionY: measuredY,
      });
      if (entry === 'timeframe') {
        assert.equal(section, 'timeframe');
        assert.equal(y, measuredY);
        assert.equal(shouldScrollChartOptionsToTimeframe(section), true);
      } else {
        assert.equal(section, 'top');
        assert.equal(y, 0);
        assert.equal(shouldScrollChartOptionsToTimeframe(section), false);
      }
    }
  });
});
