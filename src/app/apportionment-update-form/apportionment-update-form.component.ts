import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from "@angular/core";
import {
  UntypedFormBuilder,
  Validators,
  UntypedFormControl,
} from "@angular/forms";
import { Apportionment } from "../apportionment";
import { Account } from "../account";
import { BillingService } from "../billing-service";
import { StormwaterService } from "../stormwater.service";
@Component({
  selector: "app-apportionment-update-form",
  templateUrl: "./apportionment-update-form.component.html",
  styleUrls: ["./apportionment-update-form.component.css"],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class ApportionmentUpdateFormComponent {
  expirationDate = new UntypedFormControl(new Date());
  private _account: Account | null = null;
  private _apportionment: Apportionment | null = null;

  types = ["ST", "WA", "WW", "WM", "WA", "WR"];
  count = 0;

  @Input() ccbAccount: any;
  @Input() mode: string = "";
  private currentStep: number | null = null;
  /** The apportionment dialog's current step. Resets the form when the step changes. */
  @Input()
  set step(step: number) {
    const changed = this.currentStep !== null && this.currentStep !== step;
    this.currentStep = step;
    if (!changed) return;
    let account = this.stormwater.account.getValue();
    if (!account) return;
    this.setRemainingPercent(account, null);
    if (!this._apportionment) {
      this.form.get("PercentApportioned")?.setValue(0);
      this.expirationDate.setValue(yearsFromNow(10));
    }
  }

  @Input("apportionment")
  set apportionment(apportionment: Apportionment | null) {
    this._apportionment = apportionment;
    if (apportionment) {
      this.form
        .get("PercentApportioned")
        ?.setValue(apportionment.PercentApportioned * 100);
      this.expirationDate.setValue(new Date(apportionment.ExpirationDate));
      this.getBilling(apportionment.PremiseId, this.types[this.count]);
      const account = this.stormwater.account.getValue();
      if (account) {
        this.setRemainingPercent(account, apportionment);
      }
    }
  }
  @Input("account")
  set account(account: Account | null) {
    this._account = account;
    if (account?.ApportionmentCode === "EQUAL") {
      this.form.get("PercentApportioned")?.disable();
    } else {
      this.form.get("PercentApportioned")?.enable();
    }
  }
  @Output() ccbAccountSelected = new EventEmitter<any>();
  @Output() submitted = new EventEmitter<Apportionment>();
  @Output() deleted = new EventEmitter<Apportionment>();

  form = this.fb.group({
    PercentApportioned: [
      null,
      Validators.compose([
        Validators.required,
        Validators.min(0),
        Validators.max(100),
      ]),
    ],
    ExpirationDate: [null, null],
  });

  constructor(
    private fb: UntypedFormBuilder,
    private billing: BillingService,
    private stormwater: StormwaterService,
  ) {}

  getBilling(premiseId: string, type: string) {
    if (this.count < this.types.length) {
      this.billing.getBillingInfo(premiseId, type).subscribe((data) => {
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

  setRemainingPercent(account: Account, apportionment: Apportionment | null) {
    if (account.ApportionmentCode === "WEIGHTED") {
      let apportionments: Apportionment[] | null =
        this.stormwater.apportionments.getValue();
      let remaining = 100;
      apportionments?.forEach((a) => {
        if (apportionment) {
          if (a.OBJECTID != apportionment.OBJECTID) {
            remaining -= a.PercentApportioned * 100;
          }
        } else {
          remaining -= a.PercentApportioned * 100;
        }
      });
      this.form
        .get("PercentApportioned")
        ?.setValidators(Validators.max(remaining));
    }
  }

  checkInvalid() {
    return (
      this.expirationDate.invalid ||
      this.form.get("PercentApportioned")?.invalid
    );
  }
  onSubmit() {
    if (this.mode === "add") {
      this._apportionment = new Apportionment();
      if (this._account) {
        this._apportionment.AccountId = this._account.AccountId;
      }

      this._apportionment.Address = this.ccbAccount.address;
      if (this.ccbAccount.csaId === "NONE") {
        this.ccbAccount.csaId = null;
      }
      //this._apportionment.CsaId = this.ccbAccount.csaId;
      this._apportionment.ApprovalDate = Date.now();
      this._apportionment.ExpirationDate = yearsFromNow(10).getTime();
      this._apportionment.PremiseId = this.ccbAccount.premiseId.toString();
    }
    if (
      this._apportionment &&
      this._account &&
      this._account.ApportionmentCode === "WEIGHTED"
    ) {
      this._apportionment.PercentApportioned =
        this.form.get("PercentApportioned")?.value / 100;
    } else if (
      this._apportionment &&
      this._account?.ApportionmentCode === "EQUAL"
    ) {
      this._apportionment.PercentApportioned =
        100 / this._account.ApportionmentUnits / 100;
    }
    if (this._apportionment) {
      this.submitted.emit(this._apportionment);
    }
  }
  delete() {
    if (this._apportionment) {
      this.deleted.emit(this._apportionment);
    }
  }
}

function yearsFromNow(years: number): Date {
  const date = new Date();
  date.setFullYear(date.getFullYear() + years);
  return date;
}
