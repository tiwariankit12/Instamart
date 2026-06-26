import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { MapPin, Plus, ShieldCheck, CreditCard, Banknote } from 'lucide-react';
import { useGetCartQuery } from '../features/cart/cartApiSlice.js';
import { useCheckoutMutation, useVerifyPaymentMutation } from '../features/orders/orderApiSlice.js';
import { useToast } from '../components/Toast.jsx';
import { useSelector, useDispatch } from 'react-redux';
import { selectCurrentUser, setCredentials } from '../features/auth/authSlice.js';
import axios from 'axios';

// Helper to load Razorpay SDK dynamically
const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

const Checkout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const user = useSelector(selectCurrentUser);

  const appliedCouponCode = location.state?.couponCode || '';

  // Address inputs state
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [newAddrLine1, setNewAddrLine1] = useState('');
  const [newAddrLine2, setNewAddrLine2] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newState, setNewState] = useState('');
  const [newPostalCode, setNewPostalCode] = useState('');
  
  // Payment option
  const [paymentMethod, setPaymentMethod] = useState('Razorpay');

  // API Hooks
  const { data: cartData } = useGetCartQuery();
  const [checkoutOrders, { isLoading: isCheckingOut }] = useCheckoutMutation();
  const [verifyPayment, { isLoading: isVerifying }] = useVerifyPaymentMutation();

  const cartItems = cartData?.cart || [];
  const hasAddresses = user?.savedAddresses && user.savedAddresses.length > 0;

  // Auto-select default address on mount
  useEffect(() => {
    if (hasAddresses) {
      const def = user.savedAddresses.find(a => a.isDefault) || user.savedAddresses[0];
      setSelectedAddressId(def._id);
    }
  }, [hasAddresses, user]);

  const handleAddAddressSubmit = async (e) => {
    e.preventDefault();
    if (!newAddrLine1 || !newCity || !newState || !newPostalCode) {
      return showToast('Please fill all address fields.', 'warning');
    }

    const newAddress = {
      addressLine1: newAddrLine1,
      addressLine2: newAddrLine2,
      city: newCity,
      state: newState,
      postalCode: newPostalCode,
      // Default mock coordinates inside Indirapuram, NCR
      coordinates: { lat: 28.6300 + Math.random() * 0.01, lng: 77.3600 + Math.random() * 0.01 },
      isDefault: !hasAddresses,
    };

    try {
      // Direct API update to user profile to save address
      // Prepare headers
      const res = await axios.put('/api/auth/profile/address', { address: newAddress }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } // Fallback header check
      });
      
      // Update Redux state
      if (res.data?.success) {
        dispatch(setCredentials({ user: res.data.user }));
        showToast('Shipping address added successfully.');
        setSelectedAddressId(res.data.user.savedAddresses[res.data.user.savedAddresses.length - 1]._id);
        setShowAddAddress(false);
        setNewAddrLine1('');
        setNewAddrLine2('');
        setNewCity('');
        setNewState('');
        setNewPostalCode('');
      }
    } catch (err) {
      showToast('Error saving address details.', 'error');
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      return showToast('Please select a shipping address.', 'warning');
    }

    try {
      if (paymentMethod === 'COD') {
        const res = await checkoutOrders({
          addressId: selectedAddressId,
          paymentMethod: 'COD',
          couponCode: appliedCouponCode,
        }).unwrap();
        
        showToast(res.message || 'Orders placed successfully!');
        navigate('/orders');
      } else {
        // Razorpay flow
        const orderData = await checkoutOrders({
          addressId: selectedAddressId,
          paymentMethod: 'Razorpay',
          couponCode: appliedCouponCode,
        }).unwrap();

        // Load Razorpay SDK
        const scriptLoaded = await loadRazorpayScript();
        if (!scriptLoaded && orderData.keyId !== 'rzp_test_mock_id') {
          showToast('Failed to load Razorpay SDK. Check your internet connection.', 'error');
          return;
        }

        const options = {
          key: orderData.keyId,
          amount: orderData.amount,
          currency: orderData.currency,
          name: 'VERTEX.',
          description: `Order checkout payment for ${orderData.parentOrderId.substring(0, 8)}`,
          order_id: orderData.razorpayOrderId,
          handler: async (response) => {
            try {
              // Verify Signature
              await verifyPayment({
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }).unwrap();

              showToast('Payment successful and orders placed!', 'success');
              navigate('/orders');
            } catch (err) {
              showToast('Payment verification failed.', 'error');
            }
          },
          prefill: {
            name: orderData.customer.name,
            email: orderData.customer.email,
            contact: orderData.customer.phone,
          },
          theme: {
            color: '#10B981', // Emerald brand theme
          },
          modal: {
            ondismiss: () => {
              showToast('Payment checkout cancelled.', 'warning');
            }
          }
        };

        if (orderData.keyId === 'rzp_test_mock_id') {
          // Mock Sandbox gateway popup automatically in mock test mode
          loggerMockSimulation(options);
        } else {
          const rzp = new window.Razorpay(options);
          rzp.open();
        }
      }
    } catch (err) {
      showToast(err?.data?.message || 'Error checking out.', 'error');
    }
  };

  // Helper simulated window for headless testing without real Razorpay popup
  const loggerMockSimulation = (options) => {
    showToast('Razorpay Mock Mode: Simulating payment success...', 'info');
    setTimeout(async () => {
      try {
        await verifyPayment({
          razorpayOrderId: options.order_id,
          razorpayPaymentId: `pay_mock_${Math.random().toString(36).substring(2, 10)}`,
        }).unwrap();
        showToast('Payment completed successfully (Mock Gateway)!', 'success');
        navigate('/orders');
      } catch (err) {
        showToast('Mock validation failed.', 'error');
      }
    }, 2000);
  };

  // Calculate cart sums
  const subtotal = cartItems.reduce((acc, item) => {
    const price = item.productId?.discountPrice || item.productId?.price || 0;
    return acc + price * item.quantity;
  }, 0);

  const gst = Math.round(subtotal * 0.18);
  const total = subtotal + gst + (cartItems.length > 0 ? 99 : 0);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Address selectors */}
          <div className="bg-white dark:bg-darkCard border border-zinc-200 dark:border-darkBorder rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-sm text-zinc-700 dark:text-zinc-300 uppercase tracking-wide">Shipping Address</h3>
            
            {hasAddresses ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {user.savedAddresses.map((addr) => (
                  <button
                    key={addr._id}
                    onClick={() => setSelectedAddressId(addr._id)}
                    className={`p-4 rounded-xl text-left border transition-all flex flex-col gap-2 relative ${
                      selectedAddressId === addr._id
                        ? 'border-emerald-500 bg-emerald-500/5 text-emerald-400'
                        : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-400'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-sm text-zinc-800 dark:text-zinc-200">
                      <MapPin className="w-4 h-4 text-emerald-400" />
                      <span>Address Details</span>
                      {addr.isDefault && <span className="text-[9px] uppercase tracking-wide bg-zinc-800 text-zinc-400 px-1.5 py-0.5 rounded-full ml-auto">Default</span>}
                    </div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-normal">
                      {addr.addressLine1}, {addr.addressLine2 ? `${addr.addressLine2}, ` : ''}
                      {addr.city}, {addr.state} - {addr.postalCode}
                    </p>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-zinc-500 italic">No saved shipping addresses. Please add a shipping address below.</p>
            )}

            {/* Toggle Add address */}
            {!showAddAddress ? (
              <button
                onClick={() => setShowAddAddress(true)}
                className="mt-2 text-xs font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
              >
                <Plus className="w-4 h-4" /> Add Shipping Location
              </button>
            ) : (
              <form onSubmit={handleAddAddressSubmit} className="space-y-4 border-t border-zinc-200 dark:border-zinc-800/60 pt-4 mt-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Address Line 1</label>
                    <input
                      type="text"
                      placeholder="Street address, company, P.O. Box"
                      required
                      value={newAddrLine1}
                      onChange={(e) => setNewAddrLine1(e.target.value)}
                      className="w-full bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg mt-1 py-1.5 px-3 text-xs focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Address Line 2 (Optional)</label>
                    <input
                      type="text"
                      placeholder="Apartment, suite, unit, building"
                      value={newAddrLine2}
                      onChange={(e) => setNewAddrLine2(e.target.value)}
                      className="w-full bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg mt-1 py-1.5 px-3 text-xs focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">City</label>
                    <input
                      type="text"
                      placeholder="Noida"
                      required
                      value={newCity}
                      onChange={(e) => setNewCity(e.target.value)}
                      className="w-full bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg mt-1 py-1.5 px-3 text-xs focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">State</label>
                    <input
                      type="text"
                      placeholder="Uttar Pradesh"
                      required
                      value={newState}
                      onChange={(e) => setNewState(e.target.value)}
                      className="w-full bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg mt-1 py-1.5 px-3 text-xs focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Postal Code</label>
                    <input
                      type="text"
                      placeholder="201301"
                      required
                      value={newPostalCode}
                      onChange={(e) => setNewPostalCode(e.target.value)}
                      className="w-full bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg mt-1 py-1.5 px-3 text-xs focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex gap-3 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddAddress(false)}
                    className="border border-zinc-700 hover:border-zinc-500 px-4 py-1.5 rounded-lg text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-1.5 rounded-lg text-xs font-bold shadow"
                  >
                    Save Address
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Payment Options */}
          <div className="bg-white dark:bg-darkCard border border-zinc-200 dark:border-darkBorder rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-sm text-zinc-700 dark:text-zinc-300 uppercase tracking-wide">Payment Method</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setPaymentMethod('Razorpay')}
                className={`p-4 rounded-xl border text-left transition-all flex items-center gap-3 ${
                  paymentMethod === 'Razorpay'
                    ? 'border-emerald-500 bg-emerald-500/5 text-emerald-400'
                    : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-400'
                }`}
              >
                <CreditCard className="w-5 h-5 text-emerald-400" />
                <div>
                  <span className="font-bold text-sm block text-zinc-800 dark:text-zinc-200">Razorpay (Cards/UPI/Wallets)</span>
                  <span className="text-[10px] text-zinc-400 block mt-0.5">Secure sandbox transactions enabled.</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('COD')}
                className={`p-4 rounded-xl border text-left transition-all flex items-center gap-3 ${
                  paymentMethod === 'COD'
                    ? 'border-emerald-500 bg-emerald-500/5 text-emerald-400'
                    : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-400'
                }`}
              >
                <Banknote className="w-5 h-5 text-emerald-400" />
                <div>
                  <span className="font-bold text-sm block text-zinc-800 dark:text-zinc-200">Cash on Delivery (COD)</span>
                  <span className="text-[10px] text-zinc-400 block mt-0.5">Pay in cash or UPI at your doorstep.</span>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Totals panel */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-darkCard border border-zinc-200 dark:border-darkBorder rounded-2xl p-6 space-y-6">
            <h3 className="font-bold text-sm text-zinc-700 dark:text-zinc-300 uppercase tracking-wide">Review Order</h3>
            
            <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
              {cartItems.map((item) => {
                const prod = item.productId;
                return (
                  <div key={item._id} className="flex justify-between items-center text-xs border-b border-zinc-100 dark:border-zinc-800/30 pb-2 last:border-b-0">
                    <span className="max-w-[150px] truncate text-zinc-700 dark:text-zinc-300">{prod.title} <strong className="text-zinc-500">x{item.quantity}</strong></span>
                    <span className="font-bold text-zinc-900 dark:text-zinc-100">₹{((prod.discountPrice || prod.price) * item.quantity).toLocaleString()}</span>
                  </div>
                );
              })}
            </div>

            <div className="space-y-3 text-sm text-zinc-500 border-t border-zinc-200 dark:border-zinc-800 pt-4">
              <div className="flex justify-between text-xs">
                <span>Subtotal</span>
                <span>₹{subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span>GST Tax</span>
                <span>₹{gst.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span>Shipping</span>
                <span>₹99</span>
              </div>
            </div>

            <div className="flex justify-between items-baseline font-bold text-zinc-800 dark:text-zinc-200 border-t border-zinc-100 dark:border-zinc-850 pt-4">
              <span className="text-xs uppercase tracking-wider">Grand Total</span>
              <span className="text-lg text-emerald-500 dark:text-emerald-400">₹{total.toLocaleString()}</span>
            </div>

            <button
              onClick={handlePlaceOrder}
              disabled={isCheckingOut || isVerifying || cartItems.length === 0}
              className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 rounded-xl text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/10 transition-colors disabled:opacity-55"
            >
              <ShieldCheck className="w-5 h-5" />
              <span>{isCheckingOut || isVerifying ? 'Processing...' : 'Place Order & Pay'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
