# Stormwater Manager

City of Raleigh web app for managing stormwater utility accounts. Staff find a
property on the map or by search, then review and edit its stormwater account:
impervious area, apportionments, credits, billing, journals and change logs.
Account changes can be flagged for transfer to the CCB billing system.

## Features

- **Map** of parcels and impervious surfaces from the City's web map, with a
  search for site address, address point, street name, account ID, premise ID,
  CSA ID, REID and PIN. Pressing and holding on the map looks up the parcel
  at that point.
- **Results tab** listing every account a search matched (for example, all
  parcels on a street), sortable and paged. Selecting a row opens the account.
- **Info tab** with one expandable block per part of the account:

  | Block          | What it shows / does                                                        |
  |----------------|-----------------------------------------------------------------------------|
  | Accounts       | Account, premise, status, SFEU, tier, owner and parcel details; update the account, send it to CCB, open the parcel in iMAPS |
  | Impervious     | Billable, credited and total impervious area with its history, and the GIS Scan breakdown by category; add or update impervious area; show the accounts it is apportioned to |
  | Apportionments | How a parcel's impervious area is split across accounts; the Apportion wizard finds accounts and adds, updates or deletes apportionments |
  | Credits        | Stormwater credits applied to the account; update (or add) and delete the credit |
  | Billing        | Billing services and the latest bill, read from the CCB API              |
  | Journals       | Notes recorded against the account; add journal entries                  |
  | Logs           | History of changes made to the account                                  |

- **Basemap gallery** with the web map's street basemap and every year of City
  ortho imagery (1981 to present), newest first.
- **Deep links**: `/account/<id>` opens the app with that account selected.

## Technology

- [Angular](https://angular.dev) 22 (NgModule app, `standalone: false`)
- [ArcGIS Maps SDK for JavaScript](https://developers.arcgis.com/javascript/) 5.2,
  using map components (`arcgis-map`, `arcgis-search`, `arcgis-basemap-gallery`, …)
- [Calcite Design System](https://developers.arcgis.com/calcite-design-system/) 5.2
  for all UI (shell, blocks, tabs, tables, dialogs and forms), dark mode with
  City of Raleigh green as the brand color
- ArcGIS Enterprise OAuth sign-in (IdentityManager)

## Getting started

Prerequisites: Node.js and npm (developed with Node 22). The Angular CLI is
installed with the project, so use `npx ng` or the npm scripts.

```bash
npm install
npm start          # same as: ng serve  (test environment)
```

Open http://localhost:4200. The app redirects to the portal to sign in.

## Environments

The app reads its settings from `assets/config.json` at startup, so the same
code runs against test or production. The build copies the right file into
place:

| Environment | Settings file                                      | Serve locally      | Build                         |
|-------------|----------------------------------------------------|--------------------|-------------------------------|
| Test        | [deploy/test/config.json](deploy/test/config.json) | `ng serve`         | `ng build -c production`      |
| Production  | [deploy/prod/config.json](deploy/prod/config.json) | `ng serve -c prod` | `ng build -c production,prod` |

Each file sets:

| Setting                | Purpose                                                   |
|------------------------|-----------------------------------------------------------|
| `environment`          | Label logged to the browser console at startup            |
| `portalUrl`            | ArcGIS Enterprise portal for sign-in and the web map      |
| `webMapId`             | The app's web map on that portal                          |
| `oauthAppId`           | OAuth app registered on that portal                       |
| `stormwaterServiceUrl` | Stormwater Management feature service (accounts and related tables) |
| `ccbApiUrl`            | CCB billing API                                           |
| `imageBasemaps`        | Public portal group whose imagery basemaps the gallery lists |

To see which environment a running app is using, check the browser console for
`Stormwater Manager environment: <name> (<portal URL>)`.

The `prod` configuration signs in to the production portal and edits live
data. Signing in from `ng serve` also requires `http://localhost:4200` to be a
redirect URI on that portal's OAuth app.

See [deploy/README.md](deploy/README.md) for more detail.

## Building and deploying

```bash
npx ng build -c production          # test settings
npx ng build -c production,prod     # production settings
```

The output is in `dist/stormwater-manager/browser/`. Copy the contents of that
folder to the `stormwater-manager` folder on the web server.

- **Switching environments after deployment**: replace `assets/config.json` on
  the server with the other environment's file. No rebuild is needed.
- **Base path**: production builds are served from `/stormwater-manager/`
  (`baseHref` in the `production` configuration in `angular.json`, written to
  `<base href>` in `index.html`). To serve from another path, change it there,
  edit the deployed `index.html`, or build with `--base-href /other-path/`.
  `ng serve` still runs at the root, http://localhost:4200.
- **Deep links**: the web server must return `index.html` for unknown paths
  so that links like `/account/123` load the app (on IIS, a URL Rewrite rule).
- **Sign-in**: the server's app URL must be a redirect URI on the OAuth app.
- `ng build` without `-c production` makes an unoptimized development build.

## Project structure

```
src/
  main.ts                    Loads assets/config.json, configures ArcGIS, starts Angular
  styles.css                 Global styles: City colors, Calcite theme tokens, header
  app/
    arcgis-config.ts         Environment settings type and loader
    app.module.ts            Root module; declares all components
    calcite-components.ts    Registers the Calcite components the app uses
    calcite-value-accessor.directive.ts
                             Lets Angular forms bind to Calcite inputs
    table-sort.ts            Sorting and paging helper for the Calcite tables
    stormwater.service.ts    Feature service queries and edits; shared app state
    billing-service.ts       CCB billing API client
    lods.service.ts          Map zoom levels (Web Mercator)
    navigation/              App shell: header, user menu, side panel, map
    tabs/                    Info and Results tabs in the side panel
    map/                     Map, search, popups, basemap gallery
    infotab/, searchtab/     Contents of the two tabs
    accounts/, impervious/, apportionments/, credits/, billing/, journals/, logs/
                             One component per Info tab block
    *-table/                 Tables shown inside those blocks
    *-form/, apportionment-*/
                             Edit forms and the apportionment wizard
    dialog/, confirm-dialog/ Dialog service and host (calcite-dialog)
deploy/
  test/config.json           Test environment settings
  prod/config.json           Production environment settings
```

## Development notes

- **Change detection**: Angular 22 defaults components to OnPush. Every
  component here sets `changeDetection: ChangeDetectionStrategy.Eager`, because
  much of the app updates through shared services. A new component without it
  may not refresh when data changes.
- **Calcite components** must be imported once before use; add new ones to
  `src/app/calcite-components.ts` (or import them in the component that uses
  them). Without the import the element renders empty.
- **Forms**: Calcite inputs bind to Angular reactive forms through
  `CalciteValueAccessorDirective`. It supports `calcite-select`,
  `calcite-input`, `calcite-input-text`, `calcite-input-number`,
  `calcite-text-area` and `calcite-input-date-picker`.
- **Theme**: brand and focus colors are set on `:root` in `src/styles.css` with
  `light-dark()`, following the Calcite theming docs. Block headers use the
  City green; the header uses City navy.
- **Basemaps and projections**: the web map is in Web Mercator and the City
  imagery basemaps are in NC State Plane. Choosing one switches the map's
  projection; `map.component.ts` applies the Web Mercator zoom levels only
  while the map is in Web Mercator.
- **Bundle size**: the production budget warns at 7 MB and fails at 10 MB for
  the initial bundle (`angular.json`).
