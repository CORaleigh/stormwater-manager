import { Component, EventEmitter, Output, Input, OnInit, ChangeDetectionStrategy } from "@angular/core";
import {
  UntypedFormBuilder,
  Validators,
  UntypedFormControl,
} from "@angular/forms";
import { Credit } from "../credit";
import { StormwaterService } from "../stormwater.service";
@Component({
  selector: "app-credit-form",
  templateUrl: "./credit-form.component.html",
  styleUrls: ["./credit-form.component.css"],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false,
})
export class CreditFormComponent implements OnInit {
  form = this.fb.group({
    ControlledSurface: [
      null,
      Validators.compose([Validators.required, Validators.min(0)]),
    ],
    NpdesPercentage: [
      null,
      Validators.compose([
        Validators.required,
        Validators.min(0),
        Validators.max(50),
      ]),
    ],
    UpstreamPercentage: [null, Validators.required],
    OnsitePercentage: [null, Validators.required],
  });
  @Input() credit: Credit | null = null;
  @Input() mode: string = "";
  @Output() submitted = new EventEmitter<Credit>();
  inceptionDate = new UntypedFormControl(new Date());
  approvalDate = new UntypedFormControl(new Date());
  oCodes: any = null;
  uCodes: any = null;
  constructor(
    private fb: UntypedFormBuilder,
    private stormwater: StormwaterService,
  ) {}
  /** Validation message for a field, once it has been touched. */
  errorFor(name: string): string | undefined {
    const control = this.form.get(name);
    if (!control || !control.invalid || !(control.touched || control.dirty)) {
      return undefined;
    }
    const labels: Record<string, string> = {
      ControlledSurface: "Controlled Surface",
      NpdesPercentage: "NPDES Percentage",
      UpstreamPercentage: "Upstream Percentage",
      OnsitePercentage: "Onsite Percentage",
    };
    const label = labels[name] ?? name;
    if (control.hasError("required")) {
      return `${label} is required`;
    }
    if (control.hasError("min")) {
      return `${label} cannot be less than 0`;
    }
    if (control.hasError("max")) {
      return `${label} cannot exceed 50`;
    }
    return undefined;
  }
  ngOnInit() {
    if (this.credit && this.form) {
      this.oCodes = this.stormwater.getDomain(4, "OnsitePercentage");
      this.uCodes = this.stormwater.getDomain(4, "UpstreamPercentage");
      this.form
        .get("ControlledSurface")
        ?.setValue(this.credit.ControlledSurface);
      this.form
        .get("NpdesPercentage")
        ?.setValue(this.credit.NpdesPercentage * 100);
      this.form
        .get("UpstreamPercentage")
        ?.setValue(this.credit.UpstreamPercentage);
      this.form.get("OnsitePercentage")?.setValue(this.credit.OnsitePercentage);
      this.approvalDate.setValue(new Date(this.credit.ApprovalDate));
      this.inceptionDate.setValue(new Date(this.credit.InceptionDate));
    }
  }
  onSubmit() {
    if (this.credit) {
      this.credit.ControlledSurface = this.form.get("ControlledSurface")?.value;
      this.credit.NpdesPercentage =
        this.form.get("NpdesPercentage")?.value / 100;
      this.credit.UpstreamPercentage =
        this.form.get("UpstreamPercentage")?.value;
      this.credit.OnsitePercentage = this.form.get("OnsitePercentage")?.value;
      this.credit.ApprovalDate = this.approvalDate.value?.getTime();
      this.credit.InceptionDate = this.inceptionDate.value?.getTime();
      this.submitted.emit(this.credit);
    }
  }
}
