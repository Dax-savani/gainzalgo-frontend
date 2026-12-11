import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  downsampleFreehandPoints,
  elapsedSeconds,
  fibExtensionLevels,
  fibRetracementLevels,
  formatElapsed,
  formatFibLevelLabel,
  formatRiskRewardLabel,
  priceDifference,
  riskRewardRatio,
  validateAnnotationText,
  validateLongPosition,
  validateShortPosition,
} from './drawingGeometry';

describe('drawingGeometry', () => {
  it('computes fib retracement from swing-end convention', () => {
    const retrace = fibRetracementLevels(100, 200);
    assert.deepEqual(
      retrace.map((level) => ({
        ratio: level.ratio,
        price: Number(level.price.toFixed(1)),
      })),
      [
        { ratio: 0, price: 200 },
        { ratio: 0.236, price: 176.4 },
        { ratio: 0.382, price: 161.8 },
        { ratio: 0.5, price: 150 },
        { ratio: 0.618, price: 138.2 },
        { ratio: 0.786, price: 121.4 },
        { ratio: 1, price: 100 },
      ],
    );

    const reversed = fibRetracementLevels(200, 100);
    assert.equal(reversed[0].price, 100);
    assert.equal(reversed[reversed.length - 1].price, 200);

    const extension = fibExtensionLevels(100, 200, 150);
    assert.deepEqual(
      extension.map((level) => Number(level.price.toFixed(1))),
      [211.8, 250, 277.2, 311.8, 350, 411.8],
    );
    assert.equal(fibExtensionLevels(100, 150, 120).find((l) => l.ratio === 1)?.price, 170);
    assert.equal(fibExtensionLevels(200, 100, 150).find((l) => l.ratio === 1)?.price, 50);
  });

  it('validates long/short geometry and risk reward labels', () => {
    assert.equal(validateLongPosition(100, 120, 90), null);
    assert.ok(validateLongPosition(100, 90, 80));
    assert.equal(validateShortPosition(100, 80, 110), null);
    assert.ok(validateShortPosition(100, 120, 110));
    assert.equal(riskRewardRatio(100, 120, 90), 2);
    assert.equal(riskRewardRatio(100, 80, 110), 2);
    assert.equal(riskRewardRatio(100, 120, 100), null);
    assert.equal(formatRiskRewardLabel(100, 120, 90), 'Risk:Reward 1:2.00');
    assert.equal(formatRiskRewardLabel(100, 80, 110), 'Risk:Reward 1:2.00');
    assert.match(formatFibLevelLabel(0.618, 138.2), /0\.618/);
    assert.match(formatFibLevelLabel(0.618, 138.2), /138\.20/);
  });

  it('computes price and date measurements safely', () => {
    assert.deepEqual(priceDifference(100, 125), {
      absolute: 25,
      percent: 25,
    });
    assert.deepEqual(priceDifference(125, 100), {
      absolute: -25,
      percent: -20,
    });
    assert.equal(priceDifference(0, 10).percent, null);
    assert.equal(elapsedSeconds(0, 86400), 86400);
    assert.equal(formatElapsed(90), '1m 30s');
  });

  it('limits freehand points and validates annotation text', () => {
    const points = Array.from({ length: 500 }, (_, i) => ({
      time: i,
      price: i,
    }));
    assert.ok(downsampleFreehandPoints(points).length <= 200);
    assert.equal(validateAnnotationText(''), 'Text cannot be empty.');
    assert.equal(validateAnnotationText('hello'), null);
    assert.equal(validateAnnotationText(`O'Brien <test> "hi" 你好`), null);
  });
});
