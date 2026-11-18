# Hostlinku Model Catalog CLI

Search Hostlinku models and compare token prices across **Economy**, **Performance**, and **Dedicated** in your terminal. This sample uses the live [public model catalog](https://hostlinku.com/models), so it needs no account, API key, package install, or billable generation request.

## Run the catalog

Requires [Node.js](https://nodejs.org/) 22 or later. Clone this repository and run `catalog.mjs` from its root.

```sh
git clone https://github.com/hostlinku/hostlinku-model-catalog.git
cd hostlinku-model-catalog
node catalog.mjs --help
```

Compare all available modes for model names containing `claude-haiku`, including any pricing tiers:

```sh
node catalog.mjs --name claude-haiku --tiers
```

Find Economy models that support both image input (`vision`) and tool calling:

```sh
node catalog.mjs --mode economy --capability vision --capability tool-calling
```

Export the available Dedicated models and prices as JSON:

```sh
node catalog.mjs --mode dedicated --json
```

## Read the results

Each base row represents one model and one mode. Input, output, and cache-read prices are in USD per million tokens. `--tiers` also shows the reported tier thresholds and rates. A dash (`null` in JSON) means a rate was not listed. The public catalog shows advertised prices and availability, which may change. Call the authenticated `GET /v1/models` endpoint to see which models and prices apply to a particular API key.

The CLI sends one `GET` request to `https://api.hostlinku.com/api/public/models` and applies the filters locally.

## Bahasa Indonesia

Cari model berdasarkan nama, fitur, dan Service Mode. Harga diambil langsung dari katalog publik Hostlinku. Tidak perlu API key. Jalankan `node catalog.mjs --help` untuk melihat pilihan filter.

[Models API](https://docs.hostlinku.com/en/models) · [Service Modes](https://docs.hostlinku.com/en/service-modes) · [Hostlinku](https://hostlinku.com/)
