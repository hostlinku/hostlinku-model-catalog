import { parseArgs } from 'node:util';

const catalogUrl = 'https://api.hostlinku.com/api/public/models';
const modes = ['economy', 'performance', 'dedicated'];
const help = `Hostlinku Model Catalog

Usage: node catalog.mjs [options]

  --name TEXT              Match a model name or slug (case-insensitive)
  --mode MODE              economy, performance, or dedicated (default: all)
  --capability CAPABILITY  Match an exact capability such as vision or tool-calling
                            Repeat to require multiple capabilities
  --tiers                  Include the catalog's input-token pricing tiers
  --json                   Export the matching rows as JSON
  -h, --help               Show this help
`;

function priceRow(model, mode, rates, minInputTokens = null) {
  return {
    slug: model.slug,
    displayName: model.displayName ?? model.slug,
    vendor: model.vendor ?? null,
    mode,
    minInputTokens,
    contextTokens: model.contextTokens ?? null,
    maxOutputTokens: model.maxOutputTokens ?? null,
    capabilities: model.capabilities ?? [],
    input: rates?.inputCredits ?? null,
    output: rates?.outputCredits ?? null,
    cacheRead: rates?.cacheReadCredits ?? null,
  };
}

function catalogRows(models, options) {
  const name = options.name?.trim().toLowerCase() ?? '';
  const capabilities = (options.capability ?? []).map((cap) => cap.trim().toLowerCase());

  return models.flatMap((model) => {
    if (typeof model.slug !== 'string') return [];
    if (![model.slug, model.displayName ?? ''].some((value) => value.toLowerCase().includes(name))) return [];
    if (!capabilities.every((cap) => model.capabilities?.includes(cap))) return [];

    return modes.flatMap((mode) => {
      if (options.mode && options.mode !== mode) return [];
      const entry = model.modes?.[mode];
      if (!entry) return [];

      const rows = [priceRow(model, mode, entry.prices)];
      if (options.tiers) {
        for (const tier of entry.tiers ?? []) {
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
  const headers = ['Model slug', 'Mode', 'Tier', 'Input', 'Output', 'Cache read', 'Context'];
  const values = rows.map((row) => [
    row.slug,
    row.mode,
    row.minInputTokens == null ? 'base' : `>=${row.minInputTokens}`,
    row.input ?? '-',
    row.output ?? '-',
    row.cacheRead ?? '-',
    row.contextTokens ?? '-',
  ].map(String));
  const widths = headers.map((header, index) => Math.max(header.length, ...values.map((value) => value[index].length)));
  const printRow = (row) => console.log(row.map((value, index) => value.padEnd(widths[index])).join('  ').trimEnd());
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
  if (options.mode !== undefined && !modes.includes(options.mode)) {
    throw new Error(`--mode must be one of: ${modes.join(', ')}`);
  }
  if (options.capability?.some((cap) => !cap.trim())) {
    throw new Error('--capability cannot be empty');
  }

  const response = await fetch(catalogUrl, {
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`Catalog request failed (HTTP ${response.status})`);
  const catalog = await response.json();
  if (catalog?.status !== 'success' || !Array.isArray(catalog.models) || typeof catalog.currency !== 'string') {
    throw new Error('Unexpected catalog response');
  }

  const rows = catalogRows(catalog.models, options);
  if (options.json) {
    console.log(JSON.stringify({ currency: catalog.currency, unit: '1M_tokens', rows }, null, 2));
  } else {
    printTable(rows, catalog.currency);
  }
}

main().catch((error) => {
  console.error(`Hostlinku Model Catalog: ${error.message}`);
  process.exitCode = 1;
});
