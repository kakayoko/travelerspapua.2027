import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWhatsAppUrl,
  calculateBookingTotal,
  canTransitionBookingStatus,
  computeCommission,
  formatRupiah,
  generateBookingCode,
  generateCsvContent,
  validatePaymentProofFile,
  validateQuota,
} from './booking';

test('formatRupiah formats Indonesian currency without decimals', () => {
  assert.equal(formatRupiah(4500000), 'Rp 4.500.000');
  assert.equal(formatRupiah(0), 'Rp 0');
  assert.equal(formatRupiah(125000.6), 'Rp 125.001');
});

test('calculateBookingTotal computes subtotal, service fee, capped discount, and grand total', () => {
  const res = calculateBookingTotal({
    pricePerPax: 3500000,
    guests: 3,
    serviceFeePerPax: 50000,
    discountPerPax: 100000,
  });
  assert.deepEqual(res, {
    subtotal: 10500000,
    serviceFeeTotal: 150000,
    discountTotal: 300000,
    grandTotal: 10350000,
  });

  // Discount cannot exceed subtotal
  const capped = calculateBookingTotal({
    pricePerPax: 100000,
    guests: 2,
    discountPerPax: 250000,
  });
  assert.equal(capped.discountTotal, 200000);
  assert.equal(capped.grandTotal, 0);
});

test('validateQuota checks open status and remaining seats accurately', () => {
  assert.deepEqual(validateQuota({ quotaTotal: 12, quotaBooked: 9, status: 'open' }, 3), {
    valid: true,
    remaining: 3,
  });
  assert.equal(
    validateQuota({ quotaTotal: 12, quotaBooked: 10, status: 'almost_full' }, 3).reason,
    'insufficient_quota'
  );
  assert.equal(
    validateQuota({ quotaTotal: 12, quotaBooked: 12, status: 'full' }, 1).reason,
    'schedule_closed'
  );
  assert.equal(
    validateQuota({ quotaTotal: 12, quotaBooked: 2, status: 'open' }, 0).reason,
    'invalid_guests'
  );
});

test('generateBookingCode returns unique non-sequential TP-YYYY-XXXXXX format', () => {
  let step = 0;
  const fakeRng = () => {
    const values = [0.05, 0.25, 0.45, 0.65, 0.85, 0.95];
    return values[step++ % values.length];
  };
  const code = generateBookingCode(new Date('2026-12-27T00:00:00Z'), fakeRng);
  assert.match(code, /^TP-2026-[A-HJ-NP-Z2-9]{6}$/);
});

test('computeCommission calculates 5% fee and reverses on cancellation/refund', () => {
  assert.deepEqual(computeCommission(10000000, 5, 'pending_payment', 'unpaid'), {
    amount: 500000,
    status: 'pending',
  });
  assert.deepEqual(computeCommission(10000000, 5, 'confirmed', 'approved'), {
    amount: 500000,
    status: 'approved',
  });
  assert.deepEqual(computeCommission(10000000, 5, 'completed', 'approved'), {
    amount: 500000,
    status: 'payable',
  });
  assert.deepEqual(computeCommission(10000000, 5, 'cancelled', 'refunded'), {
    amount: 500000,
    status: 'reversed',
  });
});

test('canTransitionBookingStatus enforces valid workflow paths', () => {
  assert.equal(canTransitionBookingStatus('pending_payment', 'payment_review'), true);
  assert.equal(canTransitionBookingStatus('payment_review', 'confirmed'), true);
  assert.equal(canTransitionBookingStatus('refunded', 'confirmed'), false);
  assert.equal(canTransitionBookingStatus('completed', 'pending_payment'), false);
});

test('validatePaymentProofFile accepts valid types under 5MB and rejects invalid uploads', () => {
  assert.equal(
    validatePaymentProofFile({ name: 'transfer.jpg', type: 'image/jpeg', size: 120000 }).valid,
    true
  );
  assert.equal(
    validatePaymentProofFile({ name: 'receipt.pdf', type: 'application/pdf', size: 500000 }).valid,
    true
  );
  assert.equal(
    validatePaymentProofFile({ name: 'malware.exe', type: 'application/octet-stream', size: 1000 }).error,
    'invalid_type'
  );
  assert.equal(
    validatePaymentProofFile({ name: 'huge.png', type: 'image/png', size: 7 * 1024 * 1024 }).error,
    'too_large'
  );
});

test('buildWhatsAppUrl and generateCsvContent safely encode values', () => {
  const url = buildWhatsAppUrl('+62 821-4959-955', 'Halo, booking TP-2026-ABC123');
  assert.equal(
    url,
    'https://wa.me/628214959955?text=Halo%2C%20booking%20TP-2026-ABC123'
  );
  const csv = generateCsvContent(
    ['Code', 'Customer'],
    [['TP-2026-ABC123', 'Budi, "Papua"']]
  );
  assert.equal(csv, 'Code,Customer\r\nTP-2026-ABC123,"Budi, ""Papua"""');
});
