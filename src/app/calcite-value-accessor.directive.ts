import { Directive, ElementRef, HostListener, forwardRef } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/**
 * Connects Calcite form components to Angular forms (formControlName,
 * formControl and ngModel), which they don't support on their own.
 *
 * The model is updated on each Calcite input/change event, so handlers bound
 * to those same events in a template already see the new form value.
 * calcite-select reports the selected calcite-option's value (any type). Bind
 * [selected] on the options too when the value can be set before they render.
 * calcite-input-number values are converted to numbers (empty -> null).
 * calcite-input-date-picker values are Date objects (local midnight, or null);
 * writeValue also accepts epoch milliseconds, date strings and moment objects.
 */
@Directive({
  selector: `
    calcite-select[formControlName], calcite-select[formControl], calcite-select[ngModel],
    calcite-input[formControlName], calcite-input[formControl], calcite-input[ngModel],
    calcite-input-text[formControlName], calcite-input-text[formControl], calcite-input-text[ngModel],
    calcite-input-number[formControlName], calcite-input-number[formControl], calcite-input-number[ngModel],
    calcite-text-area[formControlName], calcite-text-area[formControl], calcite-text-area[ngModel],
    calcite-input-date-picker[formControlName], calcite-input-date-picker[formControl], calcite-input-date-picker[ngModel]
  `,
  standalone: true,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CalciteValueAccessorDirective),
      multi: true,
    },
  ],
})
export class CalciteValueAccessorDirective implements ControlValueAccessor {
  private onChange: (value: unknown) => void = () => {};
  private onTouched: () => void = () => {};

  constructor(private el: ElementRef<HTMLElement & { value: any; disabled: boolean }>) {}

  private get tag(): string {
    return this.el.nativeElement.tagName.toLowerCase();
  }

  writeValue(value: unknown): void {
    if (this.tag === 'calcite-input-date-picker') {
      this.el.nativeElement.value = toIsoDate(value);
      return;
    }
    this.el.nativeElement.value = value === null || value === undefined ? '' : String(value);
  }

  registerOnChange(fn: (value: unknown) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.el.nativeElement.disabled = isDisabled;
  }

  @HostListener('calciteSelectChange')
  @HostListener('calciteInputInput')
  @HostListener('calciteInputTextInput')
  @HostListener('calciteInputNumberInput')
  @HostListener('calciteTextAreaInput')
  handleInput(): void {
    const raw = this.el.nativeElement.value;
    if (this.tag === 'calcite-select') {
      // Use the option's own value so number codes stay numbers.
      const option = (this.el.nativeElement as unknown as { selectedOption?: { value: unknown } }).selectedOption;
      this.onChange(option ? option.value : raw);
    } else if (this.tag === 'calcite-input-number') {
      this.onChange(raw === '' || raw === null || raw === undefined ? null : Number(raw));
    } else {
      this.onChange(raw);
    }
  }

  @HostListener('calciteInputDatePickerChange')
  handleDateChange(): void {
    const date = (this.el.nativeElement as unknown as { valueAsDate?: Date | Date[] }).valueAsDate;
    this.onChange(date instanceof Date ? date : null);
  }

  @HostListener('focusout')
  handleBlur(): void {
    this.onTouched();
  }
}

/** Formats a date-like value as the YYYY-MM-DD string calcite-input-date-picker expects. */
function toIsoDate(value: unknown): string {
  if (value === null || value === undefined || value === '') {
    return '';
  }
  let date: Date;
  if (value instanceof Date) {
    date = value;
  } else if (typeof (value as { toDate?: unknown }).toDate === 'function') {
    date = (value as { toDate: () => Date }).toDate(); // moment
  } else {
    date = new Date(value as string | number);
  }
  if (isNaN(date.getTime())) {
    return '';
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
