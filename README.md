# Hostlinku Model Catalog CLI

Compare live Hostlinku USD pricing, context limits, and capabilities across **Dedicated** (direct GPU inference) and **Performance** routes from your terminal. This CLI reads the live [public model](https://api.hostlinku.com/api/public/models) and [public pricing](https://api.hostlinku.com/api/public/pricing) endpoints, so it requires no account, API key, package install, or billable request.

## Run the catalog

Requires [Node.js](https://nodejs.org/) 22 or later. Clone this repository and run `catalog.mjs` from its root:

```sh
git clone https://github.com/hostlinku/hostlinku-model-catalog.git
cd hostlinku-model-catalog
node catalog.mjs --help
```

Inspect live **DeepSeek** models (including `DeepSeek-V4.1-Flash (1214)`) or **GLM-5.3**:

```sh
node catalog.mjs --name deepseek
node catalog.mjs --name glm
```

List all **Dedicated** direct GPU inference models:

```sh
node catalog.mjs --mode dedicated
```

Compare models matching `claude-haiku`, including input-token pricing tiers:

```sh
node catalog.mjs --name claude-haiku --tiers
```

Find models that support both image input (`vision`) and tool calling (`function_calling`):

```sh
node catalog.mjs --capability vision --capability function_calling
```

Export all Dedicated models and USD prices as JSON:

```sh
node catalog.mjs --mode dedicated --json
```

## Read the results

Each row shows a model ID, route (`dedicated` or `performance`), pricing tier (`base` or `>=minTokens`), and live rates in **USD per 1M tokens** (`Input`, `Output`, `Cache read`), alongside the context window size. A dash (`-`) means that rate is not published for that row.

## Bahasa Indonesia

Alat CLI tanpa dependensi dan tanpa API key untuk mengecek katalog model serta harga USD per 1 juta token Hostlinku secara live (jalur **Dedicated** direct GPU dan **Performance**). Jalankan `node catalog.mjs --name deepseek` atau `node catalog.mjs --mode dedicated`.

[Models & Pricing](https://hostlinku.com/pricing) · [Models Guide](https://docs.hostlinku.com/models) · [Service Modes](https://docs.hostlinku.com/service-modes) · [Hostlinku](https://hostlinku.com/)