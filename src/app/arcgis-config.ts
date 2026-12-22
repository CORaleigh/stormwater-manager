import esriConfig from "@arcgis/core/config.js";

/**
 * Environment settings (test or production), read at startup from
 * assets/config.json. The build copies deploy/test/config.json there, or
 * deploy/prod/config.json with the "prod" configuration (ng serve -c prod,
 * ng build -c production,prod). See deploy/README.md.
 */
export interface AppSettings {
  /** Short label logged at startup, e.g. "test" or "production". */
  environment: string;
  /** ArcGIS Enterprise portal the user signs in to and the web map lives in. */
  portalUrl: string;
  /** Stormwater Management feature service, with a trailing slash. */
  stormwaterServiceUrl: string;
  /** CCB billing API, with a trailing slash. */
  ccbApiUrl: string;
  /** The app's web map item on portalUrl. */
  webMapId: string;
  /** OAuth app (client) ID registered on portalUrl. */
  oauthAppId: string;
  /** Public portal group whose basemaps the basemap gallery lists. */
  imageBasemaps: {
    portalUrl: string;
    groupId: string;
  };
}

/**
 * The loaded settings. Filled in by loadSettings() before Angular bootstraps,
 * so components and services can read it directly.
 */
export const arcgisSettings = {} as AppSettings;

const REQUIRED: (keyof AppSettings)[] = [
  "environment",
  "portalUrl",
  "stormwaterServiceUrl",
  "ccbApiUrl",
  "webMapId",
  "oauthAppId",
  "imageBasemaps",
];

/**
 * Loads assets/config.json (resolved against the page's base href) into
 * arcgisSettings. Rejects if the file is missing or a setting is absent, so
 * the app never starts against a half-configured environment.
 */
export async function loadSettings(): Promise<void> {
  const url = new URL("assets/config.json", document.baseURI);
  // no-cache: revalidate, so an edited config.json takes effect on reload.
  const response = await fetch(url, { cache: "no-cache" });
  if (!response.ok) {
    throw new Error(`Could not load ${url} (HTTP ${response.status})`);
  }
  const settings = (await response.json()) as Partial<AppSettings>;
  const missing = REQUIRED.filter((key) => !settings[key]);
  if (!settings.imageBasemaps?.portalUrl || !settings.imageBasemaps?.groupId) {
    missing.push("imageBasemaps.portalUrl/groupId" as keyof AppSettings);
  }
  if (missing.length) {
    throw new Error(`${url} is missing: ${missing.join(", ")}`);
  }
  Object.assign(arcgisSettings, settings);
  console.info(
    `Stormwater Manager environment: ${arcgisSettings.environment} (${arcgisSettings.portalUrl})`,
  );
}

/**
 * Must run after loadSettings() and before Angular bootstraps. Map components
 * such as arcgis-search and arcgis-basemap-gallery call Portal.getDefault() as
 * soon as they are created, and the SDK caches that default portal. If
 * portalUrl is not set by then, the default stays ArcGIS Online and the web
 * map item fails to load.
 */
export function configureArcGIS(): void {
  esriConfig.portalUrl = arcgisSettings.portalUrl;

  // SDK 5.2.13 logs this warning on every frame while drawing the labels
  // vector tile layer in the City imagery basemaps, flooding the console. It
  // comes from inside the SDK's WebGL label rendering; drop only this message
  // and let every other SDK log through. Remove when a release fixes it.
  esriConfig.log.interceptors.push((level, module, ...args) =>
    level === "warn" &&
    module.includes("UniformBufferLayout") &&
    String(args[0] ?? "").includes("wrong length"),
  );
}
