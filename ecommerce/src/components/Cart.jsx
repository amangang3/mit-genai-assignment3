import { useState } from 'react'
import { getShippingEstimate } from '../engine'

function Cart({ cart, total, onClose, onRemove, onUpdateQty, onCheckout }) {
  const [zip, setZip] = useState('')
  const estimate = getShippingEstimate(zip)
  return (
    <div className="cart-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="cart-drawer">
        <div className="cart-header">
          <h2>Your Cart ({cart.length} {cart.length === 1 ? 'item' : 'items'})</h2>
          <button className="cart-close" onClick={onClose} aria-label="Close cart">×</button>
        </div>

        <div className="cart-items">
          {cart.length === 0 ? (
            <p className="cart-empty">Your cart is empty.</p>
          ) : (
            cart.map((item) => (
              <div className="cart-item" key={item.name}>
                <div
                  className="cart-item-thumb"
                  style={{
                    background: 'linear-gradient(160deg, #1a3a7c 0%, #2d5bb9 100%)',
                    color: 'white',
                    fontSize: '2rem',
                  }}
                >
                  {item.name.includes('Jacket') ? '🧥' : item.name.includes('Tee') ? '👕' : '👖'}
                </div>
                <div className="cart-item-info">
                  <p className="cart-item-name">
                    {item.name}
                    {item.value === 0 && <span className="cart-free-badge">FREE</span>}
                  </p>
                  {(item.waist || item.length) && (
                    <p className="cart-item-size">
                      Size: W{item.waist} × L{item.length}
                    </p>
                  )}
                  {item.value === 0
                    ? <p className="cart-item-price cart-item-price--free">Free with 2+ Light Wash jeans</p>
                    : <p className="cart-item-price">${item.value.toFixed(2)} each</p>
                  }
                  {item.value > 0 && (
                    <div className="cart-item-controls">
                      <div className="cart-qty-control">
                        <button onClick={() => onUpdateQty(item.name, item.quantity - 1)}>−</button>
                        <span>{item.quantity}</span>
                        <button onClick={() => onUpdateQty(item.name, item.quantity + 1)}>+</button>
                      </div>
                      <button className="cart-remove" onClick={() => onRemove(item.name)}>
                        Remove
                      </button>
                    </div>
                  )}
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', flexShrink: 0, color: item.value === 0 ? '#06a96d' : 'inherit' }}>
                  {item.value === 0 ? 'FREE' : `$${(item.value * item.quantity).toFixed(2)}`}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="cart-footer">
          <div className="cart-total-row">
            <span>Subtotal</span>
            <span>${total.toFixed(2)}</span>
          </div>
          <div className="cart-shipping-estimator">
            <label className="cart-shipping-label">Estimate shipping</label>
            <div className="cart-shipping-input-row">
              <input
                type="text"
                className="cart-zip-input"
                placeholder="Enter ZIP code"
                maxLength={5}
                value={zip}
                onChange={e => setZip(e.target.value.replace(/\D/g, '').slice(0, 5))}
              />
              {zip.length === 5 && (
                estimate
                  ? <span className="cart-shipping-result">📦 {estimate.days} business days <span className="cart-shipping-region">({estimate.region})</span></span>
                  : <span className="cart-shipping-unavailable">ZIP not found</span>
              )}
            </div>
          </div>
          <button
            className="btn-checkout"
            onClick={onCheckout}
            disabled={cart.length === 0}
          >
            Checkout — ${total.toFixed(2)}
          </button>
        </div>
      </div>
    </div>
  )
}

export default Cart
