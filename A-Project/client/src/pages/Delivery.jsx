import React, { useState } from 'react';
import {
  useGetEarningsSummaryQuery,
  useRespondAssignmentMutation,
} from '../features/delivery/deliveryApiSlice.js';
import { useUpdateOrderStatusMutation } from '../features/orders/orderApiSlice.js';
import { useToast } from '../components/Toast.jsx';
import { Navigation, MapPin, CheckCircle2, AlertTriangle, Coins, DollarSign } from 'lucide-react';

const Delivery = () => {
  return (
    <div className="space-y-6">
      <DeliveryJobs />
    </div>
  );
};

// ================= LIST OF JOBS & STATUS UPDATERS =================
export const DeliveryJobs = () => {
  const { showToast } = useToast();
  const { data, refetch } = useGetEarningsSummaryQuery();
  const [respondAssignment] = useRespondAssignmentMutation();
  const [updateStatus, { isLoading: isUpdating }] = useUpdateOrderStatusMutation();

  const [otpCode, setOtpCode] = useState('');
  const [otpOrderId, setOtpOrderId] = useState(null);

  // Active assignments
  // Finds active delivery partner jobs: Placed, Confirmed, Packed, Assigned, PickedUp, OutForDelivery
  const activeDeliveries = data?.deliveries?.filter((d) =>
    ['Assigned', 'PickedUp', 'OutForDelivery'].includes(d.orderStatus)
  ) || [];

  const handleRespond = async (orderId, action) => {
    try {
      await respondAssignment({ orderId, action }).unwrap();
      showToast(action === 'accept' ? 'Job accepted! Head to pick up.' : 'Declined.');
      refetch();
    } catch (e) {
      showToast('Error responding to assignment.', 'error');
    }
  };

  const handleStepStatus = async (orderId, nextStatus) => {
    try {
      await updateStatus({ id: orderId, status: nextStatus }).unwrap();
      showToast(`Status updated to ${nextStatus}.`);
      refetch();
    } catch (e) {
      showToast(e?.data?.message || 'Error updating status.', 'error');
    }
  };

  const handleOtpVerifySubmit = async (e) => {
    e.preventDefault();
    if (!otpCode) return;

    try {
      await updateStatus({ id: otpOrderId, status: 'Delivered', otp: otpCode }).unwrap();
      showToast('OTP verified successfully! Order Delivered.', 'success');
      setOtpCode('');
      setOtpOrderId(null);
      refetch();
    } catch (err) {
      showToast(err?.data?.message || 'Invalid OTP code.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
        <Navigation className="w-4 h-4 text-emerald-400" /> Courier Job Queue
      </h3>

      {activeDeliveries.length === 0 ? (
        <div className="text-center py-10 bg-zinc-900 border border-zinc-800 rounded-xl space-y-2">
          <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
          <p className="text-xs text-zinc-400">All caught up! Toggle online to receive new jobs.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {activeDeliveries.map((order) => {
            const isAssigned = order.orderStatus === 'Assigned';
            const isPickedUp = order.orderStatus === 'PickedUp';
            const isOut = order.orderStatus === 'OutForDelivery';
            
            return (
              <div key={order._id} className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl space-y-4 text-xs">
                <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
                  <span className="font-bold text-zinc-200">Order ID: #{order.parentOrderId.substring(0, 8)}</span>
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wider ${
                    isAssigned ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                  }`}>
                    {order.orderStatus}
                  </span>
                </div>

                {/* Details list */}
                <div className="space-y-2">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-zinc-500 block font-semibold uppercase tracking-wide text-[9px]">Pickup Location</span>
                      <p className="text-zinc-300 leading-normal mt-0.5">
                        {order.vendorId?.storeName || 'Merchant Store'} (Noida Sector 62)
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-zinc-500 block font-semibold uppercase tracking-wide text-[9px]">Drop-off Location</span>
                      <p className="text-zinc-300 leading-normal mt-0.5">
                        {order.shippingAddress.addressLine1}, {order.shippingAddress.city}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Payment info */}
                <div className="bg-zinc-950 p-3 rounded-xl flex justify-between items-center text-[10px] uppercase font-bold tracking-wide text-zinc-400 border border-zinc-800/60">
                  <span>Pay: {order.paymentMethod}</span>
                  <span className="text-emerald-400">Total: ₹{order.totals.total.toLocaleString()}</span>
                </div>

                {/* Accept/Reject triggers */}
                {isAssigned && (
                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <button
                      onClick={() => handleRespond(order._id, 'reject')}
                      className="border border-zinc-800 hover:border-red-500/30 text-red-400 font-bold py-2 rounded-xl text-center"
                    >
                      Decline
                    </button>
                    <button
                      onClick={() => handleRespond(order._id, 'accept')}
                      className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-2 rounded-xl text-center shadow-lg shadow-emerald-500/10"
                    >
                      Accept Job
                    </button>
                  </div>
                )}

                {/* Status action flows */}
                {!isAssigned && (
                  <div className="pt-2">
                    {order.orderStatus === 'Assigned' && (
                      <button
                        onClick={() => handleStepStatus(order._id, 'PickedUp')}
                        disabled={isUpdating}
                        className="w-full bg-emerald-500 text-white font-bold py-2 rounded-xl text-center disabled:opacity-50"
                      >
                        Confirm Picked Up
                      </button>
                    )}
                    {isPickedUp && (
                      <button
                        onClick={() => handleStepStatus(order._id, 'OutForDelivery')}
                        disabled={isUpdating}
                        className="w-full bg-emerald-500 text-white font-bold py-2 rounded-xl text-center disabled:opacity-50"
                      >
                        Start Out for Delivery
                      </button>
                    )}
                    {isOut && (
                      <button
                        onClick={() => setOtpOrderId(order._id)}
                        className="w-full bg-emerald-500 text-white font-bold py-2 rounded-xl text-center shadow-md shadow-emerald-500/10"
                      >
                        Deliver Order (Enter PIN)
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* OTP Input Popup Modal */}
      {otpOrderId && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl w-full max-w-sm space-y-4">
            <div className="text-center space-y-2">
              <Coins className="w-10 h-10 text-emerald-400 mx-auto" />
              <h4 className="font-bold text-zinc-200">Delivery verification PIN</h4>
              <p className="text-zinc-500 text-[10px]">Ask the customer for their 4-digit verification code to complete delivery.</p>
            </div>
            
            <form onSubmit={handleOtpVerifySubmit} className="space-y-4">
              <input
                type="text"
                required
                maxLength={4}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="1234"
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-2 text-center text-lg font-bold tracking-[10px] focus:outline-none focus:border-emerald-500"
              />
              <div className="flex gap-3 justify-end text-xs font-semibold">
                <button type="button" onClick={() => setOtpOrderId(null)} className="border border-zinc-700 px-4 py-1.5 rounded-lg">Cancel</button>
                <button type="submit" className="bg-emerald-500 text-white px-4 py-1.5 rounded-lg font-bold">Complete</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// ================= COURIER EARNINGS SUMMARY PAGE =================
export const DeliveryEarnings = () => {
  const { data } = useGetEarningsSummaryQuery();
  const summary = data?.summary;
  const deliveries = data?.deliveries?.filter(d => d.orderStatus === 'Delivered') || [];

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl space-y-2">
          <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Total Earnings</span>
          <h3 className="text-xl font-black text-emerald-400">₹{summary?.totalEarnings?.toLocaleString() || 0}</h3>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl space-y-2">
          <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">COD Collected</span>
          <h3 className="text-xl font-black text-zinc-200">₹{summary?.codCollections?.toLocaleString() || 0}</h3>
        </div>
      </div>

      {/* Deliveries log sheet */}
      <div className="space-y-4">
        <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Delivered History</h4>
        {deliveries.length === 0 ? (
          <p className="text-xs text-zinc-500 italic py-4">No completed jobs yet.</p>
        ) : (
          <div className="space-y-2.5">
            {deliveries.map((job) => (
              <div key={job._id} className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex justify-between items-center text-xs">
                <div>
                  <span className="font-bold text-zinc-300 block">Order: #{job.parentOrderId.substring(0, 8)}</span>
                  <span className="text-[10px] text-zinc-500 block mt-0.5">{new Date(job.updatedAt).toLocaleDateString()}</span>
                </div>
                <span className="font-extrabold text-emerald-400 text-sm">₹{job.totals.shipping.toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Delivery;
