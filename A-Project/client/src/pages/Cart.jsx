import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, ShoppingBag, Store, Tag, AlertCircle } from 'lucide-react';
import { useGetCartQuery, useRemoveFromCartMutation, useClearCartMutation, useAddToCartMutation } from '../features/cart/cartApiSlice.js';
import { useToast } from '../components/Toast.jsx';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../features/auth/authSlice.js';

const Cart = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const user = useSelector(selectCurrentUser);

  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);

  // API Hooks
  const { data, isLoading } = useGetCartQuery(undefined, { skip: !user });
  const [removeFromCart] = useRemoveFromCartMutation();
  const [clearCart] = useClearCartMutation();
  const [addToCart] = useAddToCartMutation();

  // Load guest items if not logged in
  let items = [];
  if (user) {
    items = data?.cart || [];
  } else {
    // In local guest cache, products might not be populated, so we'll fetch them or load mock descriptions.
    // For this portfolio, we assume standard items inside guest cart
    const localCart = JSON.parse(localStorage.getItem('guestCart') || '[]');
    // Mock local data mapper:
    items = localCart.map(item => ({
      _id: item.productId,
      productId: {
        _id: item.productId,
        title: 'Minimalist Keyboard (Guest Cache)',
        price: 6999,
        images: ['https://images.unsplash.com/photo-1587829741301-dc798b83add3?q=80&w=600'],
        stockQuantity: 10,
        variants: [],
        vendorId: { _id: 'mock_vendor_id' },
      },
      quantity: item.quantity,
      variant: item.variant,
    }));
  }

  const handleRemove = async (item) => {
    if (!user) {
      const guestCart = JSON.parse(localStorage.getItem('guestCart') || '[]');
      const filtered = guestCart.filter((i) => i.productId !== item.productId._id);
      localStorage.setItem('guestCart', JSON.stringify(filtered));
      showToast('Item removed from guest cart.');
      window.location.reload(); // Quick refresh for guest view
      return;
    }

    try {
      await removeFromCart({ productId: item.productId._id, variant: item.variant }).unwrap();
      showToast('Item removed from cart.');
    } catch (e) {
      showToast('Error removing item.', 'error');
    }
  };

  const handleQtyChange = async (item, delta) => {
    const nextQty = item.quantity + delta;
    if (nextQty < 1) return;
    
    // Check stock boundaries
    const product = item.productId;
    let availableStock = product.stockQuantity;
    if (item.variant && item.variant.size) {
      const match = product.variants.find((v) => v.size === item.variant.size);
      if (match) availableStock = match.stock;
    }

    if (nextQty > availableStock) {
      return showToast(`Insufficient stock. Maximum available: ${availableStock}`, 'warning');
    }

    if (!user) {
      const guestCart = JSON.parse(localStorage.getItem('guestCart') || '[]');
      const idx = guestCart.findIndex(i => i.productId === item.productId._id);
      if (idx > -1) {
        guestCart[idx].quantity = nextQty;
        localStorage.setItem('guestCart', JSON.stringify(guestCart));
        window.location.reload();
      }
      return;
    }

    try {
      await addToCart({ productId: item.productId._id, quantity: delta, variant: item.variant }).unwrap();
    } catch (e) {
      showToast('Error updating quantity.', 'error');
    }
  };

  const handleApplyCoupon = (e) => {
    e.preventDefault();
    if (!couponCode.trim()) return;

    // Simulated coupon check
    if (couponCode.toUpperCase() === 'WELCOME500' && subtotal >= 2000) {
      setAppliedCoupon({ code: 'WELCOME500', discountType: 'Flat', value: 500 });
      showToast('Coupon WELCOME500 applied! ₹500 discount added.');
    } else if (couponCode.toUpperCase() === 'PROMO10' && subtotal >= 1000) {
      setAppliedCoupon({ code: 'PROMO10', discountType: 'Percentage', value: 10 });
      showToast('Coupon PROMO10 applied! 10% discount added.');
    } else {
      showToast('Invalid coupon code or minimum purchase amount not met.', 'error');
    }
    setCouponCode('');
  };

  // Group items by vendorId
  const vendorGroups = {};
  items.forEach((item) => {
    const vendorId = item.productId?.vendorId?._id || 'Platform';
    if (!vendorGroups[vendorId]) {
      vendorGroups[vendorId] = [];
    }
    vendorGroups[vendorId].push(item);
  });

  // Calculate subtotals
  const subtotal = items.reduce((acc, item) => {
    const price = item.productId?.discountPrice || item.productId?.price || 0;
    return acc + price * item.quantity;
  }, 0);

  const gstTax = Math.round(subtotal * 0.18); // 18% GST display
  const shipping = items.length > 0 ? 99 : 0; // Flat display shipping
  
  let discount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.discountType === 'Flat') {
      discount = appliedCoupon.value;
    } else {
      discount = Math.round(subtotal * (appliedCoupon.value / 100));
    }
  }

  const grandTotal = Math.max(0, subtotal + gstTax + shipping - discount);

  if (isLoading) {
    return <div className="text-center py-20 text-sm text-zinc-400">Loading your cart...</div>;
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-20 bg-zinc-900/10 border border-zinc-800/40 rounded-2xl flex flex-col items-center gap-4">
        <ShoppingBag className="w-12 h-12 text-zinc-600" />
        <h3 className="font-bold text-zinc-300 text-lg">Your Cart is Empty</h3>
        <p className="text-sm text-zinc-500 max-w-xs">
          Explore our catalogs to add minimal electronics and gear to your desk space setup.
        </p>
        <Link to="/products" className="bg-emerald-500 text-white font-semibold text-xs px-6 py-2.5 rounded-full shadow">
          Start Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">Shopping Cart</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Items List grouped by Vendor */}
        <div className="lg:col-span-2 space-y-6">
          {Object.keys(vendorGroups).map((vendorId) => (
            <div
              key={vendorId}
              className="bg-white dark:bg-darkCard border border-zinc-200 dark:border-darkBorder rounded-2xl p-6 space-y-4"
            >
              <div className="flex items-center gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-3 text-sm font-bold text-zinc-700 dark:text-zinc-300">
                <Store className="w-4 h-4 text-emerald-400" />
                <span>Vendor: {vendorGroups[vendorId][0].productId?.vendorId?.storeName || 'Partner Merchant'}</span>
              </div>

              <div className="space-y-4">
                {vendorGroups[vendorId].map((item) => {
                  const prod = item.productId;
                  const price = prod.discountPrice || prod.price;
                  return (
                    <div
                      key={item._id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2 border-b border-zinc-50 dark:border-zinc-800/30 last:border-b-0"
                    >
                      <div className="flex items-center gap-4">
                        <img src={prod.images[0]} alt={prod.title} className="w-16 h-16 rounded-xl object-cover bg-zinc-100 dark:bg-zinc-900" />
                        <div>
                          <Link to={`/products/${prod.slug}`} className="font-bold text-sm text-zinc-800 dark:text-zinc-200 hover:text-emerald-500 transition-colors">
                            {prod.title}
                          </Link>
                          {item.variant && (
                            <p className="text-[10px] text-zinc-400 font-semibold mt-0.5">
                              Variant: {item.variant.size} {item.variant.color ? `| ${item.variant.color}` : ''}
                            </p>
                          )}
                          <p className="text-xs text-emerald-400 font-medium mt-1">₹{price.toLocaleString()}</p>
                        </div>
                      </div>

                      {/* Quantity & Delete */}
                      <div className="flex items-center justify-between sm:justify-end gap-6">
                        <div className="flex items-center bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg">
                          <button
                            onClick={() => handleQtyChange(item, -1)}
                            className="px-2.5 py-1 text-zinc-500 hover:text-zinc-200"
                          >
                            -
                          </button>
                          <span className="px-2 text-xs font-bold w-6 text-center">{item.quantity}</span>
                          <button
                            onClick={() => handleQtyChange(item, 1)}
                            className="px-2.5 py-1 text-zinc-500 hover:text-zinc-200"
                          >
                            +
                          </button>
                        </div>

                        <button
                          onClick={() => handleRemove(item)}
                          className="p-2 text-zinc-400 hover:text-red-400 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4.5 h-4.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Clear Cart Button */}
          {user && (
            <button
              onClick={() => { clearCart(); showToast('Cart cleared.'); }}
              className="text-xs text-red-500 hover:text-red-400 font-semibold tracking-wide flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" /> Clear Shopping Cart
            </button>
          )}
        </div>

        {/* Checkout Summary panel */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-darkCard border border-zinc-200 dark:border-darkBorder rounded-2xl p-6 space-y-6">
            <h3 className="font-bold text-sm text-zinc-700 dark:text-zinc-300 uppercase tracking-wide">Summary</h3>

            <div className="space-y-3 text-sm text-zinc-500 dark:text-zinc-400 border-b border-zinc-100 dark:border-zinc-800 pb-4">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">₹{subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>GST Tax (18% display)</span>
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">₹{gstTax.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping Fees</span>
                <span className="font-semibold text-zinc-800 dark:text-zinc-200">₹{shipping.toLocaleString()}</span>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between text-emerald-500 dark:text-emerald-400 font-semibold">
                  <span>Discount ({appliedCoupon.code})</span>
                  <span>-₹{discount.toLocaleString()}</span>
                </div>
              )}
            </div>

            <div className="flex justify-between items-baseline font-bold text-zinc-800 dark:text-zinc-200">
              <span className="text-sm uppercase tracking-wider">Total</span>
              <span className="text-xl text-emerald-500 dark:text-emerald-400">₹{grandTotal.toLocaleString()}</span>
            </div>

            {/* Checkout CTA */}
            {user ? (
              <button
                onClick={() => navigate('/checkout', { state: { couponCode: appliedCoupon?.code } })}
                className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 rounded-xl text-sm shadow-lg shadow-emerald-500/10 transition-colors"
              >
                Proceed to Checkout
              </button>
            ) : (
              <div className="space-y-3">
                <Link
                  to="/login"
                  className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 rounded-xl text-sm flex items-center justify-center shadow transition-colors"
                >
                  Sign In to Checkout
                </Link>
                <p className="text-[10px] text-zinc-500 text-center">Authentication is required to place order bookings.</p>
              </div>
            )}
          </div>

          {/* Coupon Entry widget */}
          <div className="bg-white dark:bg-darkCard border border-zinc-200 dark:border-darkBorder rounded-2xl p-6">
            <h4 className="font-bold text-xs text-zinc-700 dark:text-zinc-300 uppercase tracking-wide mb-3 flex items-center gap-1.5">
              <Tag className="w-4 h-4 text-emerald-400" /> Apply Coupon Code
            </h4>
            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <input
                type="text"
                placeholder="PROMO10 or WELCOME500"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                className="flex-grow bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-200 uppercase tracking-widest focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                className="bg-zinc-900 dark:bg-zinc-800 border border-zinc-800 hover:bg-emerald-500 hover:text-white px-4 py-1.5 rounded-lg text-xs font-bold transition-colors"
              >
                Apply
              </button>
            </form>
            <p className="text-[9px] text-zinc-500 mt-2">Use code <strong>WELCOME500</strong> for ₹500 off on ₹2,000+ orders.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;
