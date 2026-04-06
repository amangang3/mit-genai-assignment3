export function addItem(items, name, value, quantity = 1, waist = null, length = null) {
  if (quantity <= 0) return items;

  const exists = items.some(
    (item) => item.name.toLowerCase() === name.toLowerCase()
  );

  if (exists) {
    return items.map((item) =>
      item.name.toLowerCase() === name.toLowerCase()
        ? { ...item, quantity: item.quantity + quantity }
        : item
    );
  }

  const newItem = { name, value, quantity };
  if (waist  !== null) newItem.waist  = waist;
  if (length !== null) newItem.length = length;
  return [...items, newItem];
}

export function removeItem(items, name) {
  return items.filter(
    (item) => item.name.toLowerCase() !== name.toLowerCase()
  );
}

export function updateQuantity(items, name, quantity) {
  if (quantity <= 0) return removeItem(items, name);
  const exists = items.some(
    (item) => item.name.toLowerCase() === name.toLowerCase()
  );
  if (!exists) return items;
  return items.map((item) =>
    item.name.toLowerCase() === name.toLowerCase()
      ? { ...item, quantity }
      : item
  );
}

export function getTotal(items) {
  return items.reduce((sum, item) => sum + item.value * item.quantity, 0);
}

export function getItemCount(items) {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

export function findItem(items, name) {
  return (
    items.find((item) => item.name.toLowerCase() === name.toLowerCase()) || null
  );
}

// Shipping estimates by zip prefix (developer-provided values)
const SHIPPING_ZONES = [
  { min: 0,   max: 199, days: '1–2', region: 'Northeast'              },
  { min: 200, max: 399, days: '2–3', region: 'Mid-Atlantic/Southeast' },
  { min: 400, max: 599, days: '2–3', region: 'Midwest'                },
  { min: 600, max: 699, days: '3–4', region: 'Central'                },
  { min: 700, max: 799, days: '3–4', region: 'South'                  },
  { min: 800, max: 899, days: '4–5', region: 'Mountain'               },
  { min: 900, max: 999, days: '5–7', region: 'West Coast'             },
]

export function getShippingEstimate(zip) {
  if (!zip || !/^\d{5}$/.test(String(zip).trim())) return null
  const prefix = parseInt(String(zip).trim().slice(0, 3), 10)
  const zone = SHIPPING_ZONES.find(z => prefix >= z.min && prefix <= z.max)
  return zone ? { days: zone.days, region: zone.region } : null
}

export const BELT_NAME = 'Leather Belt'
const LIGHT_WASH_KEYWORD = 'light wash'

export function applyPromotions(cart) {
  const lightWashQty = cart
    .filter(item => item.name.toLowerCase().includes(LIGHT_WASH_KEYWORD))
    .reduce((sum, item) => sum + item.quantity, 0)

  const hasBelt = cart.some(item => item.name.toLowerCase() === BELT_NAME.toLowerCase())

  if (lightWashQty >= 2 && !hasBelt) {
    return addItem(cart, BELT_NAME, 0)
  }
  if (lightWashQty < 2 && hasBelt) {
    return removeItem(cart, BELT_NAME)
  }
  return cart
}
