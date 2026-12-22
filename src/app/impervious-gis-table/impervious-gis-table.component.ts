import { Component, OnInit, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { Subscription } from 'rxjs';
import '@esri/calcite-components/components/calcite-table';
import '@esri/calcite-components/components/calcite-table-row';
import '@esri/calcite-components/components/calcite-table-header';
import '@esri/calcite-components/components/calcite-table-cell';
import { StormwaterService } from '../stormwater.service';

interface GisScanRow {
  category: string;
  area: number;
  updated: Date;
}

@Component({
    selector: 'app-impervious-gis-table',
    templateUrl: './impervious-gis-table.component.html',
    styleUrls: ['./impervious-gis-table.component.css'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class ImperviousGisTableComponent implements OnInit, OnDestroy {
  rows: GisScanRow[] = [];
  gisscanSubscription: Subscription | null = null;
  constructor(private stormwater: StormwaterService) {}

  getTotal() {
    return this.rows.reduce((acc, row) => acc + (row.area ?? 0), 0);
  }
  ngOnInit() {
    this.gisscanSubscription = this.stormwater.gisscan.subscribe(gisscan => {
      this.rows = gisscan ?? [];
    });
  }
  ngOnDestroy() {
    this.gisscanSubscription?.unsubscribe();
    this.gisscanSubscription = null;
  }
}
