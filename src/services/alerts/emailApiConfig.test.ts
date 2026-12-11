import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  DEFAULT_EMAIL_API_BASE_URL,
  resolveEmailApiBaseUrl,
} from './emailApiConfig';

describe('emailApiConfig', () => {
  it('prefers EXPO_PUBLIC_EMAIL_API_URL when set', () => {
    assert.equal(
      resolveEmailApiBaseUrl('https://example.com/api/'),
      'https://example.com/api',
    );
  });

  it('falls back to the deployed assessment backend', () => {
    assert.equal(resolveEmailApiBaseUrl(''), DEFAULT_EMAIL_API_BASE_URL);
    assert.equal(resolveEmailApiBaseUrl(undefined), DEFAULT_EMAIL_API_BASE_URL);
    assert.equal(resolveEmailApiBaseUrl('  '), DEFAULT_EMAIL_API_BASE_URL);
  });
});
