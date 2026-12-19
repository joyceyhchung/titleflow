// Component to collect and validate order information
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { ReactiveFormsModule, NonNullableFormBuilder, Validators, ValidatorFn } from '@angular/forms';
import { CreateOrderRequest, PropertyType } from '../../../core/models/order.model';

// Group-level ValidatorFn: inspect two controls together. A commercial parcel must
// be a string containing non-whitespace text. Return an error object or null when valid.
export const commercialParcelValidator: ValidatorFn = control => {
  // Treat values as unknown because Angular's generic validator receives an AbstractControl.
  const type: unknown = control.get('propertyType')?.value;
  const parcel: unknown = control.get('parcelNumber')?.value;
  // Short-circuit: residential orders do not need a parcel; trim rejects spaces only.
  return type === 'commercial' && (typeof parcel !== 'string' || !parcel.trim())
    ? { parcelRequired: true } : null;
};

// Field-level validator: required alone does not reject whitespace-only strings.
// Return a named validation error if trim leaves an empty string.
export const nonBlankValidator: ValidatorFn = control =>
  typeof control.value === 'string' && !control.value.trim() ? { blank: true } : null;

// Presentational form using typed Reactive Forms. It validates and emits a request,
// but never injects the API or decides how the parent stores data.
@Component({
  selector: 'app-order-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './order-form.component.html',
  styleUrl: './order-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class OrderFormComponent {
  // NonNullableFormBuilder keeps string controls typed as strings rather than string | null.
  private readonly fb = inject(NonNullableFormBuilder);
  // Parent passes the mutation state so duplicate submissions can be prevented.
  @Input() saving = false;
  // Emit only validated, typed requests; the dashboard is responsible for persistence.
  @Output() orderCreated = new EventEmitter<CreateOrderRequest>();
  // Notify the parent when the user cancels, without changing shared state.
  @Output() cancelled = new EventEmitter<void>();

  // Define the typed form and per-field validators. Add the commercial parcel rule to
  // the whole group so it re-evaluates when either property type or parcel changes.
  readonly form = this.fb.group({
    address: ['', [Validators.required, nonBlankValidator, Validators.maxLength(200)]],
    state: ['', Validators.required],
    county: ['', [Validators.required, nonBlankValidator]],
    // Use a text field and a five-digit pattern so leading zeroes are preserved.
    zipCode: ['', [Validators.required, Validators.pattern(/^\d{5}$/)]],
    // Explicit union type restricts accepted TypeScript property type values.
    propertyType: this.fb.control<PropertyType>('residential', Validators.required),
    parcelNumber: ['']
  }, { validators: commercialParcelValidator });

  // Called by ngSubmit. Ignore duplicate writes, reveal validation errors, normalize
  // input values, then emit a request for the parent to save.
  submit(): void {
    // Guard here as well as disabling the button; avoid double submission.
    if (this.saving) return;
    // Touch every control so the template reveals missing or invalid fields; do not emit.
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    // Get the full typed form shape (including any disabled controls).
    const value = this.form.getRawValue();
    // Trim human-entered fields and omit the commercial parcel value for residential orders.
    // The form remains mounted until the dashboard confirms success.
    this.orderCreated.emit({
      ...value,
      address: value.address.trim(),
      county: value.county.trim(),
      parcelNumber: value.propertyType === 'commercial' ? value.parcelNumber.trim() : ''
    });
  }
}
