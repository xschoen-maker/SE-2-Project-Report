// Screen permissions demonstrate the API role rules in the design prototype.
const floorRoles = ['receiving worker', 'put-away worker', 'picker', 'shipping clerk'];
const customerScreens = ['shop', 'cart-and-orders', 'my-orders', 'my-order', 'order-book'];
const floorScreens = {
  'supplier-receiving': ['receiving worker'], 'receiving-scan': ['receiving worker'],
  'put-away': ['put-away worker'], 'put-away-scan': ['put-away worker'],
  'order-picking': ['picker'], 'picking-scan': ['picker'],
  'shipping': ['shipping clerk'], 'shipping-scan': ['shipping clerk'],
  'load-scan': ['shipping clerk', 'driver'],
  'count-scan': floorRoles,
  'manifest': ['office clerk', 'shipping clerk', 'driver'],
  'delivery-confirmation': ['office clerk', 'shipping clerk', 'driver']
};
function baseScreen(id) { return id.replace(/-list$/, ''); }
function canView(role, id) {
  if (id === 'sign-in' || id === 'access-denied') return true;
  if (!role) return false;
  if (customerScreens.includes(id)) return role === 'customer';
  if (role === 'customer') return false;
  if (role === 'manager') return true;
  if (id === 'office-menu') return role === 'office clerk';
  if (id === 'floor-menu') return floorRoles.includes(role);
  if (id === 'driver-menu') return role === 'driver';
  const base = baseScreen(id);
  if (floorScreens[base]) return floorScreens[base].includes(role);
  if (base === 'worker-accounts' || base === 'management-reports') return false;
  if (base === 'inventory') return role === 'office clerk' || floorRoles.includes(role);
  if (base === 'locations') return role === 'office clerk' || floorRoles.includes(role) || role === 'maintenance worker';
  if (base === 'maintenance') return ['office clerk', 'maintenance worker'].includes(role);
  return role === 'office clerk' && ['company', 'warehouses', 'item-catalog', 'suppliers', 'supplier-items', 'customers', 'replenishment', 'purchase-orders', 'customer-orders', 'dispatch', 'automatic-orders', 'count'].includes(base);
}
function canAct(role, id, action) {
  if (!canView(role, id)) return false;
  if (id === 'sign-in') return action === 'Sign in';
  if (role === 'manager') return true;
  if (['Approve partial shipment', 'Approve online access', 'Save correction', 'Reverse receipt', 'Save budget', 'Post count', 'Save settings', 'Apply limits', 'Save schedule', 'Run now', 'Save truck'].includes(action)) return false;
  if (['automatic-orders', 'locations'].includes(baseScreen(id)) && role !== 'office clerk') return false;
  if (baseScreen(id) === 'automatic-orders') return action === 'View result';
  if (id === 'replenishment') return ['Review suggestions', 'Open purchase orders'].includes(action);
  if (baseScreen(id) === 'maintenance' && role === 'office clerk') return action === 'Report problem';
  if (baseScreen(id) === 'delivery-confirmation' && role !== 'driver') return false;
  return true;
}
function home(role) {
  if (role === 'customer') return 'shop';
  if (role === 'driver') return 'driver-menu';
  if (role === 'maintenance worker') return 'maintenance-list';
  return floorRoles.includes(role) ? 'floor-menu' : 'office-menu';
}
window.WarehouseAccess = { canView, canAct, home, floorRoles, customerScreens };
