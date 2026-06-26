import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useGetOrderByIdQuery, useUpdateOrderStatusMutation, useRequestReturnMutation } from '../features/orders/orderApiSlice.js';
import { ArrowLeft, MapPin, Phone, Truck, ShieldAlert, Award, FileText, CheckCircle, Package } from 'lucide-react';
import { useToast } from '../components/Toast.jsx';
import { useSocket } from '../components/SocketContext.jsx';

// Leaflet import checks (we load it from window or dynamic bundle since it renders client-side only)
import L from 'leaflet';

const OrderDetail = () => {
  const { id } = useParams();
  const { showToast } = useToast();
  const socket = useSocket();

  // API hooks
  const { data, isLoading, refetch } = useGetOrderByIdQuery(id);
  const [cancelOrder] = useUpdateOrderStatusMutation();
  const [requestReturn] = useRequestReturnMutation();

  const order = data?.order;
  const driverProfile = data?.driverProfile;

  // Live driver coordinates from socket stream
  const [driverCoords, setDriverCoords] = useState(null);
  const [eta, setEta] = useState(null);

  // Map rendering references
  const mapRef = useRef(null);
  const driverMarkerRef = useRef(null);

  // Return form trigger
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnReason, setReturnReason] = useState('');

  // Sync initial driver coordinates
  useEffect(() => {
    if (driverProfile && driverProfile.currentCoordinates) {
      setDriverCoords(driverProfile.currentCoordinates);
    }
  }, [driverProfile]);

  // Socket listener for location streaming
  useEffect(() => {
    if (socket && order) {
      socket.emit('join_order_room', order._id);

      socket.on('driver_location_update', (coords) => {
        setDriverCoords(coords);
        
        // Update marker on Leaflet map if initialized
        if (driverMarkerRef.current) {
          driverMarkerRef.current.setLatLng([coords.lat, coords.lng]);
        }
      });

      socket.on('order_status_update', (statusData) => {
        refetch();
      });

      return () => {
        socket.off('driver_location_update');
        socket.off('order_status_update');
      };
    }
  }, [socket, order, refetch]);

  // Map initializer
  useEffect(() => {
    if (!order || mapRef.current) return;

    const vendorCoord = order.vendorId?.savedAddresses?.[0]?.coordinates;
    const customerCoord = order.shippingAddress?.coordinates;

    if (!vendorCoord || !customerCoord) return;

    try {
      // Create Leaflet map container on the #order-map DOM node
      const map = L.map('order-map', {
        zoomControl: true,
        scrollWheelZoom: false,
      }).setView([customerCoord.lat, customerCoord.lng], 13);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map);

      // Define custom minimal icon shapes
      const warehouseIcon = L.divIcon({
        className: 'bg-zinc-900 border-2 border-emerald-400 w-8 h-8 rounded-full flex items-center justify-center text-emerald-400 font-bold',
        html: 'W',
        iconSize: [32, 32],
      });

      const customerIcon = L.divIcon({
        className: 'bg-zinc-900 border-2 border-emerald-400 w-8 h-8 rounded-full flex items-center justify-center text-emerald-400 font-bold',
        html: 'H',
        iconSize: [32, 32],
      });

      // Add pins
      L.marker([vendorCoord.lat, vendorCoord.lng], { icon: warehouseIcon }).addTo(map).bindPopup('Vendor Warehouse');
      L.marker([customerCoord.lat, customerCoord.lng], { icon: customerIcon }).addTo(map).bindPopup('Your Address');

      // Setup driver marker if driver coords exist
      if (driverCoords) {
        const courierIcon = L.divIcon({
          className: 'bg-emerald-500 text-white w-8 h-8 rounded-full border-2 border-white flex items-center justify-center shadow-lg',
          html: '🛵',
          iconSize: [32, 32],
        });

        driverMarkerRef.current = L.marker([driverCoords.lat, driverCoords.lng], { icon: courierIcon }).addTo(map).bindPopup('Delivery Courier');
      }

      // Draw dashed connector line between pickup and drop
      L.polyline([[vendorCoord.lat, vendorCoord.lng], [customerCoord.lat, customerCoord.lng]], {
        color: '#10B981',
        dashArray: '5, 10',
        weight: 2,
      }).addTo(map);

      mapRef.current = map;
    } catch (e) {
      // Suppress maps render crashes in test runs
    }
  }, [order, driverCoords]);

  // Calculate ETA based on coordinates
  useEffect(() => {
    if (order && driverCoords) {
      const customerCoord = order.shippingAddress.coordinates;
      const dLat = driverCoords.lat - customerCoord.lat;
      const dLng = driverCoords.lng - customerCoord.lng;
      // straight line distance roughly in km
      const distance = Math.sqrt(dLat * dLat + dLng * dLng) * 111;
      const minutes = Math.round(distance * 3.5); // Assume average speed 3.5 minutes per km
      setEta(minutes > 0 ? minutes : 2);
    }
  }, [order, driverCoords]);

  if (isLoading) {
    return <div className="text-center py-20 text-sm text-zinc-400">Loading order tracker...</div>;
  }

  if (!order) {
    return (
      <div className="text-center py-20 bg-zinc-900/10 border border-zinc-800 rounded-2xl flex flex-col items-center gap-3">
        <ShieldAlert className="w-12 h-12 text-red-500" />
        <h3 className="font-bold text-zinc-300">Order tracker failed</h3>
        <p className="text-sm text-zinc-500">The order details page could not be accessed.</p>
        <Link to="/orders" className="bg-emerald-500 text-white px-4 py-2 rounded-full text-xs font-semibold">Back to History</Link>
      </div>
    );
  }

  const handleCancelOrder = async () => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    try {
      await cancelOrder({ id: order._id, status: 'Cancelled', note: 'Cancelled by customer' }).unwrap();
      showToast('Order cancelled successfully.');
    } catch (e) {
      showToast('Error cancelling order.', 'error');
    }
  };

  const handleReturnSubmit = async (e) => {
    e.preventDefault();
    if (!returnReason) return;
    try {
      await requestReturn({ id: order._id, reason: returnReason }).unwrap();
      showToast('Return dispute requested.');
      setShowReturnModal(false);
    } catch (e) {
      showToast('Failed to file dispute.', 'error');
    }
  };

  // Status mapping indices
  const statusList = ['Placed', 'Confirmed', 'Packed', 'Assigned', 'PickedUp', 'OutForDelivery', 'Delivered'];
  const activeIndex = statusList.indexOf(order.orderStatus);

  return (
    <div className="space-y-8">
      {/* Top Navigation */}
      <div className="flex justify-between items-center">
        <Link to="/orders" className="flex items-center gap-1.5 text-xs font-bold text-zinc-400 hover:text-zinc-200 uppercase tracking-wider">
          <ArrowLeft className="w-4 h-4" /> Back to History
        </Link>
        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-zinc-800 text-zinc-300 border border-zinc-700">
          Order ID: #{order.parentOrderId.substring(0, 8)}
        </span>
      </div>

      {/* 1. Status tracking Timeline */}
      <div className="bg-white dark:bg-darkCard border border-zinc-200 dark:border-darkBorder rounded-2xl p-6 space-y-6">
        <h3 className="font-bold text-sm text-zinc-700 dark:text-zinc-300 uppercase tracking-wide">Fulfillment Status</h3>
        
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 relative">
          {statusList.map((status, index) => {
            const isCompleted = index <= activeIndex;
            const isActive = index === activeIndex;
            return (
              <div key={status} className="flex md:flex-col items-center gap-3 relative z-10 w-full">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center border font-bold text-xs ${
                  isCompleted
                    ? 'bg-emerald-500 border-emerald-500 text-white'
                    : 'bg-zinc-900 border-zinc-800 text-zinc-500'
                } ${isActive ? 'ring-4 ring-emerald-500/20' : ''}`}>
                  {index + 1}
                </div>
                <div className="text-left md:text-center">
                  <span className={`block text-xs font-bold ${isCompleted ? 'text-zinc-800 dark:text-zinc-200' : 'text-zinc-500'}`}>{status}</span>
                  <span className="block text-[10px] text-zinc-400 mt-0.5">
                    {order.trackingTimeline.find(t => t.status === status) 
                      ? new Date(order.trackingTimeline.find(t => t.status === status).timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      : ''}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Interactive Map & Delivery Courier info */}
      {['Assigned', 'PickedUp', 'OutForDelivery'].includes(order.orderStatus) && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-white dark:bg-darkCard border border-zinc-200 dark:border-darkBorder rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-sm text-zinc-700 dark:text-zinc-300 uppercase tracking-wide">Live Delivery Map</h3>
            <div id="order-map" className="h-96 w-full rounded-xl overflow-hidden border border-zinc-800 bg-zinc-950" />
          </div>

          <div className="bg-white dark:bg-darkCard border border-zinc-200 dark:border-darkBorder rounded-2xl p-6 space-y-6 self-start">
            <h3 className="font-bold text-sm text-zinc-700 dark:text-zinc-300 uppercase tracking-wide flex items-center gap-1.5">
              <Truck className="w-5 h-5 text-emerald-400" /> Delivery Details
            </h3>

            {order.deliveryPartnerId ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full overflow-hidden bg-zinc-850 border border-zinc-700 flex items-center justify-center font-bold text-zinc-400 shrink-0">
                    {order.deliveryPartnerId.profilePhoto ? <img src={order.deliveryPartnerId.profilePhoto} alt="courier" className="w-full h-full object-cover" /> : 'C'}
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-zinc-800 dark:text-zinc-200">{order.deliveryPartnerId.name}</h4>
                    <p className="text-[10px] text-zinc-400 font-semibold uppercase mt-0.5">Vehicle: {driverProfile?.vehicleType} ({driverProfile?.vehicleNumber})</p>
                  </div>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-zinc-400">Driver Phone:</span>
                    <span className="font-semibold text-zinc-200">{order.deliveryPartnerId.phone || 'Masked Number'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-400">ETA Estimate:</span>
                    <span className="font-semibold text-emerald-400">{eta ? `${eta} mins` : 'Calculating...'}</span>
                  </div>
                  <div className="flex justify-between pt-1.5 border-t border-zinc-800 mt-1">
                    <span className="text-zinc-400 font-bold">Delivery PIN:</span>
                    <span className="font-extrabold text-sm text-emerald-400 tracking-widest">{order.otp}</span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-xs text-zinc-500 italic">Searching for nearest available delivery courier...</p>
            )}
          </div>
        </div>
      )}

      {/* 3. Items and Order Receipt Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Items Listing */}
        <div className="lg:col-span-2 bg-white dark:bg-darkCard border border-zinc-200 dark:border-darkBorder rounded-2xl p-6 space-y-4">
          <h3 className="font-bold text-sm text-zinc-700 dark:text-zinc-300 uppercase tracking-wide">Ordered Items</h3>
          
          <div className="space-y-4">
            {order.items.map((item) => (
              <div key={item._id} className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800/40 pb-4 last:border-b-0 last:pb-0">
                <div className="flex items-center gap-4">
                  <img src={item.image} alt={item.title} className="w-12 h-12 rounded-xl object-cover bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800" />
                  <div>
                    <h4 className="font-bold text-sm text-zinc-800 dark:text-zinc-200">{item.title}</h4>
                    {item.variant && <p className="text-[10px] text-zinc-400 font-semibold mt-0.5">Variant: {item.variant.size}</p>}
                    <p className="text-xs text-zinc-500 mt-1">₹{item.price.toLocaleString()} x {item.quantity}</p>
                  </div>
                </div>
                <span className="font-bold text-sm text-zinc-800 dark:text-zinc-200">₹{(item.price * item.quantity).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Invoice Summary */}
        <div className="bg-white dark:bg-darkCard border border-zinc-200 dark:border-darkBorder rounded-2xl p-6 space-y-4 self-start">
          <h3 className="font-bold text-sm text-zinc-700 dark:text-zinc-300 uppercase tracking-wide flex items-center gap-1.5">
            <FileText className="w-5 h-5 text-emerald-400" /> Billing Receipt
          </h3>

          <div className="space-y-2.5 text-xs text-zinc-500 border-b border-zinc-100 dark:border-zinc-800 pb-4">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-semibold text-zinc-700 dark:text-zinc-300">₹{order.totals.subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span>GST Flat Tax</span>
              <span className="font-semibold text-zinc-700 dark:text-zinc-300">₹{order.totals.tax.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span>Fulfillment Fee</span>
              <span className="font-semibold text-zinc-700 dark:text-zinc-300">₹{order.totals.shipping.toLocaleString()}</span>
            </div>
            {order.totals.discount > 0 && (
              <div className="flex justify-between text-emerald-500 font-semibold">
                <span>Coupon Applied</span>
                <span>-₹{order.totals.discount.toLocaleString()}</span>
              </div>
            )}
          </div>

          <div className="flex justify-between items-baseline font-bold text-zinc-800 dark:text-zinc-200">
            <span className="text-xs uppercase tracking-wider">Grand Total</span>
            <span className="text-base text-emerald-500">₹{order.totals.total.toLocaleString()}</span>
          </div>

          <div className="border-t border-zinc-100 dark:border-zinc-800/60 pt-4 space-y-3">
            {/* Cancel order button */}
            {['Placed', 'Confirmed'].includes(order.orderStatus) && (
              <button
                onClick={handleCancelOrder}
                className="w-full bg-red-950/20 text-red-400 hover:bg-red-500 hover:text-white border border-red-500/20 font-bold py-2 rounded-xl text-xs uppercase tracking-wider shadow transition-colors"
              >
                Cancel Order
              </button>
            )}

            {/* Return product button */}
            {order.orderStatus === 'Delivered' && order.returnDetails?.status === 'none' && (
              <button
                onClick={() => setShowAddAddress(true)} // Toggles simple text return input drawer
                className="w-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 font-bold py-2 rounded-xl text-xs uppercase tracking-wider shadow transition-colors"
              >
                Request Refund / Return
              </button>
            )}

            {/* Dispute pending tag */}
            {order.orderStatus === 'Returned' && (
              <div className="bg-amber-500/10 border border-amber-500/20 text-amber-400 font-bold py-2 rounded-xl text-xs uppercase tracking-wider text-center">
                Dispute Claim Pending
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Return request simple overlay form drawer */}
      {showAddAddress && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl w-full max-w-sm space-y-4">
            <h4 className="font-bold text-zinc-200">Request Order Return</h4>
            <form onSubmit={handleReturnSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Reason for return</label>
                <textarea
                  placeholder="Defective unit, package damaged, missing variants..."
                  required
                  rows={4}
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl mt-1 py-2 px-3 text-xs focus:outline-none focus:border-emerald-500 text-zinc-200 resize-none"
                />
              </div>
              <div className="flex gap-3 justify-end text-xs font-semibold">
                <button type="button" onClick={() => setShowAddAddress(false)} className="border border-zinc-700 px-4 py-1.5 rounded-lg">Cancel</button>
                <button type="submit" className="bg-emerald-500 text-white px-4 py-1.5 rounded-lg font-bold">Submit claim</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderDetail;
