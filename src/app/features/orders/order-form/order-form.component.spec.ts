import { FormControl, FormGroup } from '@angular/forms';
import { commercialParcelValidator, nonBlankValidator } from './order-form.component';

// Test validators directly without rendering the form, isolating the business rule.
describe('commercialParcelValidator', () => {
  // Build a minimal group containing the two fields the cross-field validator reads.
  const createForm = (propertyType: string, parcelNumber: string) =>
    new FormGroup({
      propertyType: new FormControl(propertyType),
      parcelNumber: new FormControl(parcelNumber)
    }, { validators: commercialParcelValidator });

  // Missing parcel is invalid only for commercial orders.
  it('requires a parcel number for commercial orders', () => {
    expect(createForm('commercial', '').hasError('parcelRequired')).toBe(true);
  });
  // Whitespace cannot satisfy the commercial requirement.
  it('rejects whitespace-only parcel numbers', () => {
    expect(createForm('commercial', '   ').hasError('parcelRequired')).toBe(true);
  });
  // A residential order may leave parcel blank.
  it('allows residential orders without a parcel', () => {
    expect(createForm('residential', '').valid).toBe(true);
  });
  // A nonblank parcel satisfies the commercial rule.
  it('accepts a commercial order with a parcel number', () => {
    expect(createForm('commercial', 'ABC-123').valid).toBe(true);
  });
  // The standalone field validator rejects spaces-only input.
  it('rejects whitespace-only text fields', () => {
    expect(nonBlankValidator(new FormControl('   '))).toEqual({ blank: true });
  });
});
