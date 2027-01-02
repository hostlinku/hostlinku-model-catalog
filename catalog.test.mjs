import assert from 'node:assert/strict';
import test from 'node:test';

const catalog = await import('./catalog.mjs');
const { catalogRows } = catalog;

const performanceModel = {
  id: 'claude-haiku-5-5',
  displayName: 'Claude Haiku 5.5',
  vendor: 'Anthropic',
  serviceModes: ['performance'],
  limits: { contextWindowTokens: 1_000_000, maxOutputTokens: 128_000 },
  capabilities: ['vision', 'function_calling'],
};
const priorityModel = {
  id: 'deepseek-v4-1-flash-hyper-fast',
  displayName: 'DeepSeek-V4.1-Flash Hyper Fast (1214)',
  vendor: 'DeepSeek',
  serviceModes: ['priority'],
  limits: { contextWindowTokens: 262_144, maxOutputTokens: 65_536 },
  capabilities: ['reasoning'],
};
const serverlessModel = {
  id: 'serverless-example',
  displayName: 'Serverless Example',
  vendor: 'Example',
  serviceModes: ['serverless'],
  limits: { contextWindowTokens: 32_000, maxOutputTokens: 4_000 },
  capabilities: ['streaming'],
};

const pricingByModelId = new Map([
  ['claude-haiku-5-5', {
    modes: {
      performance: {
        prices: { input: 0.05, output: 0.25, cacheRead: 0.005 },
        tiers: [{ minTokens: 100_001, input: 0.28, output: 1.4, cacheRead: 0.028 }],
      },
      priority: null,
      serverless: null,
    },
  }],
  ['deepseek-v4-1-flash-hyper-fast', {
    official: { input: 0.42, output: 1.65, cacheRead: 0.0083 },
    modes: {
      performance: null,
      priority: {
        prices: { input: 0.21, output: 0.83, cacheRead: 0.0042 },
        tiers: [],
      },
      serverless: null,
    },
  }],
  ['serverless-example', {
    modes: {
      performance: null,
      priority: null,
      serverless: {
        prices: { input: 0.1, output: 0.2, cacheRead: 0.01 },
        tiers: [],
      },
    },
  }],
]);
const models = [performanceModel, priorityModel, serverlessModel];

test('preserves Performance rows, filters, and optional tiers', () => {
  const options = {
    name: 'ANTHROPIC',
    capability: ['tool-calling', 'VISION'],
    tiers: true,
  };
  const rows = catalogRows(models, pricingByModelId, options);

  assert.deepEqual(rows, [
    {
      id: 'claude-haiku-5-5',
      displayName: 'Claude Haiku 5.5',
      vendor: 'Anthropic',
      mode: 'performance',
      minInputTokens: null,
      contextTokens: 1_000_000,
      maxOutputTokens: 128_000,
      capabilities: ['vision', 'function_calling'],
      input: 0.05,
      output: 0.25,
      cacheRead: 0.005,
    },
    {
      id: 'claude-haiku-5-5',
      displayName: 'Claude Haiku 5.5',
      vendor: 'Anthropic',
      mode: 'performance',
      minInputTokens: 100_001,
      contextTokens: 1_000_000,
      maxOutputTokens: 128_000,
      capabilities: ['vision', 'function_calling'],
      input: 0.28,
      output: 1.4,
      cacheRead: 0.028,
    },
  ]);
  assert.equal(catalogRows(models, pricingByModelId, { ...options, tiers: false }).length, 1);
  assert.equal(catalogRows(models, pricingByModelId, { name: 'not-a-model' }).length, 0);
  assert.equal(
    catalogRows(models, pricingByModelId, { name: 'claude', capability: ['reasoning'] }).length,
    0,
  );
});

test('preserves discounted Priority sell prices for the non-tiered base row', () => {
  const rows = catalogRows(models, pricingByModelId, { mode: 'priority' });

  assert.equal(rows.length, 1);
  assert.equal(rows[0].minInputTokens, null);
  assert.deepEqual(
    {
      input: rows[0].input,
      output: rows[0].output,
      cacheRead: rows[0].cacheRead,
    },
    { input: 0.21, output: 0.83, cacheRead: 0.0042 },
  );
});

test('supports Performance, Priority, and Serverless rows and mode filters', () => {
  const rows = catalogRows(models, pricingByModelId, {});
  assert.deepEqual(rows.map((row) => row.mode), ['performance', 'priority', 'serverless']);

  for (const [mode, id] of [
    ['performance', 'claude-haiku-5-5'],
    ['priority', 'deepseek-v4-1-flash-hyper-fast'],
    ['serverless', 'serverless-example'],
  ]) {
    const filtered = catalogRows(models, pricingByModelId, { mode });
    assert.deepEqual(filtered.map((row) => row.id), [id]);
    assert.ok(filtered.every((row) => row.mode === mode));
  }
});

test('maps the backward-compatible dedicated alias to Priority', () => {
  assert.equal(typeof catalog.normalizeMode, 'function');
  assert.equal(catalog.normalizeMode('dedicated'), 'priority');
  assert.deepEqual(
    catalogRows(models, pricingByModelId, { mode: catalog.normalizeMode('dedicated') }),
    catalogRows(models, pricingByModelId, { mode: 'priority' }),
  );
});

test('accepts canonical modes and rejects unknown modes', () => {
  assert.equal(typeof catalog.normalizeMode, 'function');
  assert.equal(catalog.normalizeMode(undefined), undefined);
  for (const mode of ['performance', 'priority', 'serverless']) {
    assert.equal(catalog.normalizeMode(mode), mode);
  }
  assert.throws(
    () => catalog.normalizeMode('economy'),
    /--mode must be one of: performance, priority, serverless, dedicated/,
  );
});
