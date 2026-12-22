import { Component, OnInit, OnDestroy, ChangeDetectionStrategy } from "@angular/core";
import { Subscription } from "rxjs";
import '@esri/calcite-components/components/calcite-table';
import '@esri/calcite-components/components/calcite-table-row';
import '@esri/calcite-components/components/calcite-table-header';
import '@esri/calcite-components/components/calcite-table-cell';
import '@esri/calcite-components/components/calcite-icon';
import { StormwaterService } from "../stormwater.service";
import { Account } from "../account";
import { TableSort } from "../table-sort";

/** Search results are accounts plus the parcel's site address. */
type AccountListRow = Account & { SiteAddress?: string };

@Component({
  selector: "app-account-list-table",
  templateUrl: "./account-list-table.component.html",
  styleUrls: ["./account-list-table.component.css"],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class AccountListTableComponent implements OnInit, OnDestroy {
  table = new TableSort<AccountListRow>("SiteAddress", "asc");
  selectedRow: AccountListRow | null = null;
  accountListSubscription: Subscription | null = null;

  constructor(private stormwater: StormwaterService) {}

  ngOnInit() {
    this.accountListSubscription = this.stormwater.accountList.subscribe(
      (data) => {
        this.selectedRow = null;
        this.table.setData(data);
      },
    );
  }
  ngOnDestroy() {
    this.accountListSubscription?.unsubscribe();
    this.accountListSubscription = null;
  }
  rowClicked(row: AccountListRow) {
    this.selectedRow = row;
    this.stormwater.accountListSelected.next(row);
  }
}
