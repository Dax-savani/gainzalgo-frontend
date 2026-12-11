import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import { getSupportedDrawingTools } from '../constants/drawingToolsCatalog';
import { useDrawingStore } from '../store/drawingStore';
import { toDrawingBridgeItems } from './drawingBridge';
import {
  fibExtensionLevels,
  fibRetracementLevels,
  formatRiskRewardLabel,
  priceDifference,
} from './drawingGeometry';
import {
  arrowHeadPoints,
  clippedLine,
  isDrawingWithinReplayHorizon,
  priceScaleModePolicy,
} from './drawingOverlayMath';

function resetStore() {
  useDrawingStore.getState().setDrawings([]);
  useDrawingStore.getState().cancelInteraction();
}

describe('drawingEngine regression', () => {
  beforeEach(resetStore);

  it('supports only the final four assessment tools in the store', () => {
    assert.deepEqual(
      getSupportedDrawingTools()
        .map((tool) => tool.id)
        .sort(),
      ['cursor', 'horizontalLine', 'trendLine', 'verticalLine'].sort(),
    );
  });

  it('anchors horizontal and vertical lines', () => {
    useDrawingStore.getState().setSelectedTool('horizontalLine');
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 1,
      price: 50000,
    });
    useDrawingStore.getState().setSelectedTool('verticalLine');
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 42,
      price: 1,
    });
    const [horizontal, vertical] = useDrawingStore.getState().drawings;
    assert.equal(horizontal.type, 'horizontalLine');
    assert.equal(
      horizontal.type === 'horizontalLine' ? horizontal.price : null,
      50000,
    );
    assert.equal(vertical.type, 'verticalLine');
    assert.equal(vertical.type === 'verticalLine' ? vertical.time : null, 42);
  });

  it('stores trend line endpoints and rejects zero-length', () => {
    useDrawingStore.getState().setSelectedTool('trendLine');
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 1,
      price: 10,
    });
    const rejected = useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 1,
      price: 10,
    });
    assert.equal(rejected.completed, false);

    useDrawingStore.getState().setSelectedTool('trendLine');
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 1,
      price: 10,
    });
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 5,
      price: 20,
    });
    const line = useDrawingStore.getState().drawings[0];
    assert.equal(line.type, 'trendLine');
    if (line.type === 'trendLine') {
      assert.equal(line.startTime, 1);
      assert.equal(line.endTime, 5);
      assert.equal(line.startPrice, 10);
      assert.equal(line.endPrice, 20);
    }
  });

  it('retains shared overlay math helpers used by the remaining renderer', () => {
    const head = arrowHeadPoints({ x: 0, y: 0 }, { x: 30, y: 0 });
    assert.ok(head && head[0].x === 30);
    const ray = clippedLine({ x: 10, y: 10 }, { x: 20, y: 10 }, 100, 50, true);
    assert.ok(ray && ray.start.x >= 10 - 1e-6);
    assert.equal(priceScaleModePolicy().storesAbsolutePrices, true);
    assert.equal(
      isDrawingWithinReplayHorizon({ type: 'verticalLine', time: 100 }, 50),
      false,
    );
  });

  it('retains shared geometry helpers without exposing advanced tools', () => {
    assert.equal(fibRetracementLevels(100, 200)[0].price, 200);
    assert.equal(fibExtensionLevels(100, 200, 150)[1].price, 250);
    assert.equal(formatRiskRewardLabel(100, 120, 90), 'Risk:Reward 1:2.00');
    assert.deepEqual(priceDifference(100, 125), { absolute: 25, percent: 25 });
  });

  it('supports clear-all undo for the remaining tools', () => {
    useDrawingStore.getState().setSelectedTool('horizontalLine');
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 1,
      price: 9,
    });
    useDrawingStore.getState().clearAll();
    assert.equal(useDrawingStore.getState().drawings.length, 0);
    useDrawingStore.getState().undo();
    assert.equal(useDrawingStore.getState().drawings.length, 1);
    useDrawingStore.getState().redo();
    assert.equal(useDrawingStore.getState().drawings.length, 0);
  });

  it('serializes appearance for bridge for remaining drawings', () => {
    useDrawingStore.getState().setSelectedTool('horizontalLine');
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: 1,
      price: 111,
      appearance: {
        color: '#FFFFFF',
        lineWidth: 3,
        opacity: 0.5,
        lineStyle: 'dashed',
      },
    });
    const items = toDrawingBridgeItems(useDrawingStore.getState().drawings);
    assert.equal(items[0].lineWidth, 3);
    assert.equal(items[0].lineStyle, 2);
  });

  it('places and moves trend/vertical anchors beyond the latest candle time', () => {
    const lastBar = 1_700_001_800;
    const tf = 900;
    const future = lastBar + 4 * tf;

    useDrawingStore.getState().setSelectedTool('verticalLine');
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: future,
      price: 50_000,
    });
    const vertical = useDrawingStore.getState().drawings[0];
    assert.equal(
      vertical && vertical.type === 'verticalLine' ? vertical.time : null,
      future,
    );

    useDrawingStore.getState().setSelectedTool('trendLine');
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: lastBar,
      price: 100,
    });
    useDrawingStore.getState().updatePlacementPreview({
      time: future,
      price: 120,
    });
    const preview = useDrawingStore.getState().getPlacementPreview();
    assert.equal(
      preview && preview.type === 'trendLine' ? preview.endTime : null,
      future,
    );
    useDrawingStore.getState().placePoint({
      symbol: 'BTCUSDT',
      time: future,
      price: 120,
    });
    const trend = useDrawingStore.getState().drawings[1];
    assert.equal(
      trend && trend.type === 'trendLine' ? trend.endTime : null,
      future,
    );

    const trendId = trend!.id;
    assert.equal(useDrawingStore.getState().beginAnchorDrag(trendId, 1), true);
    const farther = future + 2 * tf;
    useDrawingStore.getState().updateAnchorDrag({ time: farther, price: 130 });
    useDrawingStore.getState().endAnchorDrag(true);
    const edited = useDrawingStore.getState().drawings[1];
    assert.equal(
      edited && edited.type === 'trendLine' ? edited.endTime : null,
      farther,
    );

    assert.equal(
      useDrawingStore.getState().beginBodyDrag(trendId, {
        time: lastBar,
        price: 100,
      }),
      true,
    );
    useDrawingStore.getState().updateBodyDrag({
      time: lastBar + tf,
      price: 105,
    });
    useDrawingStore.getState().endBodyDrag(true);
    const moved = useDrawingStore.getState().drawings[1];
    if (moved?.type === 'trendLine') {
      assert.equal(moved.startTime, lastBar + tf);
      assert.equal(moved.endTime, farther + tf);
    } else {
      assert.fail('expected trend line after body drag');
    }

    const bridge = toDrawingBridgeItems(useDrawingStore.getState().drawings);
    assert.equal(
      bridge.find((item) => item.type === 'verticalLine')?.time,
      future,
    );
    assert.equal(
      isDrawingWithinReplayHorizon(
        { type: 'verticalLine', time: future },
        lastBar,
      ),
      false,
    );
    assert.equal(
      isDrawingWithinReplayHorizon({ type: 'horizontalLine' }, lastBar),
      true,
    );
  });
});
