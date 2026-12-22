# Deployment configuration

The app reads its environment settings from `assets/config.json` at startup,
so one build works on every server. After copying the build to a server,
put that server's settings in place:

| Server     | Copy this file              | to                    |
|------------|-----------------------------|-----------------------|
| Test       | `deploy/config.test.json`   | `assets/config.json`  |
| Production | `deploy/config.prod.json`   | `assets/config.json`  |

The build ships with the test settings in `assets/config.json`, so a
production server must have the file replaced.

To check which environment a server is using, open the browser console:
the app logs `Stormwater Manager environment: <name> (<portal URL>)` at
startup.

`ccbApiUrl` and `imageBasemaps` are the same in both files.

The OAuth app ID in each file must be registered on that file's portal, with
the server's app URL as a redirect URI.
