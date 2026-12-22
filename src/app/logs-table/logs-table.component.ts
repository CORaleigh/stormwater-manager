import { Component, OnInit, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { Subscription } from 'rxjs';
import '@esri/calcite-components/components/calcite-table';
import '@esri/calcite-components/components/calcite-table-row';
import '@esri/calcite-components/components/calcite-table-header';
import '@esri/calcite-components/components/calcite-table-cell';
import '@esri/calcite-components/components/calcite-icon';
import { StormwaterService } from '../stormwater.service';
import { TableSort } from '../table-sort';

export interface LogsTableItem {
  OBJECTID?: number;
  created_user: string;
  created_date: number;
  LogEntry: string;
}

@Component({
    selector: 'app-logs-table',
    templateUrl: './logs-table.component.html',
    styleUrls: ['./logs-table.component.css'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class LogsTableComponent implements OnInit, OnDestroy {
  table = new TableSort<LogsTableItem>('created_date', 'desc');
  subscription: Subscription | null = null;
  constructor(private stormwater: StormwaterService) {}

  ngOnInit() {
    this.subscription = this.stormwater.logs.subscribe(items => {
      if (items) {
        this.table.setData(items as LogsTableItem[]);
      }
    });
  }
  ngOnDestroy() {
    this.subscription?.unsubscribe();
    this.subscription = null;
  }
}
