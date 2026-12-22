import {
  Component,
  OnInit,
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
import { Impervious } from "../impervious";
import { TableSort } from "../table-sort";

@Component({
  selector: "app-impervious-table",
  templateUrl: "./impervious-table.component.html",
  styleUrls: ["./impervious-table.component.css"],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class ImperviousTableComponent implements OnInit, OnDestroy {
  table = new TableSort<Impervious>("MethodDate", "desc");
  expandedRow: Impervious | null = null;
  imperviousSubscription: Subscription | null = null;

  constructor(private stormwater: StormwaterService) {}

  rowClick(row: Impervious) {
    this.expandedRow = this.expandedRow === row ? null : row;
  }

  ngOnInit() {
    this.imperviousSubscription = this.stormwater.impervious.subscribe(
      (impervious) => {
        this.expandedRow = null;
        this.table.setData(impervious);
      },
    );
  }

  ngOnDestroy() {
    this.imperviousSubscription?.unsubscribe();
    this.imperviousSubscription = null;
  }
}
