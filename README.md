# Universal Report Console

An Angular 21 front end for [universal-report-engine](https://github.com/MohamedAbdulnabi/universal-report-engine). It has **no per-report code**: the report list, the filter form and the column picker are all built from what the API describes.

Add a report on the server, and it appears here with its filters and columns, with no change to this app.

## What it shows

- **Dynamic filter form** built from `GET /api/reports/{key}/filters`: text, number, date, yes/no and choice filters, and a choice filter lists its options from the server's enum.
- **Column picker** from `GET /api/reports/{key}/columns`, sent back as `columns=` so the table and the exports follow the same order.
- **Trusted context** toggle: an "administrator" switch that sends `X-Role`. The server decides what it unlocks (cancelled trips), the filter form cannot.
- **CSV export and a printable page**, fetched as blobs so the custom header travels with the download.
- **Arabic and English** with automatic right-to-left layout, and a **dark mode**.
- Built with standalone components, signals, the new `@if` / `@for` control flow and the `@angular/build` toolchain. No UI library.

## Run it

You need the .NET 10 SDK and Node 20 or later.

```powershell
# 1. the API (from the universal-report-engine repo)
dotnet run --project samples/UniversalReports.Demo --urls http://localhost:5080

# 2. this app (the dev server proxies /api to port 5080)
npm install
npm start
```

Open `http://localhost:4200`.

## Tests and build

```powershell
npm test -- --watch=false
npm run build
```

The five unit tests use Vitest and `HttpTestingController`. They cover the dynamic filter form, sending only the filters the user filled in, column order and the admin header, the Arabic right-to-left switch, and showing the API's error message.

## Structure

```text
src/app/report-api.ts   typed HTTP client for the report API
src/app/i18n.ts         English and Arabic messages
src/app/app.ts          one signal-based component: state, queries, exports
src/app/app.html        the page
proxy.conf.json         dev proxy to the API on port 5080
```

## License

MIT
