import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { brandAssetStatus } from './brandAssets';

describe('brandAssets', () => {
  it('records the locally bundled authorized chart background', () => {
    assert.equal(brandAssetStatus.chartBackground.availability, 'bundled_locally');
    assert.equal(
      brandAssetStatus.chartBackground.localPath,
      'assets/chart/bg-default.webp',
    );
    assert.equal(brandAssetStatus.launcherIconAndSplash.preserved, true);
    assert.equal(brandAssetStatus.symbolGeometry.componentReady, true);
    assert.equal(brandAssetStatus.wordmark.renderInPhase02, true);
    assert.match(brandAssetStatus.chartBackground.runtime, /WebView CSS data-URI/i);
    assert.match(brandAssetStatus.chartBackground.runtime, /OHLC overlays/i);
  });
});
