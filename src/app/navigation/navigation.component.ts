import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import '@esri/calcite-components/components/calcite-shell';
import '@esri/calcite-components/components/calcite-shell-panel';
import '@esri/calcite-components/components/calcite-navigation';
import '@esri/calcite-components/components/calcite-navigation-logo';
import '@esri/calcite-components/components/calcite-navigation-user';
import '@esri/calcite-components/components/calcite-dropdown';
import '@esri/calcite-components/components/calcite-dropdown-group';
import '@esri/calcite-components/components/calcite-dropdown-item';
import Portal from '@arcgis/core/portal/Portal.js';
import { arcgisSettings } from '../arcgis-config';
import '@esri/calcite-components/components/calcite-action';
import { StormwaterService } from '../stormwater.service';

@Component({
    selector: 'app-navigation',
    templateUrl: './navigation.component.html',
    styleUrls: ['./navigation.component.css'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class NavigationComponent implements OnInit {
  loggedIn:boolean = false;
  /** Signed-in portal user shown in the header, or null when signed out. */
  user: { fullName?: string; username?: string; thumbnail?: string } | null = null;
  /**
   * Label for the environment badge in the header ("Test"), or null in
   * production, from the "environment" setting in assets/config.json.
   */
  readonly environmentBadge: string | null =
    arcgisSettings.environment && arcgisSettings.environment.toLowerCase() !== 'production'
      ? arcgisSettings.environment.charAt(0).toUpperCase() + arcgisSettings.environment.slice(1)
      : null;
  panelCollapsed = false;
  isHandset$: Observable<boolean> = this.breakpointObserver.observe(Breakpoints.Handset)
    .pipe(
      map(result => result.matches)
    );
  constructor(private breakpointObserver: BreakpointObserver, private stormwater:StormwaterService) {}
  togglePanel() {
    this.panelCollapsed = !this.panelCollapsed;
  }
  /** Loads the signed-in user's full name and thumbnail from the portal. */
  private async loadPortalUser() {
    try {
      const portal = new Portal({ url: arcgisSettings.portalUrl, authMode: 'immediate' });
      await portal.load();
      const portalUser = portal.user;
      if (portalUser && this.loggedIn) {
        this.user = {
          fullName: portalUser.fullName ?? undefined,
          username: portalUser.username ?? undefined,
          thumbnail: portalUser.thumbnailUrl ?? undefined,
        };
      }
    } catch (error) {
      console.log('Could not load portal user: ' + error);
    }
  }
  logInClicked() {
    this.stormwater.logInClicked.next(true)
  }
  logOutClicked() {
    this.stormwater.logOutClicked.next(true)
  }
  ngOnInit() {
    // Start with the panel closed on small screens, open otherwise.
    this.isHandset$.subscribe(isHandset => this.panelCollapsed = isHandset);
    this.stormwater.credentials.subscribe(credentials => {
      if (credentials) {
        this.loggedIn = true;
        // Show the user's ID right away; fill in name and photo from the portal.
        this.user = { username: credentials.userId };
        this.loadPortalUser();
      } else {
        this.loggedIn = false;
        this.user = null;
      }
    });
  }
}
