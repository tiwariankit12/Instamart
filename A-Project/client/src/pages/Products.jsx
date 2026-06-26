import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Star, Search, Filter, X, ShoppingBag } from 'lucide-react';
import { useGetProductsQuery } from '../features/products/productApiSlice.js';
import { useAddToCartMutation } from '../features/cart/cartApiSlice.js';
import { useToast } from '../components/Toast.jsx';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../features/auth/authSlice.js';

const Products = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();
  const user = useSelector(selectCurrentUser);

  // Read URL query parameters
  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const rating = searchParams.get('rating') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = searchParams.get('page') || '1';

  // Filter input states
  const [minPriceInput, setMinPriceInput] = useState(minPrice);
  const [maxPriceInput, setMaxPriceInput] = useState(maxPrice);
  const [selectedRating, setSelectedRating] = useState(rating);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Fetch products with combined parameters
  const { data, isLoading } = useGetProductsQuery({
    search,
    category,
    minPrice,
    maxPrice,
    rating,
    sort,
    page,
    limit: 9,
  });

  const [addToCart] = useAddToCartMutation();

  // Sync inputs with URL changes
  useEffect(() => {
    setMinPriceInput(minPrice);
    setMaxPriceInput(maxPrice);
    setSelectedRating(rating);
  }, [minPrice, maxPrice, rating]);

  const updateParam = (key, value) => {
    const params = new URLSearchParams(searchParams);
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.set('page', '1'); // Reset page to 1 on filters modify
    setSearchParams(params);
  };

  const handleApplyPrice = (e) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams);
    if (minPriceInput) params.set('minPrice', minPriceInput);
    else params.delete('minPrice');
    
    if (maxPriceInput) params.set('maxPrice', maxPriceInput);
    else params.delete('maxPrice');

    params.set('page', '1');
    setSearchParams(params);
  };

  const handleClearFilters = () => {
    setSearchParams({});
    setMinPriceInput('');
    setMaxPriceInput('');
    setSelectedRating('');
  };

  const handleAddToCart = async (product) => {
    if (!user) {
      let guestCart = JSON.parse(localStorage.getItem('guestCart') || '[]');
      const matchIdx = guestCart.findIndex(item => item.productId === product._id);
      if (matchIdx > -1) {
        guestCart[matchIdx].quantity += 1;
      } else {
        guestCart.push({ productId: product._id, quantity: 1, variant: null });
      }
      localStorage.setItem('guestCart', JSON.stringify(guestCart));
      showToast(`"${product.title}" added to guest cart.`);
      return;
    }

    try {
      await addToCart({ productId: product._id, quantity: 1 }).unwrap();
      showToast(`"${product.title}" added to cart.`);
    } catch (e) {
      showToast('Error adding product to cart.', 'error');
    }
  };

  const categories = ['Electronics', 'Fashion', 'Home & Office', 'Books'];

  return (
    <div className="flex flex-col lg:flex-row gap-8">
      {/* 1. Mobile Filter Toggle */}
      <div className="lg:hidden flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-4 shrink-0">
        <button
          onClick={() => setSidebarOpen(true)}
          className="flex items-center gap-2 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 px-4 py-2 rounded-lg text-sm font-semibold"
        >
          <Filter className="w-4 h-4" /> Filters
        </button>
        <select
          value={sort}
          onChange={(e) => updateParam('sort', e.target.value)}
          className="bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 px-3 py-2 rounded-lg text-sm focus:outline-none"
        >
          <option value="newest">Newest</option>
          <option value="priceAsc">Price: Low to High</option>
          <option value="priceDesc">Price: High to Low</option>
          <option value="rating">Average Rating</option>
          <option value="popularity">Popularity</option>
        </select>
      </div>

      {/* 2. Filters Sidebar (Desktop sticky & Mobile drawer) */}
      <aside className={`w-full lg:w-64 space-y-6 shrink-0 lg:block ${
        sidebarOpen
          ? 'fixed inset-0 z-50 bg-white dark:bg-zinc-950 p-6 overflow-y-auto'
          : 'hidden'
      }`}>
        <div className="flex justify-between items-center lg:hidden">
          <h3 className="font-bold text-lg">Filters</h3>
          <button onClick={() => setSidebarOpen(false)} className="p-2 border border-zinc-200 dark:border-zinc-800 rounded-full">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Categories checklist */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Category</h4>
          <div className="flex flex-col gap-2">
            <button
              onClick={() => { updateParam('category', ''); setSidebarOpen(false); }}
              className={`text-left text-sm py-1 px-2 rounded-lg transition-colors ${
                !category ? 'bg-emerald-500/10 text-emerald-400 font-semibold' : 'text-zinc-500 hover:text-zinc-200'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => { updateParam('category', cat); setSidebarOpen(false); }}
                className={`text-left text-sm py-1 px-2 rounded-lg transition-colors ${
                  category === cat ? 'bg-emerald-500/10 text-emerald-400 font-semibold' : 'text-zinc-500 hover:text-zinc-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Price Slider/Filters */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Price Range (₹)</h4>
          <form onSubmit={handleApplyPrice} className="flex gap-2 items-center">
            <input
              type="number"
              placeholder="Min"
              value={minPriceInput}
              onChange={(e) => setMinPriceInput(e.target.value)}
              className="bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-1.5 w-full text-xs text-center focus:outline-none"
            />
            <span className="text-zinc-500">-</span>
            <input
              type="number"
              placeholder="Max"
              value={maxPriceInput}
              onChange={(e) => setMaxPriceInput(e.target.value)}
              className="bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-1.5 w-full text-xs text-center focus:outline-none"
            />
            <button type="submit" className="bg-zinc-900 dark:bg-zinc-800 border border-zinc-800 p-1.5 rounded-lg text-xs font-bold hover:bg-emerald-500 hover:text-white transition-colors">
              Go
            </button>
          </form>
        </div>

        {/* Star Rating Selection */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Minimum Rating</h4>
          <div className="flex flex-col gap-1.5">
            {[4, 3, 2].map((stars) => (
              <button
                key={stars}
                onClick={() => { updateParam('rating', String(stars)); setSidebarOpen(false); }}
                className={`text-left text-sm py-1 px-2 rounded-lg flex items-center gap-1.5 transition-colors ${
                  selectedRating === String(stars)
                    ? 'bg-emerald-500/10 text-emerald-400 font-semibold'
                    : 'text-zinc-500 hover:text-zinc-200'
                }`}
              >
                <div className="flex items-center">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i < stars ? 'fill-amber-400 text-amber-400' : 'text-zinc-600'
                      }`}
                    />
                  ))}
                </div>
                <span>& Up</span>
              </button>
            ))}
          </div>
        </div>

        {/* Clear buttons */}
        <button
          onClick={() => { handleClearFilters(); setSidebarOpen(false); }}
          className="w-full border border-dashed border-zinc-700/50 text-zinc-400 hover:text-zinc-200 py-2 rounded-xl text-xs font-semibold tracking-wide transition-colors"
        >
          Clear All Filters
        </button>
      </aside>

      {/* 3. Catalog Grid */}
      <div className="flex-1 space-y-6">
        {/* Desktop Top options */}
        <div className="hidden lg:flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-4">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Showing <span className="font-bold text-zinc-800 dark:text-zinc-200">{data?.products?.length || 0}</span> of{' '}
            <span className="font-bold text-zinc-800 dark:text-zinc-200">{data?.total || 0}</span> items
          </p>

          <select
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 px-3 py-1.5 rounded-lg text-xs focus:outline-none text-zinc-700 dark:text-zinc-300 font-medium"
          >
            <option value="newest">Newest First</option>
            <option value="priceAsc">Price: Low to High</option>
            <option value="priceDesc">Price: High to Low</option>
            <option value="rating">Rating Average</option>
            <option value="popularity">Popularity</option>
          </select>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="animate-pulse flex flex-col gap-3">
                <div className="bg-zinc-900/60 aspect-square rounded-2xl border border-zinc-800" />
                <div className="h-4 bg-zinc-900/60 rounded w-2/3" />
                <div className="h-3 bg-zinc-900/60 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : data?.products?.length === 0 ? (
          // Designed empty state
          <div className="text-center py-20 bg-zinc-900/10 border border-zinc-800/40 rounded-2xl flex flex-col items-center gap-4">
            <Search className="w-12 h-12 text-zinc-600" />
            <h3 className="font-bold text-zinc-300 text-lg">No Products Found</h3>
            <p className="text-sm text-zinc-500 max-w-sm">
              We couldn't find matches matching your filter options. Try resetting pricing or keyword filters.
            </p>
            <button
              onClick={handleClearFilters}
              className="bg-emerald-500 text-white hover:bg-emerald-600 text-xs font-semibold px-4 py-2 rounded-full shadow"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {data?.products?.map((prod) => (
              <div
                key={prod._id}
                className="group bg-white dark:bg-darkCard border border-zinc-200 dark:border-darkBorder rounded-2xl overflow-hidden hover:shadow-xl hover:border-emerald-500/25 transition-all duration-300 flex flex-col h-full"
              >
                <Link to={`/products/${prod.slug}`} className="block relative aspect-square bg-zinc-100 dark:bg-zinc-900 overflow-hidden">
                  <img
                    src={prod.images[0]}
                    alt={prod.title}
                    className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-300"
                  />
                  {prod.discountPrice && (
                    <span className="absolute top-3 left-3 bg-emerald-500 text-white font-bold text-[9px] uppercase tracking-wide px-2 py-0.5 rounded-full shadow">
                      Sale
                    </span>
                  )}
                </Link>

                <div className="p-5 flex flex-col flex-1 gap-2.5 justify-between">
                  <div className="space-y-1">
                    <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">{prod.brand}</p>
                    <Link to={`/products/${prod.slug}`} className="font-bold text-sm text-zinc-900 dark:text-zinc-100 group-hover:text-emerald-500 dark:group-hover:text-emerald-400 transition-colors block truncate">
                      {prod.title}
                    </Link>
                    <div className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-300">{prod.rating.toFixed(1)}</span>
                      <span className="text-[10px] text-zinc-400 font-medium">({prod.ratingCount})</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/60">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-bold text-zinc-900 dark:text-zinc-100 text-base">
                        ₹{(prod.discountPrice || prod.price).toLocaleString()}
                      </span>
                      {prod.discountPrice && (
                        <span className="text-xs text-zinc-400 line-through">
                          ₹{prod.price.toLocaleString()}
                        </span>
                      )}
                    </div>

                    <button
                      onClick={() => handleAddToCart(prod)}
                      className="p-2 bg-zinc-900 dark:bg-zinc-800 hover:bg-emerald-500 dark:hover:bg-emerald-500 text-zinc-100 hover:text-white rounded-xl transition-all shadow"
                    >
                      <ShoppingBag className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 4. Pagination */}
        {data?.pages > 1 && (
          <div className="flex items-center justify-center gap-2 pt-8 border-t border-zinc-200 dark:border-zinc-800">
            {[...Array(data.pages)].map((_, i) => (
              <button
                key={i}
                onClick={() => updateParam('page', String(i + 1))}
                className={`w-8 h-8 rounded-lg text-xs font-bold transition-colors ${
                  String(i + 1) === page
                    ? 'bg-emerald-500 text-white'
                    : 'bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {i + 1}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Products;
