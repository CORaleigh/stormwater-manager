# Environment configuration

The app reads its environment settings from `assets/config.json` at startup.
The build copies one of these files there:

| Environment | Settings file             | Serve locally      | Build                          |
|-------------|---------------------------|--------------------|--------------------------------|
| Test        | `deploy/test/config.json` | `ng serve`         | `ng build -c production`       |
| Production  | `deploy/prod/config.json` | `ng serve -c prod` | `ng build -c production,prod`  |

`-c production` optimizes the build; adding `prod` swaps in the production
settings. Either build can also be switched after deployment by replacing
`assets/config.json` on the server with the other environment's file.

To check which environment a running app uses, open the browser console:
it logs `Stormwater Manager environment: <name> (<portal URL>)` at startup.

`ccbApiUrl` and `imageBasemaps` are the same in both files.

The OAuth app ID in each file must be registered on that file's portal, with
the app's URL (including `http://localhost:4200` for `ng serve`) as a
redirect URI.
