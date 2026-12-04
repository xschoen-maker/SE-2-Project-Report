const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'access-policy.js'), 'utf8'), context);
const { canView, canAct, home } = context.window.WarehouseAccess;

const forbidden = {
  'office clerk': ['receiving-scan', 'put-away-scan', 'picking-scan', 'shipping-scan', 'load-scan', 'driver-menu', 'shop', 'worker-accounts'],
  driver: ['office-menu', 'floor-menu', 'customers', 'dispatch', 'receiving-scan', 'put-away-scan', 'picking-scan', 'shipping-scan', 'shop', 'cart-and-orders'],
  picker: ['office-menu', 'driver-menu', 'receiving-scan', 'put-away-scan', 'shipping-scan', 'shop'],
  customer: ['office-menu', 'floor-menu', 'driver-menu', 'inventory', 'customers', 'manifest'],
  manager: ['shop', 'cart-and-orders', 'my-orders', 'my-order', 'order-book'],
};
let checks = 0;
for (const [role, screens] of Object.entries(forbidden)) {
  for (const screen of screens) {
    assert.equal(canView(role, screen), false, `${role} must not view ${screen}`);
    assert.equal(canAct(role, screen, 'Save'), false, `${role} must not act on ${screen}`);
    checks += 2;
  }
}
for (const [role, screen] of [['office clerk', 'customer-orders'], ['driver', 'manifest'], ['driver', 'load-scan'], ['picker', 'picking-scan'], ['receiving worker', 'receiving-scan'], ['put-away worker', 'put-away-scan'], ['shipping clerk', 'shipping-scan'], ['customer', 'shop'], ['manager', 'worker-accounts']]) {
  assert.equal(canView(role, screen), true, `${role} must view ${screen}`);
  checks++;
}
for (const [role, screen, action] of [['office clerk', 'customers', 'Approve online access'], ['office clerk', 'automatic-orders', 'Run now'], ['shipping clerk', 'shipping-scan', 'Approve partial shipment'], ['picker', 'inventory', 'Save correction'], ['driver', 'delivery-confirmation', 'Save correction']]) {
  assert.equal(canView(role, screen), true);
  assert.equal(canAct(role, screen, action), false);
  checks += 2;
}
assert.equal(canAct('manager', 'shipping-scan', 'Approve partial shipment'), true);
assert.equal(canAct('driver', 'load-scan', 'Confirm loaded'), true);
assert.equal(canView('', 'manifest'), false);
assert.equal(canView('', 'sign-in'), true);
assert.equal(canView('unknown role', 'office-menu'), false);
assert.equal(home('driver'), 'driver-menu');
assert.equal(home('picker'), 'floor-menu');
console.log(`Passed ${checks + 7} role, action, sign-out, and home-route assertions.`);
