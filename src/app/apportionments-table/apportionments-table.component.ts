import {
  Component,
  OnInit,
  Output,
  EventEmitter,
  OnDestroy,
  ChangeDetectionStrategy,
} from "@angular/core";
import { Subscription } from "rxjs";
import '@esri/calcite-components/components/calcite-table';
import '@esri/calcite-components/components/calcite-table-row';
import '@esri/calcite-components/components/calcite-table-header';
import '@esri/calcite-components/components/calcite-table-cell';
import '@esri/calcite-components/components/calcite-icon';
import { StormwaterService } from "../stormwater.service";
import { Apportionment } from "../apportionment";
import { TableSort } from "../table-sort";

/** Apportionment rows also carry the premise's own SFEU. */
type ApportionmentRow = Apportionment & { PremiseSfeu?: number };

@Component({
  selector: "app-apportionments-table",
  templateUrl: "./apportionments-table.component.html",
  styleUrls: ["./apportionments-table.component.css"],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class ApportionmentsTableComponent implements OnInit, OnDestroy {
  @Output() apportionmentSelected: EventEmitter<Apportionment> =
    new EventEmitter();
  table = new TableSort<ApportionmentRow>("OBJECTID", "asc");
  apportionmentsSubscription: Subscription | null = null;
  constructor(private stormwater: StormwaterService) {}

  rowClicked(row: ApportionmentRow) {
    this.apportionmentSelected.emit(row);
  }
  ngOnInit() {
    this.apportionmentsSubscription = this.stormwater.apportionments.subscribe(
      (apportionments) => {
        if (apportionments) {
          this.table.setData(apportionments);
        }
      },
    );
  }
  ngOnDestroy() {
    this.apportionmentsSubscription?.unsubscribe();
    this.apportionmentsSubscription = null;
  }
}
