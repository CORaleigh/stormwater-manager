import { Component, OnInit, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { BillingService } from '../billing-service';
import { StormwaterService } from '../stormwater.service';
import { BillingInfo } from '../billing-info';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-billing',
    templateUrl: './billing.component.html',
    styleUrls: ['./billing.component.css'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class BillingComponent implements OnInit, OnDestroy {

  constructor(private stormwater:StormwaterService,private billing:BillingService) { }
  billingInfo:BillingInfo | null = null;
  accountSubscription: Subscription | null = null;

  ngOnInit() {
    this.accountSubscription = this.stormwater.account.subscribe(account => {
      if (account) {
        this.billingInfo = null;
        this.billing.getBillingData(account).then(info => {
          
          this.billingInfo = info;
        })
      }

    });
  }
  ngOnDestroy() {
    if (this.accountSubscription) {
      this.accountSubscription.unsubscribe();
      this.accountSubscription = null;
    }
  }


  /**
   * The bill's completion date as a Date, so it can use the same date format
   * as the rest of the app. CCB returns it as text; a leading YYYY-MM-DD is
   * read as a local calendar date (no time-zone shift). Returns null when the
   * text isn't a recognizable date, and the template then shows it as is.
   */
  billDate(value: string | null | undefined): Date | null {
    if (!value) return null;
    const ymd = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
    if (ymd) return new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]));
    const parsed = new Date(value);
    return isNaN(parsed.getTime()) ? null : parsed;
  }
}
