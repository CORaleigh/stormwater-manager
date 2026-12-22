import { Component, OnInit, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import '@esri/calcite-components/components/calcite-block';
import '@esri/calcite-components/components/calcite-button';
import '@esri/calcite-components/components/calcite-select';
import '@esri/calcite-components/components/calcite-option';
import '@esri/calcite-components/components/calcite-input-number';
import { StormwaterService } from '../stormwater.service';
import { Account } from '../account';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-infotab',
    templateUrl: './infotab.component.html',
    styleUrls: ['./infotab.component.css'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class InfotabComponent implements OnInit, OnDestroy {
  constructor(private stormwater:StormwaterService) { }
  account:Account | null = null;
  accountSubscription:Subscription | null = null;

  ngOnInit() {
    this.accountSubscription = this.stormwater.account.subscribe(account => {
      if (account) {
        this.account = account;
      } else {
        this.account = null;
      }
    });
  }
  ngOnDestroy() {
    if (this.accountSubscription) {
      this.accountSubscription.unsubscribe();
      this.accountSubscription = null;
    }
  }
}
