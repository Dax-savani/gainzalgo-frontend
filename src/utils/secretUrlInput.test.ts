import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { webhookUrlKeyboardType } from './secretUrlInput';

describe('webhookUrlKeyboardType', () => {
  it('uses default on Android so secureTextEntry masking works', () => {
    assert.equal(webhookUrlKeyboardType('android'), 'default');
  });

  it('keeps url keyboard on iOS', () => {
    assert.equal(webhookUrlKeyboardType('ios'), 'url');
  });
});
