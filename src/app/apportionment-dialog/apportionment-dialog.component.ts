import {
  Component,
  OnInit,
  ViewChild,
  Input,
  Output,
  EventEmitter,
  OnDestroy,
  ChangeDetectionStrategy
} from "@angular/core";
import { StormwaterService } from "../stormwater.service";
import { Account } from "../account";
import { MatStepper } from "@angular/material/stepper";
import { Feature } from "../feature";
import { Apportionment } from "../apportionment";
import { Subscription } from "rxjs";

@Component({
  selector: "app-apportionment-dialog",
  templateUrl: "./apportionment-dialog.component.html",
  styleUrls: ["./apportionment-dialog.component.css"],
  providers: [{ provide: MatStepper, useValue: undefined }],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class ApportionmentDialogComponent implements OnInit, OnDestroy {
  constructor(private stormwater: StormwaterService) {}
  apportionments: Apportionment[] = [];
  remainingPercent: number = 1;
  accountSubscription: Subscription | null = null;
  apportionmentsSubscription: Subscription | null = null;

  ngOnInit() {
    this.accountSubscription = this.stormwater.account.subscribe((account) => {
      this.account = account;
    });
    this.apportionmentsSubscription = this.stormwater.apportionments.subscribe(
      (apportionments) => {
        this.apportionments = apportionments ?? [];
      },
    );
  }
  ngOnDestroy() {
    if (this.accountSubscription) {
      this.accountSubscription.unsubscribe();
      this.accountSubscription = null;
    }
    if (this.apportionmentsSubscription) {
      this.apportionmentsSubscription.unsubscribe();
      this.apportionmentsSubscription = null;
    }
  }
  account: Account | null = null;
  ccbAccount: any;
  @ViewChild("stepper") stepper: MatStepper | null = null;
  @Input() mode: string = "";
  @Input() apportionment: Apportionment | null = null;
  @Output() close: EventEmitter<any> = new EventEmitter();
  ccbAccountSelected(ccbAccount: any) {
    this.ccbAccount = ccbAccount;
    this.goToNextStep();
  }

  goToNextStep() {
    //this.stepper.next()
    window.setTimeout(() => {
      this.stepper?.next();
    }, 100);
  }

  submitted(apportionment: Apportionment | null) {
    let updates = [];

    this.apportionment = apportionment;
    if (!this.apportionment || !this.account) return;
    this.apportionment.Impervious = Math.round(
      (this.account.BillableImpervious ?? 0) * this.apportionment.PercentApportioned,
    );
    //apportionment.Sfeu = this.account.Sfeu * apportionment.PercentApportioned;
    if (this.account.ApportionmentCode === "EQUAL") {
      this.apportionments.forEach((apportionment) => {
        if (!this.account) return;
        apportionment.PercentApportioned =
          100 / this.account.ApportionmentUnits / 100;
        apportionment.Impervious = Math.round(
          (this.account.BillableImpervious ?? 0) * apportionment.PercentApportioned,
        );
        //apportionment.Sfeu = this.account.Sfeu * apportionment.PercentApportioned;
        updates.push(new Feature(apportionment));
      });
    }

    let adds = [];
    if (this.mode === "add") {
      adds.push(new Feature(this.apportionment));
      //this.apportionments.push(this.apportionment);
    } else if (this.mode === "update") {
      updates.push(new Feature(this.apportionment));
    }
    this.stormwater.applyEdits(5, adds, updates, []).subscribe((result) => {
      this.ccbAccount = null;
      if (!apportionment || !this.apportionment || !this.account) return;

      if (result.addResults.length > 0) {
        let oid = result.addResults[0].objectId;
        apportionment.OBJECTID = oid;
        this.apportionments.push(this.apportionment);
        this.stormwater.apportionments.next(this.apportionments);
        this.stepper?.reset();
        if (this.apportionments.length === this.account.ApportionmentUnits) {
          this.close.emit();
        }
      }
      if (result.updateResults.length > 0) {
        this.close.emit();
      }
    });
  }

  apportionmentDeleted(apportionment: Apportionment) {
    this.stormwater
      .applyEdits(5, undefined, undefined, [apportionment.OBJECTID])
      .subscribe((result) => {
        if (result.deleteResults.length > 0) {
          let oid = result.deleteResults[0].objectId;
          let apportionments: Apportionment[] = [];
          this.apportionments.forEach((a) => {
            if (a.OBJECTID != oid) {
              apportionments.push(a);
            }
          });
          this.stormwater.apportionments.next(apportionments);
          this.close.emit();
        }
      });
  }
}
