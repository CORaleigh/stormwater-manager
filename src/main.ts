import { enableProdMode, provideZoneChangeDetection } from '@angular/core';
import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';

import { AppModule } from './app/app.module';
import { environment } from './environments/environment';
import { configureArcGIS, loadSettings } from './app/arcgis-config';

if (environment.production) {
  enableProdMode();
}

// Read the environment settings (assets/config.json), then set the ArcGIS
// portal before any map component is created, then start the app.
loadSettings()
  .then(() => {
    configureArcGIS();
    return platformBrowserDynamic().bootstrapModule(AppModule, {
      applicationProviders: [provideZoneChangeDetection()],
    });
  })
  .catch((err) => {
    console.error(err);
    const message = document.createElement('p');
    message.style.cssText = 'margin:2rem;font-family:sans-serif;';
    message.textContent =
      'Stormwater Manager could not start: ' + (err instanceof Error ? err.message : String(err));
    document.body.prepend(message);
  });
