import {
  Component,
  OnInit,
  OnDestroy,
  ChangeDetectionStrategy,
} from "@angular/core";
import { StormwaterService } from "../stormwater.service";
import { Impervious } from "../impervious";
import { Account } from "../account";
import { MatDialog } from "@angular/material/dialog";
import { DialogComponent } from "../dialog/dialog.component";
import { Feature } from "../feature";
import { Subscription } from "rxjs";
import { MatTabChangeEvent } from "@angular/material/tabs";

/** Index of the GIS Scan tab in impervious.component.html. */
const GIS_SCAN_TAB = 1;

/** A GIS Scan row from the Impervious Area By Parcel layer (see map.component.ts). */
interface GisScanRow {
  area: number | null;
  category: string | null;
  updated: number | null;
}

type ImperviousAreaField =
  | "BuildingImpervious"
  | "ParkingImpervious"
  | "RoadTrailImpervious"
  | "RecreationImpervious"
  | "MiscImpervious"
  | "OtherImpervious";

/**
 * Maps a GIS Scan CATEGORY value to an impervious field by keyword; unmatched
 * goes to Other. Permitted is never set from a GIS Scan (it stays 0).
 */
function fieldForCategory(category: string | null): ImperviousAreaField | null {
  const c = (category ?? "").toLowerCase();
  if (c.includes("build")) return "BuildingImpervious";
  if (c.includes("park")) return "ParkingImpervious";
  if (c.includes("road") || c.includes("trail")) return "RoadTrailImpervious";
  if (c.includes("rec")) return "RecreationImpervious";
  if (c.includes("misc")) return "MiscImpervious";
  if (c.includes("other")) return "OtherImpervious";
  return null;
}

@Component({
  selector: "app-impervious",
  templateUrl: "./impervious.component.html",
  styleUrls: ["./impervious.component.css"],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class ImperviousComponent implements OnInit, OnDestroy {
  constructor(
    private stormwater: StormwaterService,
    public dialog: MatDialog,
  ) {}
  impervious: Impervious[] = [];
  account: Account | null = null;
  apportionedTo: Feature[] = [];
  selectedIndex: number = 0;
  imperviousSubscription: Subscription | null = null;
  accountSubscription: Subscription | null = null;
  gisScanSubscription: Subscription | null = null;
  gisScan: GisScanRow[] = [];
  indexChanged(event: any) {
    
    // 1. Always update the active index first so the UI stays synchronized
    this.selectedIndex = event;

    // 2. Run your specific side-effect logic strictly when conditions match
    
    if (this.account && event === 1) {
      this.stormwater.gisScanSelected.next(this.account.RealEstateId);
    }
  }
  ngOnInit() {
    this.imperviousSubscription = this.stormwater.impervious.subscribe(
      (impervious) => {
        this.impervious = impervious;
      },
    );
    this.gisScanSubscription = this.stormwater.gisscan.subscribe((rows) => {
      this.gisScan = rows as GisScanRow[];
    });
    this.accountSubscription = this.stormwater.account.subscribe((account) => {
      this.account = account;
      this.gisScan = [];
      this.apportionedTo = [];
      if (this.account && this.account.PremiseId) {
        this.stormwater
          .checkApportioned(5, this.account.PremiseId.toString())
          .subscribe((result) => {
            if (result.features.length > 0) {
              this.apportionedTo = result.features;
            }
          });
      }
      if (this.selectedIndex === 1 && this.account) {
        this.stormwater.gisScanSelected.next(this.account.RealEstateId);
      }
    });
  }
  ngOnDestroy() {
    if (this.imperviousSubscription) {
      this.imperviousSubscription.unsubscribe();
      this.imperviousSubscription = null;
    }
    if (this.accountSubscription) {
      this.accountSubscription.unsubscribe();
      this.accountSubscription = null;
    }
    if (this.gisScanSubscription) {
      this.gisScanSubscription.unsubscribe();
      this.gisScanSubscription = null;
    }
  }

  /**
   * Fills the impervious values from the GIS Scan rows: areas are summed per
   * field and rounded (the fields are integers), Permitted is 0, and
   * MethodDate is the latest Updated date.
   */
  applyGisScan(data: Impervious) {
    const fields: ImperviousAreaField[] = [
      "BuildingImpervious",
      "ParkingImpervious",
      "RoadTrailImpervious",
      "RecreationImpervious",
      "MiscImpervious",
      "OtherImpervious",
    ];
    const totals = new Map<ImperviousAreaField, number>(fields.map((f) => [f, 0]));
    let maxUpdated: number | null = null;
    for (const row of this.gisScan) {
      let field = fieldForCategory(row.category);
      if (!field) {
        console.warn(`GIS Scan category "${row.category}" has no matching field; added to Other.`);
        field = "OtherImpervious";
      }
      totals.set(field, (totals.get(field) ?? 0) + (row.area ?? 0));
      if (row.updated != null && (maxUpdated === null || row.updated > maxUpdated)) {
        maxUpdated = row.updated;
      }
    }
    for (const field of fields) {
      data[field] = Math.round(totals.get(field) ?? 0);
    }
    data.PermittedImpervious = 0;
    data.MethodDate = maxUpdated ?? undefined;
    data.MethodUsed = "GIS SCAN";
  }

  apportionedToClicked() {
    this.stormwater.apportionedToClicked.next(this.apportionedTo);
  }

  updateClicked() {
    let data: Impervious | null = null;
    let i = this.impervious.filter((item) => {
      return (item as Impervious).Status === "C";
    });
    if (i.length > 0) {
      let record = i[0];
      data = new Impervious(
        record.AccountId,
        record.TotalImpervious as number,
        record.BuildingImpervious,
        record.MiscImpervious,
        record.OtherImpervious,
        record.RecreationImpervious,
        record.RoadTrailImpervious,
        record.ParkingImpervious,
        record.PermittedImpervious,
        record.MethodUsed,
        record.MethodDate,
        record.EffectiveDate,
        record.Status,
        record.ImperviousId,
        record.created_user,
        record.created_date,
        record.last_edited_user,
        record.last_edited_date,
        record.OBJECTID,
        record.GlobalId,
      );
    }
    if (!data && this.account) {
      data = new Impervious(this.account.AccountId, 0, 0, 0, 0, 0, 0, 0, 0);
    }
    if (data) {
      data.Status = "P";
      if (this.selectedIndex === GIS_SCAN_TAB && this.gisScan.length > 0) {
        this.applyGisScan(data);
      } else {
        data.MethodUsed = "MANUAL";
        // The form defaults the method date to today for manual updates.
        data.MethodDate = undefined;
      }
      let ref = this.dialog.open(DialogComponent, {
        data: {
          title:
            data.MethodUsed === "GIS SCAN"
              ? "Update Impervious from GIS"
              : "Update Impervious Manually",
          impervious: data,
        },
      });
      ref.afterClosed().subscribe((data: Impervious) => {
        if (data) {
          data.TotalImpervious =
            data.BuildingImpervious +
            data.ParkingImpervious +
            data.RoadTrailImpervious +
            data.RecreationImpervious +
            data.MiscImpervious +
            data.OtherImpervious +
            data.PermittedImpervious;
          let feature = new Feature(data, null);
          this.stormwater
            .applyEdits(3, [feature], undefined, undefined)
            .subscribe((result) => {
              if (result.addResults) {
                if (result.addResults[0].success) {
                  this.impervious.push(data);
                  this.stormwater.impervious.next(this.impervious);
                  // Show the new record on the Impervious tab after a GIS Scan update.
                  if (data.MethodUsed === "GIS SCAN") {
                    this.selectedIndex = 0;
                  }
                }
              }
            });
        }
      });
    }
  }
}
