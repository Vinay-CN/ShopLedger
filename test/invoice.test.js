const { test } = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

const cases = [
  {
    name: '#1001 invoice uses mixed HSN slabs without a coupon',
    items: [
      { id: 1, name: 'Rice', price: 100, qty: 2, hsn: '1006' },
      { id: 2, name: 'Ghee', price: 300, qty: 1, hsn: '0405' }
    ],
    coupon: '',
    invoice: { subtotal: 500, discount: 0, tax: 46, cgst: 23, sgst: 23, total: 546 },
    invoiceLines: [[5, 10], [12, 36]],
    checkout: { subtotal: 500, discount: 0, tax: 46, cgst: 23, sgst: 23, total: 546 },
    checkoutLines: [[5, 10], [12, 36]]
  },
  {
    name: '#1002 invoice applies SAVE10 before GST',
    items: [
      { id: 1, name: 'Rice', price: 100, qty: 6, hsn: '1006', gstRate: 5 },
      { id: 2, name: 'Ghee', price: 400, qty: 1, hsn: '0405', gstRate: 12 }
    ],
    coupon: 'SAVE10',
    invoice: { subtotal: 1000, discount: 100, tax: 70.2, cgst: 35.1, sgst: 35.1, total: 970.2 },
    invoiceLines: [[5, 27], [12, 43.2]],
    checkout: { subtotal: 1000, discount: 100, tax: 70.2, cgst: 35.1, sgst: 35.1, total: 970.2 },
    checkoutLines: [[5, 27], [12, 43.2]]
  },
  {
    name: '#1004 invoice honors the SAVE10 cap on ₹2,240',
    items: [{ id: 1, name: 'Rice', price: 112, qty: 20, hsn: '1006' }],
    coupon: 'SAVE10',
    invoice: { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5 },
    invoiceLines: [[5, 104.5]],
    checkout: { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5 },
    checkoutLines: [[5, 104.5]]
  },
  {
    name: '#1008 invoice matches checkout for 18% GST with no coupon',
    items: [
      { id: 3, name: 'Tea', price: 120, qty: 2, hsn: '0902' },
      { id: 4, name: 'Coffee', price: 240, qty: 2, hsn: '0901', gstRate: 18 }
    ],
    coupon: '',
    invoice: { subtotal: 720, discount: 0, tax: 129.6, cgst: 64.8, sgst: 64.8, total: 849.6 },
    invoiceLines: [[18, 43.2], [18, 86.4]],
    checkout: { subtotal: 720, discount: 0, tax: 129.6, cgst: 64.8, sgst: 64.8, total: 849.6 },
    checkoutLines: [[18, 43.2], [18, 86.4]]
  }
];

function billingFigures({ subtotal, discount, tax, cgst, sgst, total }) {
  return { subtotal, discount, tax, cgst, sgst, total };
}

for (const fixture of cases) {
  test('CURRENT BEHAVIOUR: ' + fixture.name, () => {
    const { items, coupon } = fixture;
    const printed = invoice.computeInvoiceFigures({ items, coupon });
    const billed = pricing.computeTotals(items, coupon);

    assert.deepEqual(billingFigures(printed), fixture.invoice, 'invoice totals');
    assert.deepEqual(
      printed.rows.map(({ gstPercent, lineTax }) => [gstPercent, lineTax]),
      fixture.invoiceLines,
      'invoice GST per line'
    );
    assert.deepEqual(billingFigures(billed), fixture.checkout, 'checkout totals');
    assert.deepEqual(
      billed.lines.map(({ gstPercent, tax }) => [gstPercent, tax]),
      fixture.checkoutLines,
      'checkout GST per line'
    );
  });
}

test('invoice matches checkout for mixed HSN slabs with capped SAVE10', () => {
  const items = [
    { id: 1, name: 'Rice', price: 112, qty: 10, hsn: '1006' },
    { id: 2, name: 'Ghee', price: 560, qty: 2, hsn: '0405' }
  ];
  const coupon = 'SAVE10';
  const billed = pricing.computeTotals(items, coupon);
  const order = { items, coupon, ...billingFigures(billed) };
  const printed = invoice.computeInvoiceFigures(order);

  assert.equal(printed.discount, 150);
  assert.deepEqual(billingFigures(printed), billingFigures(billed));
  assert.deepEqual(
    printed.rows.map(({ gstPercent, lineTax }) => [gstPercent, lineTax]),
    billed.lines.map(({ gstPercent, tax }) => [gstPercent, tax])
  );

  // An order keeps its billed discount even if its coupon is no longer available.
  const archived = invoice.computeInvoiceFigures({ ...order, coupon: 'RETIRED' });
  assert.deepEqual(billingFigures(archived), billingFigures(printed));
  assert.deepEqual(archived.rows, printed.rows);
});
