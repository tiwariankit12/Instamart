import React, { useState } from 'react';
import {
  useGetVendorProfileQuery,
  useUpdateVendorProfileMutation,
  useGetVendorOrdersQuery,
  useGetVendorAnalyticsQuery,
  useRequestPayoutMutation,
} from '../features/vendor/vendorApiSlice.js';
import {
  useGetProductsQuery,
  useCreateProductMutation,
  useUpdateProductMutation,
  useDeleteProductMutation,
} from '../features/products/productApiSlice.js';
import { useToast } from '../components/Toast.jsx';
import { Package, DollarSign, ListOrdered, Settings, Plus, Trash2, ArrowUpRight, BarChart2 } from 'lucide-react';
import axios from 'axios';

// ================= VENDOR DASHBOARD WRAPPER =================
const Vendor = () => {
  const { showToast } = useToast();
  
  // Dashboard Sub-components routing simulation (sub-tabs)
  // Options: 'overview', 'products', 'orders', 'settings'
  const [activeTab, setActiveTab] = useState('overview');

  return (
    <div className="space-y-6">
      {activeTab === 'overview' && <VendorOverview />}
      {activeTab === 'products' && <VendorProducts />}
      {activeTab === 'orders' && <VendorOrders />}
      {activeTab === 'settings' && <VendorSettings />}
    </div>
  );
};

// ================= OVERVIEW / ANALYTICS =================
export const VendorOverview = () => {
  const { data, isLoading } = useGetVendorAnalyticsQuery();
  const [requestPayout, { isLoading: isPaying }] = useRequestPayoutMutation();
  const { showToast } = useToast();

  const stats = data?.analytics;

  const handlePayout = async () => {
    try {
      const res = await requestPayout().unwrap();
      showToast(res.message || 'Payout processed.');
    } catch (e) {
      showToast(e?.data?.message || 'Error processing payout.', 'error');
    }
  };

  if (isLoading) return <div className="text-zinc-500">Loading sales summary...</div>;

  // Render SVG Sparkline
  const chartPoints = stats?.salesChart || [];
  const maxVal = chartPoints.length > 0 ? Math.max(...chartPoints.map((p) => p.revenue), 1000) : 1000;
  const svgWidth = 500;
  const svgHeight = 120;
  const pointsString = chartPoints
    .map((point, index) => {
      const x = (index / (chartPoints.length - 1 || 1)) * svgWidth;
      const y = svgHeight - (point.revenue / maxVal) * (svgHeight - 20) - 10;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <div className="space-y-8">
      {/* Analytics stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-2">
          <span className="text-xs text-zinc-400 font-bold uppercase tracking-wider">Gross Revenue</span>
          <h2 className="text-2xl font-black text-emerald-400">₹{stats?.totalRevenue?.toLocaleString() || 0}</h2>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-2">
          <span className="text-xs text-zinc-400 font-bold uppercase tracking-wider">Total Units Sold</span>
          <h2 className="text-2xl font-black text-zinc-200">{stats?.totalUnits || 0} items</h2>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-2 flex justify-between items-center">
          <div>
            <span className="text-xs text-zinc-400 font-bold uppercase tracking-wider">Payout Balance</span>
            <h2 className="text-2xl font-black text-emerald-400">₹{stats?.payoutBalance?.toLocaleString() || 0}</h2>
          </div>
          {stats?.payoutBalance > 0 && (
            <button
              onClick={handlePayout}
              disabled={isPaying}
              className="bg-emerald-500 text-white font-bold text-xs px-4 py-2 rounded-xl flex items-center gap-1 shadow-lg shadow-emerald-500/10 hover:bg-emerald-600 disabled:opacity-50"
            >
              <span>Payout</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* SVG Sales Line Chart */}
      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-4">
        <h3 className="text-sm font-bold text-zinc-300 flex items-center gap-2">
          <BarChart2 className="w-4 h-4 text-emerald-400" /> Sales Trend
        </h3>
        {chartPoints.length < 2 ? (
          <p className="text-xs text-zinc-500 italic py-10 text-center">Fulfill order checkouts to plot charts.</p>
        ) : (
          <div className="w-full overflow-hidden">
            <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-36 text-emerald-500">
              {/* Grid Lines */}
              <line x1="0" y1="10" x2={svgWidth} y2="10" stroke="#1E1E24" strokeWidth="1" />
              <line x1="0" y1={svgHeight - 10} x2={svgWidth} y2={svgHeight - 10} stroke="#1E1E24" strokeWidth="1" />
              
              {/* Glow Area */}
              <path
                d={`M 0,${svgHeight} L ${pointsString} L ${svgWidth},${svgHeight} Z`}
                fill="rgba(16, 185, 129, 0.05)"
              />
              {/* Line */}
              <polyline
                fill="none"
                stroke="#10B981"
                strokeWidth="2.5"
                points={pointsString}
              />
            </svg>
          </div>
        )}
      </div>

      {/* Top 5 Products list */}
      <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl space-y-4">
        <h3 className="text-sm font-bold text-zinc-300">Top Performing Products</h3>
        {stats?.topProducts?.length === 0 ? (
          <p className="text-xs text-zinc-500 italic py-4">No completed orders data.</p>
        ) : (
          <div className="divide-y divide-zinc-800">
            {stats?.topProducts?.map((p, idx) => (
              <div key={idx} className="flex justify-between py-3 text-xs">
                <span className="font-semibold text-zinc-200">{p.name}</span>
                <span className="text-emerald-400 font-bold">{p.units} units sold</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// ================= PRODUCTS LIST & CRUD =================
export const VendorProducts = () => {
  const { showToast } = useToast();

  // Load products list for this vendor
  const { data, refetch } = useGetProductsQuery({ vendorId: localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')).id : '' });
  const [createProduct, { isLoading: isCreating }] = useCreateProductMutation();
  const [deleteProduct] = useDeleteProductMutation();

  const [showAddModal, setShowAddModal] = useState(false);
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [category, setCategory] = useState('Electronics');
  const [subcategory, setSubcategory] = useState('Keyboards');
  const [description, setDescription] = useState('');

  const handleAddProduct = async (e) => {
    e.preventDefault();
    if (!title || !price || !stock) return;

    try {
      await createProduct({
        title,
        price: Number(price),
        stockQuantity: Number(stock),
        category,
        subcategory,
        description,
      }).unwrap();
      showToast('Product added to catalog.');
      setShowAddModal(false);
      setTitle('');
      setPrice('');
      setStock('');
      setDescription('');
      refetch();
    } catch (err) {
      showToast(err?.data?.message || 'Error creating product.', 'error');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product from catalog?')) return;
    try {
      await deleteProduct(id).unwrap();
      showToast('Product deleted.');
      refetch();
    } catch (e) {
      showToast('Error deleting product.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Catalog Inventory</h3>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-emerald-500 text-white hover:bg-emerald-600 px-4 py-2 rounded-xl text-xs font-bold shadow-md flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-800 text-zinc-400">
              <th className="p-4 font-bold">Product</th>
              <th className="p-4 font-bold">Category</th>
              <th className="p-4 font-bold">Price</th>
              <th className="p-4 font-bold">Stock</th>
              <th className="p-4 font-bold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/50">
            {data?.products?.map((prod) => (
              <tr key={prod._id} className="hover:bg-zinc-800/20 text-zinc-300">
                <td className="p-4 font-bold text-zinc-100 flex items-center gap-3">
                  <img src={prod.images[0]} alt="p" className="w-8 h-8 rounded-lg object-cover" />
                  <span className="truncate max-w-[200px]">{prod.title}</span>
                </td>
                <td className="p-4">{prod.category}</td>
                <td className="p-4 font-semibold text-emerald-400">₹{prod.price.toLocaleString()}</td>
                <td className="p-4 font-medium">{prod.stockQuantity} remaining</td>
                <td className="p-4 text-right">
                  <button onClick={() => handleDelete(prod._id)} className="text-red-400 hover:text-red-300 p-2">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Product Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl w-full max-w-md space-y-4">
            <h4 className="font-bold text-zinc-200">New Catalog Item</h4>
            <form onSubmit={handleAddProduct} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Product Title</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="E.g. Mechanical Tactile Keyboard"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg mt-1 py-1.5 px-3 text-zinc-200 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg mt-1 py-1.5 px-3 text-zinc-200 focus:outline-none"
                  >
                    <option value="Electronics">Electronics</option>
                    <option value="Fashion">Fashion</option>
                    <option value="Home & Office">Home & Office</option>
                    <option value="Books">Books</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Price (₹)</label>
                  <input
                    type="number"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="6999"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg mt-1 py-1.5 px-3 text-zinc-200 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Initial Stock</label>
                  <input
                    type="number"
                    required
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    placeholder="10"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg mt-1 py-1.5 px-3 text-zinc-200 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Key specifications, items dimensions, switches tactile brown details..."
                  rows={3}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg mt-1 py-1.5 px-3 text-zinc-200 focus:outline-none resize-none"
                />
              </div>

              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setShowAddModal(false)} className="border border-zinc-700 px-4 py-1.5 rounded-lg">Cancel</button>
                <button type="submit" disabled={isCreating} className="bg-emerald-500 text-white px-4 py-1.5 rounded-lg font-bold">Add Item</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// ================= INCOMING SUB-ORDERS =================
export const VendorOrders = () => {
  const { showToast } = useToast();

  const { data, refetch } = useGetVendorOrdersQuery();
  const [updateStatus, { isLoading: isUpdating }] = useUpdateOrderStatusMutation();

  const orders = data?.orders || [];

  const handleMarkPacked = async (orderId) => {
    try {
      await updateStatus({ id: orderId, status: 'Packed', note: 'Marked packed by seller.' }).unwrap();
      showToast('Order marked Packed! Entered proximity assignment pool.');
      refetch();
    } catch (e) {
      showToast('Error packing order.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Incoming orders</h3>

      {orders.length === 0 ? (
        <p className="text-zinc-500 text-xs italic py-4">No orders received yet.</p>
      ) : (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden text-xs">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-400">
                <th className="p-4 font-bold">Order ID</th>
                <th className="p-4 font-bold">Customer</th>
                <th className="p-4 font-bold">Items count</th>
                <th className="p-4 font-bold">Sub-Total</th>
                <th className="p-4 font-bold">Status</th>
                <th className="p-4 font-bold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/50">
              {orders.map((order) => (
                <tr key={order._id} className="hover:bg-zinc-800/20 text-zinc-300">
                  <td className="p-4 font-semibold text-zinc-100">#{order.parentOrderId.substring(0, 8)}</td>
                  <td className="p-4">{order.customerId?.name}</td>
                  <td className="p-4 font-medium">{order.items.length} items</td>
                  <td className="p-4 text-emerald-400 font-bold">₹{order.totals.total.toLocaleString()}</td>
                  <td className="p-4">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase tracking-wider ${
                      order.orderStatus === 'Delivered'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                    }`}>
                      {order.orderStatus}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    {order.orderStatus === 'Confirmed' && (
                      <button
                        onClick={() => handleMarkPacked(order._id)}
                        disabled={isUpdating}
                        className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-3 py-1 rounded-lg text-[10px] uppercase shadow-sm disabled:opacity-50"
                      >
                        Mark Packed
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// ================= CUSTOMIZATIONS SETTINGS =================
export const VendorSettings = () => {
  const { data, refetch } = useGetVendorProfileQuery();
  const [updateProfile, { isLoading: isUpdating }] = useUpdateVendorProfileMutation();
  const { showToast } = useToast();

  const profile = data?.profile;

  const [storeName, setStoreName] = useState(profile?.storeName || '');
  const [description, setDescription] = useState(profile?.description || '');
  const [returnPolicy, setReturnPolicy] = useState(profile?.policies?.return || '');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!storeName) return;

    try {
      const formData = new FormData();
      formData.append('storeName', storeName);
      formData.append('description', description);
      formData.append('policies', JSON.stringify({ return: returnPolicy }));

      await updateProfile(formData).unwrap();
      showToast('Store settings updated successfully.');
      refetch();
    } catch (err) {
      showToast('Error updating store customizations.', 'error');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-4 text-xs max-w-md">
      <h3 className="font-bold text-sm text-zinc-300 uppercase tracking-wide">Store Details</h3>
      
      <div>
        <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Store Brand Name</label>
        <input
          type="text"
          required
          value={storeName}
          onChange={(e) => setStoreName(e.target.value)}
          className="w-full bg-zinc-950 border border-zinc-800 rounded-lg mt-1 py-1.5 px-3 text-zinc-200 focus:outline-none"
        />
      </div>

      <div>
        <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Banner Description</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="w-full bg-zinc-950 border border-zinc-800 rounded-lg mt-1 py-1.5 px-3 text-zinc-200 focus:outline-none resize-none"
        />
      </div>

      <div>
        <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Return Guidelines</label>
        <input
          type="text"
          value={returnPolicy}
          onChange={(e) => setReturnPolicy(e.target.value)}
          className="w-full bg-zinc-950 border border-zinc-800 rounded-lg mt-1 py-1.5 px-3 text-zinc-200 focus:outline-none"
        />
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={isUpdating}
          className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-2 px-6 rounded-lg shadow disabled:opacity-50"
        >
          {isUpdating ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
    </form>
  );
};

export default Vendor;
