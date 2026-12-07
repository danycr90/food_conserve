// Unit-of-measure options shared by the Scan forms and the Edit Details
// picker. The volume units (gallon, liter, qt, fl oz, pint) are non-weight,
// so receipt fan-out treats them as per-unit items — same as 'units'
// (see services/receiptReview.ts).
export const UNIT_OPTIONS = [
  'lbs',
  'oz',
  'kg',
  'units',
  'ml',
  'cups',
  'gallon',
  'liter',
  'qt',
  'fl oz',
  'pint',
];
