import {
  Component,
  OnInit,
  Output,
  Input,
  EventEmitter,
  ChangeDetectionStrategy,
} from "@angular/core";
import { Subscription } from "rxjs";
import { BillingService } from "../billing-service";
import { Apportionment } from "../apportionment";
import { Account } from "../account";

import { StormwaterService } from "../stormwater.service";
export interface SearchResult {
  value: string;
  premiseId: string;
  address: string;
}
export interface SearchGroup {
  type: string;
  values: SearchResult[];
}
@Component({
  selector: "app-apportionment-search",
  templateUrl: "./apportionment-search.component.html",
  styleUrls: ["./apportionment-search.component.css"],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class ApportionmentSearchComponent implements OnInit {
  constructor(
    private billing: BillingService,
    private stormwater: StormwaterService,
  ) {}
  searchGroups: SearchGroup[] = [
    { type: "Addresses", values: [] },
    { type: "Accounts", values: [] },
    { type: "Premise IDs", values: [] },
  ];
  addressChanges: Subscription | null = null;
  accountChanges: Subscription | null = null;
  premiseChanges: Subscription | null = null;
  apportionment: Apportionment | null = null;
  @Input() account: Account | null = null;
  @Output() ccbAccountSelected: EventEmitter<any> = new EventEmitter();
  ccbAccount: any;
  selectedValue: string = "";
  types = ["ST", "WA", "WW", "WM", "WA", "WR"];
  count = 0;
  minSearchLength = 5;
  ngOnInit() {}

  searching = false;

  getBilling(premiseId: string, type: string) {
    if (this.count < this.types.length) {
      this.billing
        .getBillingInfo(premiseId, type)
        .subscribe((data) => {
          console.log(data);
          if (data?.results?.length > 0) {
            this.ccbAccount = data.results[0];
            this.ccbAccountSelected.emit(this.ccbAccount);
            this.count = 0;
          } else {
            this.count += 1;
            this.getBilling(premiseId, this.types[this.count]);
          }
        });
    } else {
      this.count = 0;
    }
  }

  /** Autocomplete item values are "<group index>:<item index>". */
  accountSelected(event: Event) {
    const value = (event.target as HTMLElement & { value?: string }).value ?? "";
    const [g, i] = value.split(":").map(Number);
    const item = this.searchGroups[g]?.values[i];
    if (!item) return;
    this.selectedValue = item.value;
    this.count = 0;
    this.getBilling(item.premiseId, this.types[this.count]);
  }
  inputChanged(event: Event) {
    const text: string =
      (event.target as HTMLElement & { inputValue?: string }).inputValue ?? "";
    if (this.addressChanges) {
      this.addressChanges.unsubscribe();
    }
    if (this.accountChanges) {
      this.accountChanges.unsubscribe();
    }
    if (this.premiseChanges) {
      this.premiseChanges.unsubscribe();
    }
    this.searchGroups[0].values = [];
    this.searchGroups[1].values = [];
    this.searchGroups[2].values = [];
    if (text.trim().length < this.minSearchLength) {
      this.searching = false;
      return;
    }
    this.searching = true;
    this.addressChanges = this.billing
      .searchCcbAccounts("address", text)
      .subscribe((result) => {
        if (result.results) {
          result.results.forEach((r: any) => {
            this.searchGroups[0].values.push({
              value: r.address,
              premiseId: r.premiseId,
              address: r.address,
            });
          });
        }
        this.accountChanges = this.billing
          .searchCcbAccounts("account", text)
          .subscribe((result) => {
            if (result.results) {
              result.results.forEach((r: any) => {
                if (r.premiseId.length) {
                        this.searchGroups[1].values.push({
                    value: r.accountId,
                    premiseId: r.premiseId,
                    address: r.address,
                  });
                }
              });
            }

            this.premiseChanges = this.billing
              .searchCcbAccounts("premise", text)
              .subscribe((result) => {
                if (result.results) {
                  result.results.forEach((r: any) => {
                            this.searchGroups[2].values.push({
                      value: r.premiseId,
                      premiseId: r.premiseId,
                      address: r.address,
                    });
                  });
                }
                this.searching = false;
              });
          });
      });
  }
}
