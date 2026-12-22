import esriConfig from "@arcgis/core/config.js";

/** Portal, server and web map settings for the ArcGIS Maps SDK. */
export const arcgisSettings = {
  portalUrl: "https://mapstest.raleighnc.gov/portal", // production: "https://maps.raleighnc.gov/portal"
  serverUrl: "https://mapstest.raleighnc.gov",
  webMapId: "d8309610f598424b9889d62775b6330c", // other: "7be33c08a6704e6fb7f8367b24f4cee6"
  oauthAppId: "u8kxa1iiA6kg2Nhc", // other: "xWoMZTo6ZiZVTwcT"
  /**
   * Public "Image Basemaps" group on the production portal. The
   * basemap gallery lists its basemaps (one per imagery year) in every
   * environment, because the group exists only on production.
   */
  imageBasemaps: {
    portalUrl: "https://maps.raleighnc.gov/portal",
    groupId: "5524c622af0947ee961814e49b8813fa",
  },
};

/**
 * Must run before Angular bootstraps. Map components such as arcgis-search and
 * arcgis-basemap-gallery call Portal.getDefault() as soon as they are created,
 * and the SDK caches that default portal. If portalUrl is not set by then, the
 * default stays ArcGIS Online and the web map item fails to load.
 */
export function configureArcGIS(): void {
  esriConfig.portalUrl = arcgisSettings.portalUrl;
}
