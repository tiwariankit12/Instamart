import React from 'react';
import { Link } from 'react-router-dom';
import { useGetMyOrdersQuery } from '../features/orders/orderApiSlice.js';
import { ShoppingBag, Calendar, MapPin, Eye, CheckCircle, Clock } from 'lucide-react';

const Orders = () => {
  const { data, isLoading } = useGetMyOrdersQuery();

  const orders = data?.orders || [];

  if (isLoading) {
    return <div className="text-center py-20 text-sm text-zinc-400">Loading your order history...</div>;
  }

  if (orders.length === 0) {
    return (
      <div className="text-center py-20 bg-zinc-900/10 border border-zinc-800/40 rounded-2xl flex flex-col items-center gap-4">
        <ShoppingBag className="w-12 h-12 text-zinc-600" />
        <h3 className="font-bold text-zinc-300 text-lg">No Orders Placed Yet</h3>
        <p className="text-sm text-zinc-500">You haven't checked out any bookings. Browse our products to begin!</p>
        <Link to="/products" className="bg-emerald-500 text-white font-semibold text-xs px-6 py-2.5 rounded-full shadow">
          Start Browsing
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">My Orders</h1>

      <div className="space-y-4">
        {orders.map((order) => (
          <div
            key={order._id}
            className="bg-white dark:bg-darkCard border border-zinc-200 dark:border-darkBorder rounded-2xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-6"
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-bold text-sm text-zinc-800 dark:text-zinc-200">Order ID: #{order.parentOrderId.substring(0, 8)}</span>
                <span className="text-[10px] bg-zinc-100 dark:bg-zinc-800 text-zinc-400 border border-zinc-200 dark:border-zinc-700 px-2 py-0.5 rounded-full uppercase tracking-wider font-bold">
                  {order.paymentMethod}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wider ${
                  order.orderStatus === 'Delivered'
                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    : order.orderStatus === 'Cancelled'
                    ? 'bg-red-500/10 text-red-400 border-red-500/20'
                    : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                }`}>
                  {order.orderStatus}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-xs text-zinc-500">
                <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> Placed on: {new Date(order.createdAt).toLocaleDateString()}</span>
                <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> Destination: {order.shippingAddress.city}</span>
              </div>

              {/* Items listing preview */}
              <div className="flex items-center gap-2 pt-1">
                {order.items.slice(0, 3).map((item, idx) => (
                  <img
                    key={idx}
                    src={item.image}
                    alt={item.title}
                    className="w-10 h-10 rounded-lg object-cover bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800"
                  />
                ))}
                {order.items.length > 3 && (
                  <span className="text-xs text-zinc-400 font-semibold bg-zinc-800 w-10 h-10 rounded-lg flex items-center justify-center border border-zinc-700">
                    +{order.items.length - 3}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-row md:flex-col items-end gap-3 justify-between w-full md:w-auto border-t md:border-t-0 border-zinc-100 dark:border-zinc-800/40 pt-4 md:pt-0">
              <div className="text-right">
                <span className="text-xs text-zinc-400 block font-semibold uppercase tracking-wide">Grand Total</span>
                <span className="font-extrabold text-lg text-zinc-900 dark:text-zinc-100">₹{order.totals.total.toLocaleString()}</span>
              </div>

              <Link
                to={`/orders/${order._id}`}
                className="bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all"
              >
                <Eye className="w-4 h-4" />
                <span>Track Order</span>
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Orders;
