import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import '@esri/calcite-components/components/calcite-table';
import '@esri/calcite-components/components/calcite-table-row';
import '@esri/calcite-components/components/calcite-table-header';
import '@esri/calcite-components/components/calcite-table-cell';
import { BillService } from '../bill-service';

@Component({
    selector: 'app-billing-service-table',
    templateUrl: './billing-service-table.component.html',
    styleUrls: ['./billing-service-table.component.css'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class BillingServiceTableComponent {
  @Input() services: BillService[] = [];
}
