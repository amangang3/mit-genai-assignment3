import { describe, it, expect } from 'vitest'
import {
  addItem,
  removeItem,
  updateQuantity,
  getTotal,
  getItemCount,
  findItem,
  getShippingEstimate,
  applyPromotions,
  BELT_NAME,
} from './engine'

// ─── helpers ────────────────────────────────────────────────
const lightWash = (qty = 1) => addItem([], '501 Original Fit — Light Wash', 79.5, qty)

// ─── addItem edge cases ──────────────────────────────────────
describe('addItem — edge cases', () => {
  it('does not add an item with quantity 0', () => {
    const result = addItem([], 'Jeans', 79.5, 0)
    expect(result).toHaveLength(0)
  })

  it('does not add an item with negative quantity', () => {
    const result = addItem([], 'Jeans', 79.5, -3)
    expect(result).toHaveLength(0)
  })

  it('does not increase quantity when merging with qty 0', () => {
    const cart = addItem([], 'Jeans', 79.5, 2)
    const result = addItem(cart, 'Jeans', 79.5, 0)
    expect(result[0].quantity).toBe(2)
  })

  it('stores waist and length when provided', () => {
    const result = addItem([], 'Jeans', 79.5, 1, 32, 30)
    expect(result[0].waist).toBe(32)
    expect(result[0].length).toBe(30)
  })

  it('omits waist/length when not provided', () => {
    const result = addItem([], 'Jeans', 79.5, 1)
    expect(result[0]).not.toHaveProperty('waist')
    expect(result[0]).not.toHaveProperty('length')
  })

  it('handles item with value 0 (free item)', () => {
    const result = addItem([], BELT_NAME, 0)
    expect(result).toHaveLength(1)
    expect(result[0].value).toBe(0)
    expect(result[0].quantity).toBe(1)
  })

  it('handles very large quantities', () => {
    const result = addItem([], 'Jeans', 79.5, 999)
    expect(result[0].quantity).toBe(999)
  })

  it('treats malicious strings as plain item names', () => {
    const name = '<script>alert("xss")</script>'
    const result = addItem([], name, 10, 1)
    expect(result[0].name).toBe(name)
  })
})

// ─── getTotal edge cases ─────────────────────────────────────
describe('getTotal — edge cases', () => {
  it('returns 0 for an empty cart', () => {
    expect(getTotal([])).toBe(0)
  })

  it('free items (value=0) do not affect the total', () => {
    let cart = addItem([], 'Jeans', 79.5, 2)
    cart = addItem(cart, BELT_NAME, 0)
    expect(getTotal(cart)).toBeCloseTo(159)
  })

  it('handles fractional prices correctly', () => {
    const cart = addItem([], 'Jeans', 79.5, 3)
    expect(getTotal(cart)).toBeCloseTo(238.5)
  })

  it('sums across multiple distinct items', () => {
    let cart = addItem([], 'Jeans', 79.5, 2)
    cart = addItem(cart, 'Jacket', 149.0, 1)
    expect(getTotal(cart)).toBeCloseTo(308)
  })
})

// ─── updateQuantity edge cases ───────────────────────────────
describe('updateQuantity — edge cases', () => {
  it('does not mutate the original cart', () => {
    const cart = [{ name: 'Jeans', value: 79.5, quantity: 2 }]
    updateQuantity(cart, 'Jeans', 5)
    expect(cart[0].quantity).toBe(2)
  })

  it('is case-insensitive', () => {
    const cart = [{ name: 'Jeans', value: 79.5, quantity: 2 }]
    const result = updateQuantity(cart, 'JEANS', 5)
    expect(result[0].quantity).toBe(5)
  })
})

// ─── getShippingEstimate ─────────────────────────────────────
describe('getShippingEstimate — valid ZIP codes', () => {
  it('10001 (NYC) → Northeast, 1–2 days', () => {
    const r = getShippingEstimate('10001')
    expect(r).not.toBeNull()
    expect(r.days).toBe('1–2')
    expect(r.region).toBe('Northeast')
  })

  it('00501 (lowest US ZIP) → Northeast', () => {
    const r = getShippingEstimate('00501')
    expect(r).not.toBeNull()
    expect(r.days).toBe('1–2')
  })

  it('30301 (Atlanta) → Mid-Atlantic/Southeast, 2–3 days', () => {
    const r = getShippingEstimate('30301')
    expect(r).not.toBeNull()
    expect(r.days).toBe('2–3')
  })

  it('60601 (Chicago) → Central, 3–4 days', () => {
    const r = getShippingEstimate('60601')
    expect(r).not.toBeNull()
    expect(r.days).toBe('3–4')
  })

  it('77001 (Houston) → South, 3–4 days', () => {
    const r = getShippingEstimate('77001')
    expect(r).not.toBeNull()
    expect(r.days).toBe('3–4')
  })

  it('80201 (Denver) → Mountain, 4–5 days', () => {
    const r = getShippingEstimate('80201')
    expect(r).not.toBeNull()
    expect(r.days).toBe('4–5')
  })

  it('90210 (Beverly Hills) → West Coast, 5–7 days', () => {
    const r = getShippingEstimate('90210')
    expect(r).not.toBeNull()
    expect(r.days).toBe('5–7')
    expect(r.region).toBe('West Coast')
  })

  it('99999 (highest ZIP) → West Coast', () => {
    const r = getShippingEstimate('99999')
    expect(r).not.toBeNull()
    expect(r.days).toBe('5–7')
  })
})

describe('getShippingEstimate — invalid / malicious input', () => {
  it('returns null for null', () => {
    expect(getShippingEstimate(null)).toBeNull()
  })

  it('returns null for undefined', () => {
    expect(getShippingEstimate(undefined)).toBeNull()
  })

  it('returns null for empty string', () => {
    expect(getShippingEstimate('')).toBeNull()
  })

  it('returns null for 4-digit ZIP', () => {
    expect(getShippingEstimate('1234')).toBeNull()
  })

  it('returns null for 6-digit ZIP', () => {
    expect(getShippingEstimate('123456')).toBeNull()
  })

  it('returns null for letters', () => {
    expect(getShippingEstimate('abcde')).toBeNull()
  })

  it('returns null for mixed alphanumeric', () => {
    expect(getShippingEstimate('1234a')).toBeNull()
  })

  it('returns null for XSS attempt', () => {
    expect(getShippingEstimate('<script>alert(1)</script>')).toBeNull()
  })

  it('returns null for SQL injection attempt', () => {
    expect(getShippingEstimate("'; DROP TABLE orders; --")).toBeNull()
  })

  it('returns null for whitespace-only string', () => {
    expect(getShippingEstimate('     ')).toBeNull()
  })

  it('handles ZIP with surrounding whitespace', () => {
    const r = getShippingEstimate('  90210  ')
    expect(r).not.toBeNull()
    expect(r.days).toBe('5–7')
  })
})

// ─── applyPromotions ─────────────────────────────────────────
describe('applyPromotions — belt promotion', () => {
  it('does not add belt to empty cart', () => {
    expect(applyPromotions([])).toHaveLength(0)
  })

  it('does not add belt with 1 Light Wash jean', () => {
    const cart = applyPromotions(lightWash(1))
    expect(cart.some(i => i.name === BELT_NAME)).toBe(false)
  })

  it('adds belt when Light Wash quantity reaches 2', () => {
    const cart = applyPromotions(lightWash(2))
    expect(cart.some(i => i.name === BELT_NAME)).toBe(true)
  })

  it('belt is free (value = 0)', () => {
    const cart = applyPromotions(lightWash(2))
    const belt = cart.find(i => i.name === BELT_NAME)
    expect(belt.value).toBe(0)
  })

  it('belt does not affect cart total', () => {
    const cart = applyPromotions(lightWash(2))
    expect(getTotal(cart)).toBeCloseTo(159)
  })

  it('adds belt with 3+ Light Wash jeans', () => {
    const cart = applyPromotions(lightWash(5))
    expect(cart.filter(i => i.name === BELT_NAME)).toHaveLength(1)
  })

  it('does not add a second belt when called again', () => {
    const once = applyPromotions(lightWash(2))
    const twice = applyPromotions(once)
    expect(twice.filter(i => i.name === BELT_NAME)).toHaveLength(1)
  })

  it('removes belt when Light Wash drops below 2', () => {
    let cart = applyPromotions(lightWash(2))
    cart = applyPromotions(updateQuantity(cart, '501 Original Fit — Light Wash', 1))
    expect(cart.some(i => i.name === BELT_NAME)).toBe(false)
  })

  it('removes belt when all Light Wash jeans are removed', () => {
    let cart = applyPromotions(lightWash(2))
    cart = applyPromotions(removeItem(cart, '501 Original Fit — Light Wash'))
    expect(cart.some(i => i.name === BELT_NAME)).toBe(false)
  })

  it('non-Light-Wash colors (Dark Rinse) do not trigger belt', () => {
    const cart = applyPromotions(addItem([], '501 Original Fit — Dark Rinse', 79.5, 2))
    expect(cart.some(i => i.name === BELT_NAME)).toBe(false)
  })

  it('non-Light-Wash colors (Medium Stonewash) do not trigger belt', () => {
    const cart = applyPromotions(addItem([], '501 Original Fit — Medium Stonewash', 79.5, 3))
    expect(cart.some(i => i.name === BELT_NAME)).toBe(false)
  })

  it('is case-insensitive for Light Wash detection', () => {
    const cart = applyPromotions(addItem([], '501 ORIGINAL FIT — LIGHT WASH', 79.5, 2))
    expect(cart.some(i => i.name === BELT_NAME)).toBe(true)
  })

  it('2 Light Wash items added separately still triggers belt', () => {
    let cart = addItem([], '501 Original Fit — Light Wash', 79.5, 1)
    cart = addItem(cart, '501 Original Fit — Light Wash', 79.5, 1)
    cart = applyPromotions(cart)
    expect(cart.some(i => i.name === BELT_NAME)).toBe(true)
  })

  it('mix of Light Wash and other colors: only Light Wash count matters', () => {
    let cart = addItem([], '501 Original Fit — Light Wash', 79.5, 1)
    cart = addItem(cart, '501 Original Fit — Dark Rinse', 79.5, 2)
    cart = applyPromotions(cart)
    // Only 1 Light Wash → no belt
    expect(cart.some(i => i.name === BELT_NAME)).toBe(false)
  })
})
