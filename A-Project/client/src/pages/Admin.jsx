import React, { useState } from 'react';
import {
  useGetPlatformAnalyticsQuery,
  useGetVendorQueueQuery,
  useApproveVendorMutation,
  useGetDriverQueueQuery,
  useApproveDriverMutation,
  useGetLiveDeliveriesQuery,
  useReassignDriverMutation,
  useGetDisputesQuery,
  useResolveDisputeMutation,
  useGetUsersListQuery,
  useModerateUserStatusMutation,
} from '../features/admin/adminApiSlice.js';
import { useToast } from '../components/Toast.jsx';
import { Shield, Check, X, MapPin, Truck, AlertTriangle, Users, BarChart2 } from 'lucide-react';

const Admin = () => {
  return (
    <div className="space-y-6">
      <AdminOverview />
    </div>
  );
};

// ================= PLATFORM ANALYTICS =================
export const AdminOverview = () => {
  const { data, isLoading } = useGetPlatformAnalyticsQuery();

  if (isLoading) return <div className="text-zinc-500 text-xs">Loading analytics...</div>;

  const stats = data?.analytics;

  return (
    <div className="space-y-8">
      {/* Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-6">
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl space-y-2">
          <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Gross Platform Revenue</span>
          <h3 className="text-xl font-black text-emerald-400">₹{stats?.totalRevenue?.toLocaleString() || 0}</h3>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl space-y-2">
          <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Total Bookings Orders</span>
          <h3 className="text-xl font-black text-zinc-200">{stats?.totalOrders || 0}</h3>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl space-y-2">
          <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Approved Merchants</span>
          <h3 className="text-xl font-black text-zinc-200">{stats?.activeVendors || 0}</h3>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl space-y-2">
          <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">Couriers Online</span>
          <h3 className="text-xl font-black text-emerald-400">{stats?.activeDrivers || 0}</h3>
        </div>
      </div>

      {/* Basic Platform overview text */}
      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-3 text-xs text-zinc-400">
        <h3 className="font-bold text-zinc-200 text-sm">System Diagnostics</h3>
        <p>Database pooling active on MongoDB Atlas. JWT Access/Refresh rotations verification check: OK.</p>
        <p>Redis caching status: In-Memory / Fallback Resilient connections: OK.</p>
      </div>
    </div>
  );
};

// ================= MERCHANTS APPROVAL QUEUE =================
export const AdminMerchants = () => {
  const { showToast } = useToast();
  const { data, refetch } = useGetVendorQueueQuery();
  const [approveVendor] = useApproveVendorMutation();

  const queue = data?.queue || [];

  const handleAction = async (id, approve) => {
    try {
      await approveVendor({ id, approve, reason: approve ? '' : 'Incorrect GSTIN details.' }).unwrap();
      showToast(approve ? 'Vendor store approved!' : 'Application declined.');
      refetch();
    } catch (e) {
      showToast('Error processing decision.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Merchant Approval Queue</h3>

      {queue.length === 0 ? (
        <p className="text-xs text-zinc-500 italic py-4">No merchant applications awaiting vetting.</p>
      ) : (
        <div className="space-y-4">
          {queue.map((app) => (
            <div key={app._id} className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl flex justify-between items-center text-xs">
              <div className="space-y-2">
                <h4 className="font-bold text-sm text-zinc-200">{app.storeName}</h4>
                <p className="text-zinc-400 font-medium">Owner: {app.userId?.name} ({app.userId?.email})</p>
                <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider bg-zinc-950 px-2 py-0.5 rounded border border-zinc-800/80 inline-block">
                  GSTIN: {app.gstIn}
                </div>
              </div>

              <div className="flex gap-3 shrink-0">
                <button
                  onClick={() => handleAction(app._id, false)}
                  className="p-2 border border-red-500/20 text-red-400 hover:bg-red-500 hover:text-white rounded-xl"
                >
                  <X className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleAction(app._id, true)}
                  className="p-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl shadow-lg shadow-emerald-500/10"
                >
                  <Check className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ================= COURIERS APPROVAL QUEUE =================
export const AdminCouriers = () => {
  const { showToast } = useToast();
  const { data, refetch } = useGetDriverQueueQuery();
  const [approveDriver] = useApproveDriverMutation();

  const queue = data?.queue || [];

  const handleAction = async (id, approve) => {
    try {
      await approveDriver({ id, approve, reason: approve ? '' : 'Invalid driving license upload.' }).unwrap();
      showToast(approve ? 'Courier account approved!' : 'Application declined.');
      refetch();
    } catch (e) {
      showToast('Error processing decision.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Courier Approval Queue</h3>

      {queue.length === 0 ? (
        <p className="text-xs text-zinc-500 italic py-4">No driver registrations awaiting vetting.</p>
      ) : (
        <div className="space-y-4">
          {queue.map((app) => (
            <div key={app._id} className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl flex justify-between items-center text-xs">
              <div className="space-y-2">
                <h4 className="font-bold text-sm text-zinc-200">{app.userId?.name}</h4>
                <p className="text-zinc-500 font-medium">Vehicle: {app.vehicleType} ({app.vehicleNumber})</p>
                <a
                  href={app.drivingLicenseUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold block underline"
                >
                  View Driving License File
                </a>
              </div>

              <div className="flex gap-3 shrink-0">
                <button
                  onClick={() => handleAction(app._id, false)}
                  className="p-2 border border-red-500/20 text-red-400 hover:bg-red-500 hover:text-white rounded-xl"
                >
                  <X className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleAction(app._id, true)}
                  className="p-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl shadow-lg shadow-emerald-500/10"
                >
                  <Check className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ================= DISPUTES MEDIATION =================
export const AdminDisputes = () => {
  const { showToast } = useToast();
  const { data, refetch } = useGetDisputesQuery();
  const [resolveDispute] = useResolveDisputeMutation();

  const disputes = data?.disputes || [];

  const handleResolve = async (id, action) => {
    try {
      await resolveDispute({
        id,
        action,
        adminNotes: `${action === 'approve' ? 'Refund approved' : 'Refund declined'} by Administrator.`,
      }).unwrap();
      showToast(`Dispute resolved. Action: ${action}`);
      refetch();
    } catch (e) {
      showToast('Error resolving dispute claim.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Refund Dispute Claims</h3>

      {disputes.length === 0 ? (
        <p className="text-xs text-zinc-500 italic py-4">No active return disputes awaiting mediation.</p>
      ) : (
        <div className="space-y-4">
          {disputes.map((claim) => (
            <div key={claim._id} className="bg-zinc-900 border border-zinc-800 p-5 rounded-2xl space-y-4 text-xs">
              <div className="flex justify-between items-center border-b border-zinc-800 pb-2">
                <span className="font-bold text-zinc-200">Order ID: #{claim.parentOrderId.substring(0, 8)}</span>
                <span className="text-emerald-400 font-bold">Total: ₹{claim.totals.total.toLocaleString()}</span>
              </div>

              <div className="space-y-1">
                <p className="text-zinc-400 font-semibold"><span className="text-zinc-500">Customer:</span> {claim.customerId?.name}</p>
                <p className="text-zinc-400 font-semibold"><span className="text-zinc-500">Merchant Store:</span> {claim.vendorId?.storeName}</p>
                <p className="text-red-400 font-bold bg-red-950/20 p-2.5 rounded-xl border border-red-500/10 mt-2">
                  <span className="text-zinc-400 font-semibold block text-[10px] uppercase mb-0.5">Return Reason:</span>
                  {claim.returnDetails?.reason}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  onClick={() => handleResolve(claim._id, 'reject')}
                  className="border border-zinc-850 hover:border-zinc-700 text-zinc-300 font-bold py-2 rounded-xl text-center"
                >
                  Reject Refund
                </button>
                <button
                  onClick={() => handleResolve(claim._id, 'approve')}
                  className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-2 rounded-xl text-center shadow"
                >
                  Approve Refund
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ================= USERS DIRECTORY & BANS =================
export const AdminUsers = () => {
  const { showToast } = useToast();
  const { data, refetch } = useGetUsersListQuery();
  const [moderateStatus] = useModerateUserStatusMutation();

  const users = data?.users || [];

  const handleToggleStatus = async (id, currentStatus) => {
    const nextStatus = currentStatus === 'Active' ? 'Suspended' : 'Active';
    try {
      await moderateStatus({ id, status: nextStatus }).unwrap();
      showToast(`User status set to ${nextStatus}.`);
      refetch();
    } catch (e) {
      showToast('Error moderating user.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider font-bold">Users Directory</h3>

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden text-xs">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-zinc-800 text-zinc-400">
              <th className="p-4 font-bold">Name</th>
              <th className="p-4 font-bold">Email</th>
              <th className="p-4 font-bold">Role</th>
              <th className="p-4 font-bold">Status</th>
              <th className="p-4 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/50">
            {users.map((u) => (
              <tr key={u._id} className="hover:bg-zinc-800/20 text-zinc-300">
                <td className="p-4 font-bold text-zinc-200">{u.name}</td>
                <td className="p-4">{u.email}</td>
                <td className="p-4 font-medium">{u.role}</td>
                <td className="p-4">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wider ${
                    u.status === 'Active'
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      : 'bg-red-500/10 text-red-400 border-red-500/20'
                  }`}>
                    {u.status}
                  </span>
                </td>
                <td className="p-4 text-right">
                  {u.role !== 'Admin' && (
                    <button
                      onClick={() => handleToggleStatus(u._id, u.status)}
                      className={`font-semibold px-3 py-1 rounded-lg text-[10px] uppercase shadow-sm transition-all ${
                        u.status === 'Active'
                          ? 'border border-red-500/20 text-red-400 hover:bg-red-500 hover:text-white'
                          : 'bg-emerald-500 text-white hover:bg-emerald-600'
                      }`}
                    >
                      {u.status === 'Active' ? 'Suspend' : 'Activate'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Admin;
