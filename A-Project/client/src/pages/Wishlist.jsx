import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Trash2, ShoppingBag } from 'lucide-react';
import { useToast } from '../components/Toast.jsx';
import { useAddToCartMutation } from '../features/cart/cartApiSlice.js';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../features/auth/authSlice.js';
import axios from 'axios';

const Wishlist = () => {
  const { showToast } = useToast();
  const user = useSelector(selectCurrentUser);

  const [addToCart] = useAddToCartMutation();

  // For this portfolio demo, we retrieve wishlist items using a direct populate call or mock standard list
  // Let's implement a clean axios lookup
  const [wishlistItems, setWishlistItems] = React.useState([]);
  const [isLoading, setIsLoading] = React.useState(true);

  const fetchWishlist = React.useCallback(async () => {
    if (!user) {
      setIsLoading(false);
      return;
    }
    try {
      const res = await axios.get('/api/auth/profile/wishlist', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.data?.success) {
        setWishlistItems(res.data.wishlist || []);
      }
    } catch (e) {
      // fallback
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  React.useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  const handleRemove = async (productId) => {
    try {
      await axios.delete(`/api/auth/profile/wishlist/${productId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      showToast('Product removed from wishlist.');
      fetchWishlist();
    } catch (e) {
      showToast('Error removing product.', 'error');
    }
  };

  const handleAddToCart = async (product) => {
    try {
      await addToCart({ productId: product._id, quantity: 1 }).unwrap();
      showToast(`"${product.title}" moved to cart!`);
      // Optionally delete from wishlist after move
      handleRemove(product._id);
    } catch (e) {
      showToast('Failed to add item to cart.', 'error');
    }
  };

  if (isLoading) {
    return <div className="text-center py-20 text-sm text-zinc-400">Loading your wishlist...</div>;
  }

  if (!user) {
    return (
      <div className="text-center py-20 bg-zinc-900/10 border border-zinc-800/40 rounded-2xl flex flex-col items-center gap-4">
        <Heart className="w-12 h-12 text-zinc-600" />
        <h3 className="font-bold text-zinc-300 text-lg">Login Required</h3>
        <p className="text-sm text-zinc-500">Please sign in to manage and view your saved items.</p>
        <Link to="/login" className="bg-emerald-500 text-white font-semibold text-xs px-6 py-2.5 rounded-full shadow">
          Sign In
        </Link>
      </div>
    );
  }

  if (wishlistItems.length === 0) {
    return (
      <div className="text-center py-20 bg-zinc-900/10 border border-zinc-800/40 rounded-2xl flex flex-col items-center gap-4">
        <Heart className="w-12 h-12 text-zinc-600" />
        <h3 className="font-bold text-zinc-300 text-lg">Your Wishlist is Empty</h3>
        <p className="text-sm text-zinc-500">Keep track of products you like by clicking the heart button on details page.</p>
        <Link to="/products" className="bg-emerald-500 text-white font-semibold text-xs px-6 py-2.5 rounded-full shadow">
          Shop Products
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">My Wishlist</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
        {wishlistItems.map((prod) => (
          <div
            key={prod._id}
            className="group bg-white dark:bg-darkCard border border-zinc-200 dark:border-darkBorder rounded-2xl overflow-hidden hover:shadow-xl hover:border-emerald-500/25 transition-all duration-300 flex flex-col justify-between"
          >
            <div className="relative aspect-square bg-zinc-100 dark:bg-zinc-900 overflow-hidden">
              <img src={prod.images[0]} alt={prod.title} className="w-full h-full object-cover" />
              <button
                onClick={() => handleRemove(prod._id)}
                className="absolute top-3 right-3 p-2 bg-zinc-900/80 border border-zinc-800 rounded-full text-zinc-400 hover:text-red-400 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider">{prod.brand}</p>
                <Link to={`/products/${prod.slug}`} className="font-bold text-sm text-zinc-900 dark:text-zinc-100 hover:text-emerald-400 transition-colors block truncate mt-0.5">
                  {prod.title}
                </Link>
                <span className="font-bold text-emerald-400 text-sm mt-1 block">₹{prod.price.toLocaleString()}</span>
              </div>

              <button
                onClick={() => handleAddToCart(prod)}
                className="w-full bg-zinc-900 hover:bg-emerald-500 border border-zinc-800 text-zinc-200 hover:text-white font-bold py-2 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all shadow"
              >
                <ShoppingBag className="w-4 h-4" /> Add to Cart
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Wishlist;
