import { Component, OnInit, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { Subscription } from 'rxjs';
import '@esri/calcite-components/components/calcite-table';
import '@esri/calcite-components/components/calcite-table-row';
import '@esri/calcite-components/components/calcite-table-header';
import '@esri/calcite-components/components/calcite-table-cell';
import { StormwaterService } from '../stormwater.service';

interface CreditRow {
  field: string;
  value: any;
  type?: 'area' | 'percent' | 'acres' | 'date';
}

@Component({
    selector: 'app-credits-table',
    templateUrl: './credits-table.component.html',
    styleUrls: ['./credits-table.component.css'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class CreditsTableComponent implements OnInit, OnDestroy {
  rows: CreditRow[] = [];
  creditsSubscription: Subscription | null = null;
  constructor(public stormwater: StormwaterService) {}

  ngOnInit() {
    this.creditsSubscription = this.stormwater.credits.subscribe(credits => {
      if (credits.length > 0) {
        const credit = credits[0];
        this.rows = [
          {field: 'Controlled Surface', value: credit.ControlledSurface ? credit.ControlledSurface : 0, type: 'area'},
          {field: 'NPDES MS4 Permit /GI/LID/Other (Percentage not to exceed 50%)', value: credit.NpdesPercentage ? credit.NpdesPercentage : 0, type: 'percent'},
          {field: 'On Site Credits', value: this.stormwater.checkDomain(4, 'OnsitePercentage', undefined, credit.OnsitePercentage)},
          {field: 'Upstream Credits', value: this.stormwater.checkDomain(4, 'UpstreamPercentage', undefined, credit.UpstreamPercentage)},
          {field: 'Inception Date', value: credit.InceptionDate, type: 'date'},
          {field: 'Expires', value: credit.ExpirationDate, type: 'date'},
          {field: 'Approved', value: credit.ApprovalDate, type: 'date'},
          {field: 'Comments', value: credit.Comment}
        ];
      } else {
        this.rows = [];
      }
    });
  }
  ngOnDestroy() {
    this.creditsSubscription?.unsubscribe();
    this.creditsSubscription = null;
  }
}
