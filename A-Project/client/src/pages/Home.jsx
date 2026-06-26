import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShoppingBag, ArrowRight, Star, Clock, ChevronRight } from 'lucide-react';
import { useGetProductsQuery } from '../features/products/productApiSlice.js';
import { useAddToCartMutation } from '../features/cart/cartApiSlice.js';
import { useToast } from '../components/Toast.jsx';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../features/auth/authSlice.js';

const Home = () => {
  const { showToast } = useToast();
  const user = useSelector(selectCurrentUser);

  // Flash sales countdown timer
  const [timeLeft, setTimeLeft] = useState({ hours: 4, minutes: 34, seconds: 12 });
  
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 };
        if (prev.minutes > 0) return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        if (prev.hours > 0) return { hours: prev.hours - 1, minutes: 59, seconds: 59 };
        clearInterval(timer);
        return prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch trending products
  const { data, isLoading } = useGetProductsQuery({ limit: 4, sort: 'popularity' });
  const [addToCart] = useAddToCartMutation();

  const handleAddToCart = async (product) => {
    if (!user) {
      // Offline/Guest Cart Merge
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

  const categories = [
    { name: 'Electronics', count: '14 Products', image: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=400' },
    { name: 'Fashion', count: '38 Products', image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=400' },
    { name: 'Home & Office', count: '24 Products', image: 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?q=80&w=400' },
    { name: 'Books', count: '12 Products', image: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?q=80&w=400' },
  ];

  return (
    <div className="space-y-16">
      {/* 1. Glassmorphic Hero Banner */}
      <section className="relative rounded-3xl overflow-hidden glass p-8 sm:p-16 flex flex-col justify-center items-start border border-zinc-200/10 shadow-2xl bg-gradient-to-tr from-zinc-900/40 via-zinc-900/10 to-emerald-500/5">
        <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/5 rounded-full filter blur-[80px]" />
        
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          className="max-w-xl space-y-6"
        >
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
            Exclusive Launch
          </span>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-none text-zinc-900 dark:text-zinc-100">
            Aesthetic items for digital creators.
          </h1>
          <p className="text-sm sm:text-base text-zinc-500 dark:text-zinc-400 leading-relaxed">
            VERTEX merges pure functional hardware with minimal design guidelines. Uncompromising quality, darkness first.
          </p>
          <div className="flex gap-4">
            <Link
              to="/products"
              className="bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold px-6 py-3 rounded-full flex items-center gap-2 shadow-lg shadow-emerald-500/20 transition-all"
            >
              <span>Explore Catalog</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </motion.div>
      </section>

      {/* 2. Category showcase */}
      <section className="space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">Browse by Category</h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">Curated hardware and fashion catalogs.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.map((cat, idx) => (
            <Link
              to={`/products?category=${cat.name}`}
              key={cat.name}
              className="group relative rounded-2xl overflow-hidden h-44 bg-zinc-900 border border-zinc-200/10 hover:border-emerald-500/30 transition-all flex flex-col justify-end p-6"
            >
              <img
                src={cat.image}
                alt={cat.name}
                className="absolute inset-0 w-full h-full object-cover opacity-35 group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent" />
              
              <div className="relative z-10 space-y-1">
                <h3 className="font-bold text-lg text-zinc-100 group-hover:text-emerald-400 transition-colors flex items-center gap-1">
                  <span>{cat.name}</span>
                  <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-all" />
                </h3>
                <p className="text-xs text-zinc-400 font-medium">{cat.count}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. Flash deals countdown */}
      <section className="rounded-2xl bg-zinc-900 border border-zinc-200/5 p-6 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <Clock className="w-8 h-8 text-emerald-400 animate-pulse" />
          <div>
            <h3 className="font-bold text-zinc-200">Limited-Time Flash Deals</h3>
            <p className="text-xs text-zinc-400">Restocking premium mechanical keys at flat rates.</p>
          </div>
        </div>

        {/* Timer display */}
        <div className="flex gap-3 text-center">
          {['hours', 'minutes', 'seconds'].map((unit) => (
            <div key={unit} className="bg-zinc-950 border border-zinc-800 rounded-lg p-2.5 w-16">
              <span className="font-bold text-lg text-emerald-400 block tracking-wider">
                {String(timeLeft[unit]).padStart(2, '0')}
              </span>
              <span className="text-[9px] uppercase tracking-wide text-zinc-500 font-semibold">{unit}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Trending catalog recommendations */}
      <section className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">Popular Releases</h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">High-rating developer essentials chosen by developers.</p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="animate-pulse flex flex-col gap-3">
                <div className="bg-zinc-900/60 aspect-square rounded-2xl border border-zinc-800" />
                <div className="h-4 bg-zinc-900/60 rounded w-2/3" />
                <div className="h-3 bg-zinc-900/60 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {data?.products?.map((prod) => (
              <div
                key={prod._id}
                className="group bg-white dark:bg-darkCard border border-zinc-200 dark:border-darkBorder rounded-2xl overflow-hidden hover:shadow-xl hover:border-emerald-500/25 transition-all duration-300 flex flex-col h-full"
              >
                {/* Image Wrap */}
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

                {/* Info */}
                <div className="p-5 flex flex-col flex-1 gap-2.5 justify-between">
                  <div className="space-y-1">
                    <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">{prod.brand}</p>
                    <Link to={`/products/${prod.slug}`} className="font-bold text-sm text-zinc-900 dark:text-zinc-100 group-hover:text-emerald-500 dark:group-hover:text-emerald-400 transition-colors block truncate">
                      {prod.title}
                    </Link>
                    
                    {/* Star ratings */}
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
      </section>
    </div>
  );
};

export default Home;
