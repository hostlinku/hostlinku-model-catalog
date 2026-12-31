import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const apiBase = 'https://api.hostlinku.com/api/public';
const modes = ['performance', 'priority', 'serverless'];
const modeAliases = new Map([['dedicated', 'priority']]);
const capabilityAliases = new Map([
  ['tool-calling', 'function_calling'],
  ['function-calling', 'function_calling'],
  ['tool_calling', 'function_calling'],
]);

const help = `Hostlinku Model Catalog

Compare live Hostlinku model pricing and capabilities across Performance, Priority,
and Serverless routes without an API key.

Usage: node catalog.mjs [options]

  --name TEXT              Match a model ID or display name (case-insensitive)
  --mode MODE              performance, priority, or serverless (default: all)
                           dedicated is accepted as an alias for priority
  --capability CAPABILITY  Match a capability such as vision, reasoning, function_calling
                           Repeat to require multiple capabilities
  --tiers                  Include input-token pricing tiers
  --json                   Export the matching rows as JSON
  -h, --help               Show this help
`;

function normalizeCapability(cap) {
  const normalized = cap.trim().toLowerCase();
  return capabilityAliases.get(normalized) ?? normalized;
}

function normalizeMode(mode) {
  if (mode === undefined) return undefined;
  const normalized = modeAliases.get(mode) ?? mode;
  if (!modes.includes(normalized)) {
    const supportedModes = [...modes, ...modeAliases.keys()];
    throw new Error(`--mode must be one of: ${supportedModes.join(', ')}`);
  }
  return normalized;
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    throw new Error(`Catalog request failed (HTTP ${response.status}) for ${url}`);
  }
  return response.json();
}

async function fetchAllModels() {
  const items = [];
  let page = 1;
  let totalPages = 1;

  do {
    const payload = await fetchJson(`${apiBase}/models?page=${page}&pageSize=100`);
    const pageItems = payload?.data?.items;
    if (payload?.status !== 'success' || !Array.isArray(pageItems)) {
      throw new Error('Unexpected /api/public/models response');
    }
    items.push(...pageItems);
    totalPages = Number.isInteger(payload.data.totalPages) && payload.data.totalPages > 0
      ? payload.data.totalPages
      : 1;
    page += 1;
  } while (page <= totalPages);

  return items;
}

async function fetchPricing() {
  const payload = await fetchJson(`${apiBase}/pricing`);
  const items = payload?.data?.items;
  if (payload?.status !== 'success' || !Array.isArray(items) || typeof payload?.data?.currency !== 'string') {
    throw new Error('Unexpected /api/public/pricing response');
  }
  return {
    currency: payload.data.currency,
    unit: payload.data.unit ?? 'per_1m_tokens',
    byModelId: new Map(items.map((item) => [item.modelId, item])),
  };
}

function priceRow(model, mode, rates, minInputTokens = null) {
  return {
    id: model.id,
    displayName: model.displayName ?? model.id,
    vendor: model.vendor ?? null,
    mode,
    minInputTokens,
    contextTokens: model.limits?.contextWindowTokens ?? null,
    maxOutputTokens: model.limits?.maxOutputTokens ?? null,
    capabilities: Array.isArray(model.capabilities) ? model.capabilities : [],
    input: rates?.input ?? null,
    output: rates?.output ?? null,
    cacheRead: rates?.cacheRead ?? null,
  };
}

function catalogRows(models, pricingByModelId, options) {
  const name = options.name?.trim().toLowerCase() ?? '';
  const capabilities = (options.capability ?? []).map(normalizeCapability);

  return models.flatMap((model) => {
    if (typeof model?.id !== 'string' || !model.id) return [];
    const searchable = [model.id, model.displayName ?? '', model.vendor ?? ''];
    if (name && !searchable.some((value) => value.toLowerCase().includes(name))) return [];

    const modelCaps = Array.isArray(model.capabilities)
      ? model.capabilities.map((cap) => String(cap).toLowerCase())
      : [];
    if (!capabilities.every((cap) => modelCaps.includes(cap))) return [];

    const pricingEntry = pricingByModelId.get(model.id);
    const availableModes = Array.isArray(model.serviceModes) && model.serviceModes.length
      ? model.serviceModes.map((m) => String(m).toLowerCase())
      : modes;

    return modes.flatMap((mode) => {
      if (options.mode && options.mode !== mode) return [];
      const modePricing = pricingEntry?.modes?.[mode];
      if (!modePricing && !availableModes.includes(mode)) return [];
      if (!modePricing) return [];

      const rows = [priceRow(model, mode, modePricing.prices)];
      if (options.tiers) {
        for (const tier of modePricing.tiers ?? []) {
          rows.push(priceRow(model, mode, tier, tier.minTokens));
        }
      }
      return rows;
    });
  });
}

function printTable(rows, currency) {
  if (!rows.length) {
    console.log('No models match the selected filters.');
    return;
  }
  const headers = ['Model ID', 'Mode', 'Tier', 'Input', 'Output', 'Cache read', 'Context'];
  const values = rows.map((row) => [
    row.id,
    row.mode,
    row.minInputTokens == null ? 'base' : `>=${row.minInputTokens}`,
    row.input ?? '-',
    row.output ?? '-',
    row.cacheRead ?? '-',
    row.contextTokens ?? '-',
  ].map(String));
  const widths = headers.map((header, index) =>
    Math.max(header.length, ...values.map((value) => value[index].length)),
  );
  const printRow = (row) =>
    console.log(row.map((value, index) => value.padEnd(widths[index])).join('  ').trimEnd());

  console.log(`${currency} per 1M tokens. '-' = rate not listed. Tier thresholds are input tokens.\n`);
  printRow(headers);
  values.forEach(printRow);
}

async function main() {
  const { values: options } = parseArgs({
    options: {
      name: { type: 'string' },
      mode: { type: 'string' },
      capability: { type: 'string', multiple: true },
      tiers: { type: 'boolean' },
      json: { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });

  if (options.help) {
    console.log(help);
    return;
  }
  const mode = normalizeMode(options.mode);
  if (options.capability?.some((cap) => !cap.trim())) {
    throw new Error('--capability cannot be empty');
  }

  const [models, pricing] = await Promise.all([fetchAllModels(), fetchPricing()]);
  const rows = catalogRows(models, pricing.byModelId, { ...options, mode });

  if (options.json) {
    console.log(JSON.stringify({ currency: pricing.currency, unit: pricing.unit, rows }, null, 2));
  } else {
    printTable(rows, pricing.currency);
  }
}

export { catalogRows, normalizeMode };

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(`Hostlinku Model Catalog: ${error.message}`);
    process.exitCode = 1;
  });
}
