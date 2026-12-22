import {
  Component,
  OnInit,
  ViewChild,
  ElementRef,
  Output,
  EventEmitter,
  Input,
  OnDestroy,
  ChangeDetectionStrategy,
} from "@angular/core";

// Map components used in map.component.html. Each element needs its import or it
// renders as an empty unknown element.
import "@arcgis/map-components/components/arcgis-map";
import "@arcgis/map-components/components/arcgis-search";
import "@arcgis/map-components/components/arcgis-expand";
import "@arcgis/map-components/components/arcgis-layer-list";
import "@arcgis/map-components/components/arcgis-legend";
import "@arcgis/map-components/components/arcgis-basemap-gallery";
import "@arcgis/map-components/components/arcgis-popup";
import type { ArcgisMap } from "@arcgis/map-components/components/arcgis-map";
import type { ArcgisSearch } from "@arcgis/map-components/components/arcgis-search";
import type { ArcgisPopup } from "@arcgis/map-components/components/arcgis-popup";
import type { ArcgisBasemapGallery } from "@arcgis/map-components/components/arcgis-basemap-gallery";

import OAuthInfo from "@arcgis/core/identity/OAuthInfo.js";
import esriId from "@arcgis/core/identity/IdentityManager.js";
import GraphicsLayer from "@arcgis/core/layers/GraphicsLayer.js";
import RelationshipQuery from "@arcgis/core/rest/support/RelationshipQuery.js";
import * as unionOperator from "@arcgis/core/geometry/operators/unionOperator.js";
import * as areaOperator from "@arcgis/core/geometry/operators/areaOperator.js";
import * as projectOperator from "@arcgis/core/geometry/operators/projectOperator.js";
import PortalBasemapsSource from "@arcgis/core/basemapGallery/PortalBasemapsSource.js";
import Portal from "@arcgis/core/portal/Portal.js";
import Basemap from "@arcgis/core/Basemap.js";
import * as reactiveUtils from "@arcgis/core/core/reactiveUtils.js";
import ActionButton from "@arcgis/core/support/actions/ActionButton.js";
import Collection from "@arcgis/core/core/Collection.js";
import LayerSearchSource from "@arcgis/core/widgets/Search/LayerSearchSource.js";
import FeatureLayer from "@arcgis/core/layers/FeatureLayer.js";
import esriRequest from "@arcgis/core/request.js";
import * as query from "@arcgis/core/rest/query.js";
import Graphic from "@arcgis/core/Graphic.js";
import Layer from "@arcgis/core/layers/Layer.js";
import type MapView from "@arcgis/core/views/MapView.js";
import type FeatureLayerView from "@arcgis/core/views/layers/FeatureLayerView.js";
import type LayerView from "@arcgis/core/views/layers/LayerView.js";
import type FeatureSet from "@arcgis/core/rest/support/FeatureSet.js";
import type Relationship from "@arcgis/core/layers/support/Relationship.js";
import type Point from "@arcgis/core/geometry/Point.js";
import type Polygon from "@arcgis/core/geometry/Polygon.js";
import type { GeometryUnion } from "@arcgis/core/unionTypes.js";

type QueryModule = typeof query;

import { Account } from "../account";
import { StormwaterService } from "../stormwater.service";
import { ActivatedRoute, Router } from "@angular/router";
import { Parcel } from "../parcel";
import { BillingService } from "../billing-service";
import { Feature } from "../feature";
import { Location } from "@angular/common";
import { LodsService } from "../lods.service";
import { Subscription } from "rxjs";
import { arcgisSettings } from "../arcgis-config";

/**
 * The four-digit year in a basemap's title, or 0 when it has none (sorts last).
 * Reads the portal item's title: basemaps from a portal group are not loaded
 * yet when the gallery's updateBasemapsCallback runs, so their own title is
 * still empty.
 */
function basemapYear(basemap: Basemap): number {
  const title = basemap.portalItem?.title ?? basemap.title;
  const match = title?.match(/\b(\d{4})\b/);
  return match ? Number(match[1]) : 0;
}

@Component({
  selector: "app-map",
  templateUrl: "./map.component.html",
  styleUrls: ["./map.component.css"],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class MapComponent implements OnInit, OnDestroy {
  @Output() mapLoaded = new EventEmitter<boolean>();
  @ViewChild("mapEl", { static: true })
  private mapEl!: ElementRef<ArcgisMap>;
  @ViewChild("searchEl", { static: true })
  private searchEl!: ElementRef<ArcgisSearch>;
  @ViewChild("popupEl", { static: true })
  private popupEl!: ElementRef<ArcgisPopup>;
  @ViewChild("basemapGalleryEl", { static: true })
  private basemapGalleryEl!: ElementRef<ArcgisBasemapGallery>;

  private _id: string = arcgisSettings.webMapId;
  private _portalUrl: string = arcgisSettings.portalUrl;
  private _serverUrl: string = arcgisSettings.serverUrl;
  private _clientId: string = arcgisSettings.oauthAppId;
  private _esriId: typeof esriId | null = null;
  private _info: OAuthInfo | null = null;
  /** Parcel features returned by the Street search source. */
  private _streetResultFeatures = new WeakSet<object>();
  private _search: ArcgisSearch | null = null;
  private _parcelView: FeatureLayerView | null = null;
  private _highlight: any;
  private _parcelGraphics: GraphicsLayer | null = null;
  private _selectedParcel: Graphic | null = null;
  private _lastAccountId: number | null = null;
  private _parcels: FeatureLayer | null = null;
  streetNameSubscription: Subscription | null = null;
  accountSearchSubscription: Subscription | null = null;
  accountSubscription: Subscription | null = null;
  @Input("account") account: Account | null = null;
  constructor(
    public stormwater: StormwaterService,
    private billing: BillingService,
    private route: ActivatedRoute,
    private router: Router,
    private location: Location,
    private lods: LodsService,
  ) {}
  async authenicate() {
    try {
      this._info = new OAuthInfo({
        appId: this._clientId,
        portalUrl: this._portalUrl,
        popup: false,
      });
      this._esriId = esriId;
      this._esriId.registerOAuthInfos([this._info]);
      this.checkSignInStatus();
    } catch (error) {
      console.log("We have an error: " + error);
    }
  }

  checkSignInStatus() {
    if (!this._esriId || !this._info) return;
    this._esriId
      .checkSignInStatus(this._info.portalUrl + "/sharing")
      .then((event) => {
        this.stormwater.credentials.next(event);
      })
      .catch(() => {
        // "identity-manager:not-authenticated" means there is no existing
        // session yet. The user signs in with the Log in button.
        this.stormwater.credentials.next(null);
      });
  }

  getCredential() {
    if (!this._esriId || !this._info) return;
    this._esriId
      .getCredential(this._info.portalUrl + "/sharing")
      .catch((error) => {
        console.log("Sign-in failed: " + error);
      });
  }

  async initializeMap() {
    try {
      const mapEl = this.mapEl.nativeElement;
      // esriConfig.portalUrl is set in main.ts (configureArcGIS) before bootstrap.
      mapEl.constraints = { lods: this.lods.lods } as ArcgisMap["constraints"];
      mapEl.itemId = this._id;

      await mapEl.viewOnReady();
      const mapView = mapEl.view;
      this.stormwater.mapview = mapView;

      this.mapLoaded.emit(true);
      await this.setupBasemapGallery(mapView);
      this._parcelGraphics = new GraphicsLayer({ listMode: "hide" });
      mapView.map?.add(this._parcelGraphics);
      this.stormwater.parcels = mapView.map?.layers.find((l) => {
        return l.title === "Parcels";
      }) as FeatureLayer;
      await this.setupSearch(mapView);
      this.configPopupActions(mapView);
      if (this.route.routeConfig) {
        if (this.route.routeConfig.path === "account/:id") {
          this.route.params.subscribe((params) => {
            if (params.id) {
              //if (params.id != this._lastAccountId) {
              this._lastAccountId = params.id;
              this.getByAccountId(params.id, "AccountId", mapView, true);
              //}
            }
          });
        }
      }
    } catch (error) {
      console.log("We have an error: " + error);
    }
  }

  /**
   * Lists the City's imagery basemaps (the production "Image Basemaps"
   * group) in the basemap gallery, after the web map's own basemap.
   *
   * Those basemaps are in NC State Plane (2264) and the web map is in Web
   * Mercator. The view's spatial reference is not locked, so choosing one
   * switches the view's projection, and choosing the web map's basemap switches
   * it back. This needs the projection engine loaded, and the Web Mercator LODs
   * apply only while the view is in Web Mercator; in State Plane the view uses
   * the imagery cache's own levels.
   */
  private async setupBasemapGallery(mapView: MapView) {
    try {
      await projectOperator.load();
    } catch (error) {
      console.error("Projection engine failed to load", error);
    }

    const streetBasemap = mapView.map?.basemap;
    // A basemap defined inside a web map has no thumbnail, so the gallery shows
    // an empty tile for it. Borrow the SDK's thumbnail for the same Esri basemap.
    if (streetBasemap && !streetBasemap.thumbnailUrl && /dark gray/i.test(streetBasemap.title ?? "")) {
      streetBasemap.thumbnailUrl = Basemap.fromId("dark-gray-vector")?.thumbnailUrl ?? null;
    }
    const { portalUrl, groupId } = arcgisSettings.imageBasemaps;
    this.basemapGalleryEl.nativeElement.source = new PortalBasemapsSource({
      portal: new Portal({ url: portalUrl }),
      query: { id: groupId },
      updateBasemapsCallback: (basemaps) => {
        const newestFirst = [...basemaps].sort(
          (a, b) => basemapYear(b) - basemapYear(a),
        );
        return streetBasemap ? [streetBasemap, ...newestFirst] : newestFirst;
      },
    });

    reactiveUtils.watch(
      () => mapView.spatialReference,
      (sr) => {
        mapView.constraints.lods = sr?.isWebMercator ? this.lods.lods : null;
      },
    );
  }

  onViewHold(event: Event) {
    if (!this.stormwater.mapview) return;
    const detail = (event as ArcgisMap["arcgisViewHold"]).detail;
    this.getPropertyByGeometry(this.stormwater.mapview, detail.mapPoint);
  }

  configPopupActions(mapView: MapView) {
    const parcels = mapView.map?.layers.find((l) => {
      return l.title === "Parcels";
    }) as FeatureLayer;
    mapView.whenLayerView(parcels).then((layerView) => {
      const l = layerView.layer as FeatureLayer;
      const button = new ActionButton({
        title: "Select",
        id: "select-parcel",
        icon: "check-square",
      });
      if (l.popupTemplate) {
        l.popupTemplate.actions = new Collection([button]);
      }
    });
    this.configAddressActions(mapView);
  }

  configAddressActions(mapView: MapView) {
    const addresses = mapView.map?.layers.find((l) => {
      return l.title === "Address Points";
    }) as FeatureLayer;

    mapView.whenLayerView(addresses).then((layerView) => {
      const l = layerView.layer as FeatureLayer;
      const button = new ActionButton({
        title: "Assign CSA ID",
        id: "assign-csaid",
        icon: "check-square",
        visible: false,
      });
      if (l.popupTemplate) {
        l.popupTemplate.actions = new Collection([button]);
      }
    });
  }

  /** Handles clicks on the popup's custom actions (Select parcel, Assign CSA ID). */
  onPopupAction(event: Event) {
    const detail = (event as ArcgisPopup["arcgisTriggerAction"]).detail;
    const selectedFeature = this.popupEl.nativeElement.selectedFeature;
    if (detail.action.id === "select-parcel") {
      this.getAccount(selectedFeature);
      this._search?.clear();
      this.clearResultsList();
      this.stormwater.accountListSelected.next(null);
    } else if (detail.action.id === "assign-csaid") {
      if (selectedFeature?.attributes.CSAID) {
        let account = this.stormwater.account.getValue();
        if (!account) return;
        let newCsa = selectedFeature.attributes.CSAID;
        let oldCsa = account.CsaId;
        if (newCsa != oldCsa) {
          account.CsaId = newCsa;
          this.stormwater
            .applyEdits(2, undefined, [new Feature(account)])
            .subscribe((result) => {
              if (result.updateResults.length > 0) {
                this.account = account;

                this.stormwater.account.next(account);
                this.stormwater.accountListSelected.next(account);
              }
            });
        }
      }
    }
  }

  /** Shows "Assign CSA ID" only for address points inside the selected parcel. */
  onPopupPropertyChange(event: Event) {
    const detail = (event as ArcgisPopup["arcgisPropertyChange"]).detail;
    if (detail.name !== "selectedFeature") return;
    const feature = this.popupEl.nativeElement.selectedFeature;
    if (!feature?.layer || feature.layer.title !== "Address Points") return;
    if (!this._selectedParcel || feature.layer.type !== "feature") return;
    const layer = feature.layer as FeatureLayer;
    const action = layer.popupTemplate?.actions?.getItemAt(0);
    if (!action) return;
    const pt = feature.geometry as Point;
    const poly = this._selectedParcel.geometry as Polygon;
    action.visible = poly.contains(pt);
  }

  getImperviousLayers(mapView: MapView): Layer[] {
    if (!mapView.map) return [];
    return mapView.map.layers.toArray().filter((layer: Layer) => {
      if (layer.type === "feature") {
        let fl = layer as FeatureLayer;
        if (!fl.popupTemplate?.fieldInfos) return false;
        let fields = fl.popupTemplate.fieldInfos.filter((info) => {
          return info.fieldName === "IMPERVIOUS";
        });
        return fields.length > 0;
      } else {
        return false;
      }
    });
  }

  getSource(
    layer: Layer,
    displayField: string,
    name: string,
    where: string,
    placeholder: string,
  ): LayerSearchSource {
    let source = new LayerSearchSource({
      layer: layer as FeatureLayer,
      searchFields: [displayField],
      displayField: displayField,
      exactMatch: false,
      outFields: ["*"],
      name: name,
      filter: where ? { where } : undefined,
      placeholder: placeholder,
      maxResults: 6,
      maxSuggestions: 6,
      suggestionsEnabled: true,
      minSuggestCharacters: 2,
      popupEnabled: false,
      resultGraphicEnabled: false,
      zoomScale: 5000,
    });
    return source;
  }

  getStreetSource(): LayerSearchSource {
    return new LayerSearchSource({
      placeholder: "Search by street name",
      name: "Street",
      getSuggestions: (params) => {
        return this.stormwater.parcels
          .queryFeatures({
            returnDistinctValues: true,
            where:
              "FullStreetName like '%" +
              params.suggestTerm.toUpperCase() +
              "%'",
            outFields: ["FullStreetName"],
            returnGeometry: false,
            orderByFields: ["FullStreetName"],
          })
          .then((results: FeatureSet) => {
            return results.features.map(function (feature) {
              return {
                key: "FullStreetName",
                text: feature.attributes.FullStreetName,
                sourceIndex: params.sourceIndex,
              };
            });
          });
      },

      getResults: (params) => {
        return this.stormwater.parcels
          .queryFeatures({
            where:
              "FullStreetName = '" +
              params.suggestResult.text?.replace(/'/g, "''") +
              "'",
            outFields: ["*"],
            returnGeometry: true,
          })
          .then((results: FeatureSet) => {
            this.stormwater.streetName.next(params.suggestResult.text ?? "");

            return results.features.map((feature) => {
              this._streetResultFeatures.add(feature);
              return {
                feature: feature,
                name: feature.attributes.FullStreetName,
                target: feature,
              };
            });
          });
      },
    });
  }

  /** A search source on one field of a Stormwater_Management FeatureServer layer or table. */
  getServiceSource(
    layerIndex: number,
    field: string,
    name: string,
    placeholder: string,
  ): LayerSearchSource {
    return new LayerSearchSource({
      layer: new FeatureLayer({
        url: `${this._serverUrl}/arcgis/rest/services/Stormwater/Stormwater_Management/FeatureServer/${layerIndex}`,
      }),
      searchFields: [field],
      displayField: field,
      exactMatch: false,
      outFields: ["*"],
      name: name,
      placeholder: placeholder,
      maxResults: 6,
      maxSuggestions: 6,
      suggestionsEnabled: true,
      minSuggestCharacters: 3,
      popupEnabled: false,
    });
  }

  async setupSearch(mapView: MapView) {
    try {
      mapView
        .whenLayerView(this.stormwater.parcels)
        .then((layerView: LayerView) => {
          if (layerView.layer.type === "feature") {
            this._parcelView = layerView as FeatureLayerView;
          }
        });
      let addresses = mapView.map?.layers.find((l) => {
        return l.title === "Address Points";
      }) as FeatureLayer;

      const search = this.searchEl.nativeElement;
      await search.componentOnReady();
      this._search = search;
      search.sources.addMany([
        this.getSource(
          this.stormwater.parcels,
          "SiteAddress",
          "Site Address",
          "", // no filter: Status is on the Account table, not on parcels
          "Search by site address",
        ),
        this.getServiceSource(2, "RealEstateId", "REID", "Search by REID"),
        this.getServiceSource(0, "PinNumber", "PIN", "Search by PIN"),
        this.getServiceSource(2, "AccountId", "AccountId", "Search by Account ID"),
        this.getServiceSource(2, "PremiseId", "PremiseId", "Search by Premise ID"),
        this.getServiceSource(2, "CsaId", "CsaId", "Search by CSA ID"),
        this.getStreetSource(),
        this.getSource(
          addresses,
          "ADDRESS",
          "Address Point",
          "",
          "Search by address point",
        ),
      ]);
      search.goToOverride = async (view, params: any) => {
        // A street search lists, highlights and zooms to all of the street's
        // parcels (streetName subscription), so don't zoom to the first one.
        if (this._streetResultFeatures.has(params.target.target)) {
          return;
        }
        if (
          params.target.target.layer.title.indexOf("Stormwater Management - ") >
            -1 &&
          params.target.target.layer.isTable
        ) {
          this.account = params.target.target.attributes as Account;
          this.stormwater.accounts.next([this.account]);

          this.stormwater.account.next(
            params.target.target.attributes as Account,
          );
          this.clearResultsList();

          this.getParcel(
            this.stormwater.parcels.url,
            esriRequest,
            params.target.target.attributes.OBJECTID,
            view as MapView,
          );
          this._search?.clear();
        } else {
          this.getParcelByObjectId(
            params.target.target.attributes.OBJECTID,
            mapView,
          );
        }
      };
    } catch (error) {
      console.log("We have an error: " + error);
    }
  }

  onSearchSelectResult(event: Event) {
    const detail = (event as ArcgisSearch["arcgisSelectResult"]).detail;
    const source = detail.source as any;
    const feature = detail.result.feature;
    if (source.name === "Street") {
      // The search auto-selects the first parcel on the street. Skip the
      // single-parcel flow so the street's results list stays on screen.
      this._search?.clear();
      return;
    }
    if (source.name != "Address Point" && !source.layer?.isTable) {
      this.getAccount(feature);

      this.stormwater.parcel.next(feature.attributes as Parcel);
      this.clearResultsList();
      this.account = null;
      this.stormwater.accountListSelected.next(null);
    } else if (source.name === "Address Point") {
      if (!feature.geometry) return;
      this.getPropertyByGeometry(this.stormwater.mapview, feature.geometry);
    }
    this._search?.clear();
  }

  getPropertyByGeometry(mapView: MapView, geometry: GeometryUnion) {
    this.stormwater.parcels
      .queryFeatures({
        returnGeometry: true,
        outFields: ["*"],
        geometry,
        outSpatialReference: mapView.spatialReference,
      })
      .then((result: FeatureSet) => {
        if (result.features) {
          if (result.features.length > 0) {
            let parcel: Parcel = result.features[0].attributes as Parcel;

            this.stormwater.parcel.next(parcel);
            this.getAccount(result.features[0]);
            if (!result.features[0].geometry?.extent) return;
            let parcelExtent = result.features[0].geometry.extent
              .clone()
              .expand(2);
            mapView.goTo(parcelExtent, { duration: 1500, easing: "ease-in" });
            this.highlightSingleParcel(result.features[0]);
          }
        }
      });
  }
  getAccount(feature: Graphic | null | undefined) {
    //@ts-ignore
    let relationship = this.stormwater.parcels.relationships.find(
      (r: Relationship) => {
        return r.name === "Account";
      },
    );
    this.clearResultsList();

    if (relationship) {
      let query: RelationshipQuery = new RelationshipQuery();
      query.relationshipId = relationship.id;
      query.returnGeometry = false;
      query.objectIds = [feature?.attributes.OBJECTID];
      query.outFields = ["*"];
      this.stormwater.parcels
        .queryRelatedFeatures(query)
        .then((result: any) => {
          if (result[feature?.attributes.OBJECTID]) {
            let accounts: Account[] = [];
            result[feature?.attributes.OBJECTID].features.forEach(
              (f: Graphic) => {
                accounts.push(f.attributes as Account);
              },
            );
            accounts.sort((a, b) =>
              a.Status > b.Status ? 1 : b.Status > a.Status ? -1 : 0,
            );
            this.stormwater.accounts.next(accounts);
            let account: Account = accounts[0];
            this.account = account;

            this.stormwater.account.next(account);
            // let path = window.location.origin + '/account/';
            // if (!path.includes('localhost')) {
            //   path = window.location.origin + '/stormwater-manager/account/'
            // }
            // window.history.pushState({'id':'account'},'', path + account.AccountId);
            // this.stormwater.account.next(account);
            // this.queryTables(this.stormwater.parcels.url, esriRequest, QueryTask, account.OBJECTID);
          } else {
            this.stormwater.account.next(null);
          }
        });
    }
  }

  queryRelatedTables(
    url: string,
    relationship: any,
    query: QueryModule,
    objectId: number,
  ): Promise<any> {
    let promise = new Promise<any>((resolve, reject) => {
      //let query: typeof query = new query(this.stormwater.parcels.url + '/2');
      query
        .executeRelationshipQuery(this.stormwater.parcels.url + "/2", new RelationshipQuery({
          objectIds: [objectId],
          relationshipId: relationship.id,
          outFields: ["*"],
        }))
        .then((result) => {
          resolve(result);
        });
    });
    return promise;
  }

  queryTables(
    url: string,
    esriRequest: any,
    query: QueryModule,
    objectId: number,
  ) {
    esriRequest(url + "/2?f=json", { responseType: "json" }).then(
      (response: any) => {
        response.data.relationships.forEach((relationship: any) => {
          if (relationship.role === "esriRelRoleOrigin") {
            this.queryRelatedTables(url, relationship, query, objectId).then(
              (result) => {
                let attributes: any[] = [];
                if (result[objectId]) {
                  result[objectId].features.forEach(
                    (feature: Graphic) => {
                      attributes.push(feature.attributes);
                    },
                  );
                }
                if (relationship.name.indexOf("ImperviousSurface") > -1) {
                  this.stormwater.impervious.next(attributes);
                }
                if (relationship.name.indexOf("Apportionment") > -1) {
                  this.stormwater.apportionments.next(attributes);
                }
                if (relationship.name.indexOf("Credit") > -1) {
                  this.stormwater.credits.next(attributes);
                }
                if (relationship.name.indexOf("Log") > -1) {
                  this.stormwater.logs.next(attributes);
                }
                if (relationship.name.indexOf("Journal") > -1) {
                  this.stormwater.journals.next(attributes);
                }
              },
            );
          }
        });
      },
    );
  }
  queryParcelsRelatedToAccounts(
    url: string,
    relationshipId: number,
    query: QueryModule,
    objectIds: number[],
  ): Promise<any> {
    let promise = new Promise<any>((resolve, reject) => {
      //let query: typeof query = new query(url);
      query
        .executeRelationshipQuery(url, new RelationshipQuery({
          objectIds: objectIds,
          relationshipId: relationshipId,
          outFields: ["*"],
          returnGeometry: true,
        }))
        .then((result) => {
          resolve(result);
        });
    });
    return promise;
  }
  getParcelByObjectId(objectId: number, mapView: MapView) {
    this.stormwater.parcels
      .queryFeatures({
        returnGeometry: true,
        outFields: ["*"],
        objectIds: [objectId],
        outSpatialReference: mapView.spatialReference,
      })
      .then((result: FeatureSet) => {
        if (result.features) {
          if (result.features.length > 0) {
            let parcel: Parcel = result.features[0].attributes as Parcel;

            this.stormwater.parcel.next(parcel);
            if (!result.features[0].geometry?.extent) return;
            let parcelExtent = result.features[0].geometry.extent
              .clone()
              .expand(2);
            mapView.goTo(parcelExtent, { duration: 1500, easing: "ease-in" });
            this.highlightSingleParcel(result.features[0]);
          }
        }
      });
  }
  getParcel(
    url: string,
    esriRequest: any,
    objectId: number,
    mapView: MapView,
  ) {
    esriRequest(url + "/2?f=json", { responseType: "json" }).then(
      (response: any) => {
        response.data.relationships.forEach((relationship: any) => {
          if (relationship.role === "esriRelRoleDestination") {
            // let query: typeof query = new query(this.stormwater.parcels.url + '/2');
            query
              .executeRelationshipQuery(this.stormwater.parcels.url + "/2", new RelationshipQuery({
                objectIds: [objectId],
                relationshipId: relationship.id,
                outFields: ["OBJECTID"],
                returnGeometry: false,
                outSpatialReference: mapView.spatialReference,
              }))
              .then((result) => {
                if (result[objectId]) {
                  this.getParcelByObjectId(
                    result[objectId].features[0].attributes.OBJECTID,
                    mapView,
                  );
                } else {
                  this.stormwater.parcel.next(null);
                  this._parcelGraphics?.removeAll();
                }
              });
          }
        });
      },
    );
  }

  getByAccountId(
    id: any[],
    field: string,
    mapView: MapView,
    zoom: boolean,
  ) {
    if (this.stormwater.parcels) {
      //let queryTask: typeof query = new query(this.stormwater.parcels.url + '/2');

      query
        .executeQueryJSON(this.stormwater.parcels.url + "/2", {
          where: field + " in (" + id.toString() + ")",
          outFields: ["*"],
          returnGeometry: false,
        })
        .then((result) => {
          if (result.features) {
            if (result.features.length < 2) {
              let account = result.features[0].attributes;

              this.stormwater.account.next(account);
              //this.queryTables(this.stormwater.parcels.url, esriRequest, QueryTask, account.OBJECTID);
              if (zoom) {
                this.getParcel(
                  this.stormwater.parcels.url,
                  esriRequest,
                  account.OBJECTID,
                  mapView,
                );
              }
            } else if (result.features.length > 1) {
              let oids: number[] = [];
              result.features.forEach((feature) => {
                oids.push(feature.attributes.OBJECTID);
              });
              let relationship = this.stormwater.parcels.relationships.find(
                (r: Relationship) => {
                  return r.name === "Account";
                },
              );
              if (relationship) {
                this.queryParcelsRelatedToAccounts(
                  this.stormwater.parcels.url + "/2",
                  relationship.id,
                  query,
                  oids,
                ).then((parcelResult) => {
                  let data: any[] = [];

                  result.features.forEach((f) => {
                    if (parcelResult[f.attributes.OBJECTID]) {
                      let feature =
                        parcelResult[f.attributes.OBJECTID].features[0];
                      data.push({
                        SiteAddress: feature.attributes.SiteAddress,
                        RealEstateId: feature.attributes.RealEstateId,
                        AccountId: f.attributes.AccountId,
                        Status: f.attributes.Status,
                        TotalImpervious: f.attributes.TotalImpervious,
                        ApportionmentUnits: f.attributes.ApportionmentUnits,
                        geometry: feature.geometry,
                      });
                    }
                  });
                  this.stormwater.accountList.next(data);
                });
              }
            } else {
              this.stormwater.account.next(null);
              this.clearResultsList();
            }
          }
        });
    }
  }

  zoomToParcels(features: Graphic[], mapView: MapView) {
    let geoms: any[] = [];
    features.forEach((feature) => {
      geoms.push(feature.geometry);
    });
    let result = unionOperator.executeMany(geoms);
    if (!result?.extent) return;
    let extent = result.extent.clone().expand(2);

    mapView.goTo(extent, { duration: 1500, easing: "ease-in" });
  }

  highlightSingleParcel(feature: Graphic) {
    this._parcelGraphics?.removeAll();
    let symbol = {
      type: "simple-fill",
      style: "none",
      outline: {
        color: "yellow",
        width: 4,
      },
    };
    //@ts-ignore
    feature.symbol = symbol;
    this._parcelGraphics?.add(feature);
    this._selectedParcel = feature;
  }

  queryRelatedParcels(oids: number[], features: any[]) {
    let data: any[] = [];
    let relationship = this.stormwater.parcels.relationships.find(
      (r: Relationship) => {
        return r.name === "Account";
      },
    );
    this.stormwater.parcels
      .queryRelatedFeatures({
        relationshipId: relationship.id,
        returnGeometry: true,
        objectIds: oids,
        outFields: ["*"],
      })
      .then((relatedResults: any) => {
        features.forEach((feature) => {

          if (relatedResults[feature.attributes.OBJECTID]) {
            let r = relatedResults[feature.attributes.OBJECTID];
            let f = r.features[0];
            data.push({
              SiteAddress: feature.attributes.SiteAddress,
              RealEstateId: feature.attributes.RealEstateId,
              AccountId: f.attributes.AccountId,
              Status: f.attributes.Status,
              TotalImpervious: f.attributes.TotalImpervious,
              ApportionmentUnits: f.attributes.ApportionmentUnits,
              geometry: feature.geometry,
            });
          }
        });
        this.stormwater.accountList.next(data);
      });
    if (this._highlight) {
      this._highlight.remove();
    }
    this._highlight = this._parcelView?.highlight(features);
    this.zoomToParcels(features, this.stormwater.mapview);
  }

  clearResultsList() {
    this.stormwater.accountList.next([]);
    if (this._highlight) {
      this._highlight.remove();
    }
  }

  ngOnInit() {
    this.authenicate();
    this.initializeMap();

    this.stormwater.logInClicked.subscribe((logInClicked) => {
      if (logInClicked) {
        this.getCredential();
      }
    });
    this.stormwater.logOutClicked.subscribe((logOutClicked) => {
      if (logOutClicked) {
        this._esriId?.destroyCredentials();
        this.stormwater.credentials.next(null);
      }
    });
    this.stormwater.credentials.subscribe((credentials) => {
      if (credentials) {
        this.stormwater
          .getDataElements(credentials.token)
          .subscribe((result) => {
            this.stormwater.getLayerInfos(result);
          });
      }
    });
    this.accountSubscription = this.stormwater.account.subscribe((account) => {
      if (account) {
        let path = window.location.origin + "/account/";
        if (!path.includes("localhost")) {
          path = window.location.origin + "/stormwater-manager/account/";
        }
        window.history.pushState(
          { id: "account" },
          "",
          path + account.AccountId,
        );
        this.queryTables(
          this.stormwater.parcels.url,
          esriRequest,
          query,
          account.OBJECTID,
        );
      } else {
        this.stormwater.impervious.next([]);
        this.stormwater.apportionments.next([]);
        this.stormwater.credits.next([]);
        this.stormwater.logs.next([]);
        this.stormwater.journals.next([]);
      }
    });

    this.streetNameSubscription = this.stormwater.streetName.subscribe(
      (streetName) => {
        if (streetName && this.stormwater.parcels) {
          this.stormwater.parcels
            .queryFeatures({
              where: "FullStreetName = '" + streetName + "'",
              returnGeometry: true,
              outFields: ["*"],
              outSpatialReference: this.stormwater.mapview.spatialReference,
            })
            .then((result: FeatureSet) => {
              
              let oids: number[] = [];
              result.features.forEach((feature: Graphic) => {
                oids.push(feature.attributes.OBJECTID);
              });
              this.queryRelatedParcels(oids, result.features as Feature[]);
            });
        }
      },
    );
    this.accountSearchSubscription = this.stormwater.accountSearch.subscribe(
      (selection) => {
        if (selection) {
          let field: string = "";
          let value: any = null;
          if (selection.accountId) {
            field = "AccountId";
            value = selection.accountId;
          } else if (selection.premiseId) {
            field = "PremiseId";
            value = selection.premiseId;
          } else if (selection.csaId) {
            field = "CsaId";
            value = selection.csaId;
          } else if (selection.status) {
            field = "Status";
            value = selection.status;
          }
          if (this._lastAccountId != value) {
            this._lastAccountId = value;
            this.getByAccountId([value], field, this.stormwater.mapview, true);
          }
        }
      },
    );
    this.stormwater.apportionedToClicked.subscribe((features) => {
      if (features.length > 0) {
        let ids: number[] = [];
        features.forEach((account) => {
          ids.push(account.attributes.AccountId);
        });
        this.getByAccountId(ids, "AccountId", this.stormwater.mapview, true);
      }
    });
    this.stormwater.accountListSelected.subscribe((row) => {
      if (row) {
        this.getByAccountId(
          [row.AccountId],
          "AccountId",
          this.stormwater.mapview,
          true,
        );
      }
    });
    this.stormwater.gisScanSelected.subscribe((reid) => {
      if (this.stormwater.mapview) {
        let impLyr = this.stormwater.mapview.map.layers.find(
          (l: Layer) => {
            return l.title === "Impervious Area By Parcel";
          },
        ) as FeatureLayer;
        impLyr
          ?.queryFeatures({
            where: "RealEstateId = '" + reid + "'",
            returnGeometry: true,
            outFields: ["*"],
          })
          .then((result) => {
            if (result) {
              let data: any[] = [];
              let features = result.features;
              let area: number | null = null;
              features.forEach((f) => {
                area = areaOperator.execute(f.geometry as Polygon, {
                  unit: "square-feet",
                });
                //area = f.attributes['Shape.STArea()'];
                data.push({
                  area: area,
                  category: f.attributes.CATEGORY,
                  updated: f.attributes.UPDATE_DATE,
                });
              });
              this.stormwater.gisscan.next(data);
            }
          });
      }
    });
  }

  ngOnDestroy() {
    if (this.streetNameSubscription) {
      this.streetNameSubscription.unsubscribe();
      this.streetNameSubscription = null;
    }
    if (this.accountSearchSubscription) {
      this.accountSearchSubscription.unsubscribe();
      this.accountSearchSubscription = null;
    }
    if (this.accountSubscription) {
      this.accountSubscription.unsubscribe();
      this.accountSubscription = null;
    }
  }
}
