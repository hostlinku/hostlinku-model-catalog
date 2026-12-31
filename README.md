# Hostlinku Model Catalog CLI

Compare live Hostlinku USD pricing, context limits, and capabilities across **Performance**, **Priority**, and **Serverless** routes from your terminal. This CLI reads the live [public model](https://api.hostlinku.com/api/public/models) and [public pricing](https://api.hostlinku.com/api/public/pricing) endpoints, so it requires no account, API key, package install, or billable request.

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

List all **Priority** models, or use the backward-compatible **Dedicated** alias:

```sh
node catalog.mjs --mode priority
node catalog.mjs --mode dedicated
```

List all **Serverless** models:

```sh
node catalog.mjs --mode serverless
```

Compare models matching `claude-haiku`, including input-token pricing tiers:

```sh
node catalog.mjs --name claude-haiku --tiers
```

Find models that support both image input (`vision`) and tool calling (`function_calling`):

```sh
node catalog.mjs --capability vision --capability function_calling
```

Export all Priority models and USD prices as JSON:

```sh
node catalog.mjs --mode priority --json
```

## Read the results

Each row shows a model ID, route (`performance`, `priority`, or `serverless`), pricing tier (`base` or `>=minTokens`), and live sell rates in **USD per 1M tokens** (`Input`, `Output`, `Cache read`), alongside the context window size. The `dedicated` filter is an alias for `priority`. Prices retain any published mode discount; `base` labels the non-tiered rate and is not a separate Base Prices dataset. A dash (`-`) means that rate is not published for that row.

## Bahasa Indonesia

Alat CLI tanpa dependensi dan tanpa API key untuk mengecek katalog model serta harga jual USD per 1 juta token Hostlinku secara live pada jalur **Performance**, **Priority**, dan **Serverless**. Diskon per mode tetap ditampilkan; `base` adalah label tarif non-tier, bukan dataset Base Prices. Filter `dedicated` tetap tersedia sebagai alias `priority`. Jalankan `node catalog.mjs --name deepseek`, `node catalog.mjs --mode priority`, atau `node catalog.mjs --mode serverless`.

[Models & Pricing](https://hostlinku.com/pricing) · [Models Guide](https://docs.hostlinku.com/models) · [Service Modes](https://docs.hostlinku.com/service-modes) · [Hostlinku](https://hostlinku.com/)