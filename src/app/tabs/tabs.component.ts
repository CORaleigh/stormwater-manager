import { Component, OnInit, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import '@esri/calcite-components/components/calcite-tabs';
import '@esri/calcite-components/components/calcite-tab-nav';
import '@esri/calcite-components/components/calcite-tab-title';
import '@esri/calcite-components/components/calcite-tab';
import { StormwaterService } from '../stormwater.service';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-tabs',
    templateUrl: './tabs.component.html',
    styleUrls: ['./tabs.component.css'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class TabsComponent implements OnInit, OnDestroy {
  constructor(private stormwater:StormwaterService) {}
  selectedIndex:number= 0;
  accountSubscription:Subscription | null = null;
  accountListSubscription:Subscription | null = null;
  ngOnInit() {
    this.accountSubscription = this.stormwater.account.subscribe(account => {
      if (account) {
        this.selectedIndex = 0;
      }
    });
    this.accountListSubscription = this.stormwater.accountList.subscribe(result => {
      if (result) {
        if (result.length > 0) {
          this.selectedIndex = 1;
        }
      }
    })
  }
  ngOnDestroy() {
    if (this.accountSubscription) {
      this.accountSubscription.unsubscribe();
      this.accountSubscription = null;
    }
    if (this.accountListSubscription) {
      this.accountListSubscription.unsubscribe();
      this.accountListSubscription = null;

    }
  }
}
