import { Component, OnInit, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { Subscription } from 'rxjs';
import '@esri/calcite-components/components/calcite-table';
import '@esri/calcite-components/components/calcite-table-row';
import '@esri/calcite-components/components/calcite-table-header';
import '@esri/calcite-components/components/calcite-table-cell';
import '@esri/calcite-components/components/calcite-icon';
import { StormwaterService } from '../stormwater.service';
import { TableSort } from '../table-sort';

export interface JournalsTableItem {
  OBJECTID?: number;
  created_user: string;
  created_date: number;
  JournalEntry: string;
}

@Component({
    selector: 'app-journals-table',
    templateUrl: './journals-table.component.html',
    styleUrls: ['./journals-table.component.css'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class JournalsTableComponent implements OnInit, OnDestroy {
  table = new TableSort<JournalsTableItem>('created_date', 'desc');
  subscription: Subscription | null = null;
  constructor(private stormwater: StormwaterService) {}

  ngOnInit() {
    this.subscription = this.stormwater.journals.subscribe(items => {
      if (items) {
        this.table.setData(items as JournalsTableItem[]);
      }
    });
  }
  ngOnDestroy() {
    this.subscription?.unsubscribe();
    this.subscription = null;
  }
}
