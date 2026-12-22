import { Component, OnInit, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { Account } from '../account';
import { StormwaterService } from '../stormwater.service';
import { Parcel } from '../parcel';
import { DialogService } from "../dialog/dialog.service";
import { Feature } from '../feature';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-accounts',
    templateUrl: './accounts.component.html',
    styleUrls: ['./accounts.component.css'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})
export class AccountsComponent implements OnInit, OnDestroy {

  constructor(private stormwater:StormwaterService, public dialog: DialogService) { }
  account:Account | null = null;
  accounts:Account[] = [];
  parcel:Parcel | null = null;

  /** iMAPS link for the property's PIN (parcel PIN, else the account's PIN). */
  get imapsUrl(): string | null {
    const pin = this.parcel?.PinNumber || this.account?.PinNumber;
    return pin ? 'https://maps.raleighnc.gov/imaps?pin=' + encodeURIComponent(pin) : null;
  }
  selectedAccount:Account | null = null;
  accountSubscription: Subscription | null = null;
  parcelSubscription: Subscription | null = null;

  ngOnInit() {
    this.accountSubscription = this.stormwater.account.subscribe(account => {
      if (account) {
        this.accounts = this.stormwater.accounts.getValue();
        this.account = account;
        this.selectedAccount = this.accounts[0];
      }

    });
    this.parcelSubscription = this.stormwater.parcel.subscribe(parcel => {
      
      this.parcel = parcel;
    });
  }

  ngOnDestroy() {
    if (this.accountSubscription) {
      this.accountSubscription.unsubscribe();
      this.accountSubscription = null;

    }
    if (this.parcelSubscription) {
      this.parcelSubscription.unsubscribe();
      this.parcelSubscription = null;

    }  
  }

  getDomain(code: any, field: any, id: any):string {
    
    return this.stormwater.checkDomain(id, field, null, code);
  }

  statusChanged(event: Event) {
    const select = event.target as HTMLElement & { selectedOption?: { value: Account } };
    const account = select.selectedOption?.value ?? null;
    this.selectedAccount = account;
    this.stormwater.account.next(account);
  }

  update() {
    let ref = this.dialog.open({data: {title: 'Update Account'}});
    ref.afterClosed().subscribe((account:Account) => {
      if (account) {        
        this.stormwater.applyEdits(2, undefined, [new Feature(account)], undefined).subscribe(result => {
          if (result.updateResults.length > 0) {
            if (result.updateResults[0].success) {
              this.stormwater.account.next(account);
              this.stormwater.accountListSelected.next(account);
            }
          }
        });
      }
    });
  }

  sendToCCB() {
    if (!this.account) return;
    this.account.CCBUpdateFlag = 'Y';
    this.stormwater.applyEdits(2, undefined, [new Feature(this.account)], undefined).subscribe(result => {
      if (result.updateResults.length > 0) {
        if (result.updateResults[0].success) {
          this.stormwater.account.next(this.account);
        }
      }
    });
  }
}
