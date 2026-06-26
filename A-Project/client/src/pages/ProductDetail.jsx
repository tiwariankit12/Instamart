import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Star, ShieldCheck, Truck, ShoppingCart, Heart, AlertCircle, MessageSquare } from 'lucide-react';
import { useGetProductDetailQuery, useGetProductsQuery } from '../features/products/productApiSlice.js';
import { useGetProductReviewsQuery, useCreateReviewMutation } from '../features/reviews/reviewApiSlice.js';
import { useAddToCartMutation } from '../features/cart/cartApiSlice.js';
import { useToast } from '../components/Toast.jsx';
import { useSelector } from 'react-redux';
import { selectCurrentUser } from '../features/auth/authSlice.js';

const ProductDetail = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const user = useSelector(selectCurrentUser);

  // Fetch product detail populated with vendor details
  const { data, isLoading, error } = useGetProductDetailQuery(slug);
  const { data: reviewData, refetch: refetchReviews } = useGetProductReviewsQuery(data?.product?._id, { skip: !data?.product?._id });
  const [addToCart] = useAddToCartMutation();
  const [createReview] = useCreateReviewMutation();

  const product = data?.product;
  const vendor = data?.vendorProfile;

  // Selected state settings
  const [activeImage, setActiveImage] = useState('');
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewRating, setReviewRating] = useState(5);

  // Sync active photo and reset variant selection on product load
  useEffect(() => {
    if (product) {
      setActiveImage(product.images[0]);
      if (product.variants && product.variants.length > 0) {
        setSelectedVariant(product.variants[0]);
      } else {
        setSelectedVariant(null);
      }

      // Add to recently viewed localStorage cache
      const recent = JSON.parse(localStorage.getItem('recentlyViewed') || '[]');
      const filtered = recent.filter((s) => s !== slug);
      localStorage.setItem('recentlyViewed', JSON.stringify([slug, ...filtered].slice(0, 4)));
    }
  }, [product, slug]);

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-zinc-900 aspect-square rounded-2xl border border-zinc-800" />
          <div className="space-y-4">
            <div className="h-8 bg-zinc-900 rounded w-2/3" />
            <div className="h-4 bg-zinc-900 rounded w-1/3" />
            <div className="h-20 bg-zinc-900 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="text-center py-20 bg-zinc-900/10 border border-zinc-800 rounded-2xl flex flex-col items-center gap-3">
        <AlertCircle className="w-12 h-12 text-red-500" />
        <h3 className="font-bold text-zinc-300">Failed to load product details</h3>
        <p className="text-sm text-zinc-500">The product might have been unpublished or removed by the seller.</p>
        <Link to="/products" className="bg-emerald-500 text-white px-4 py-2 rounded-full text-xs font-semibold">Back to Shop</Link>
      </div>
    );
  }

  // Calculate dynamic price adjusted by variant additionals
  const basePrice = product.discountPrice || product.price;
  const currentPrice = basePrice + (selectedVariant?.additionalPrice || 0);
  const currentStock = selectedVariant ? selectedVariant.stock : product.stockQuantity;

  const handleAddToCart = async () => {
    if (currentStock === 0) return showToast('Out of stock.', 'warning');

    const variantPayload = selectedVariant
      ? { size: selectedVariant.size, color: selectedVariant.color, SKU: selectedVariant.SKU }
      : null;

    if (!user) {
      let guestCart = JSON.parse(localStorage.getItem('guestCart') || '[]');
      const matchIdx = guestCart.findIndex(item => 
        item.productId === product._id && 
        (!variantPayload || (item.variant && item.variant.size === variantPayload.size))
      );
      if (matchIdx > -1) {
        guestCart[matchIdx].quantity += quantity;
      } else {
        guestCart.push({ productId: product._id, quantity, variant: variantPayload });
      }
      localStorage.setItem('guestCart', JSON.stringify(guestCart));
      showToast('Item added to guest cart.');
      return;
    }

    try {
      await addToCart({
        productId: product._id,
        quantity,
        variant: variantPayload,
      }).unwrap();
      showToast('Successfully added to your shopping cart!');
    } catch (e) {
      showToast('Error adding item to cart.', 'error');
    }
  };

  const handleAddReview = async (e) => {
    e.preventDefault();
    if (!user) return showToast('You must log in to submit a review.', 'warning');
    if (!reviewComment.trim()) return showToast('Please enter review comment.', 'warning');

    try {
      await createReview({
        productId: product._id,
        rating: reviewRating,
        comment: reviewComment,
      }).unwrap();
      showToast('Review submitted successfully.');
      setReviewComment('');
      refetchReviews();
    } catch (err) {
      showToast(err?.data?.message || 'Error submitting review.', 'error');
    }
  };

  return (
    <div className="space-y-12">
      {/* 1. Main Grid details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
        {/* Pictures gallery */}
        <div className="space-y-4">
          <div className="aspect-square bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden relative flex items-center justify-center">
            <img src={activeImage} alt={product.title} className="w-full h-full object-cover" />
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {product.images.map((img, i) => (
              <button
                key={i}
                onClick={() => setActiveImage(img)}
                className={`w-20 h-20 bg-zinc-100 dark:bg-zinc-900 border rounded-xl overflow-hidden shrink-0 transition-all ${
                  activeImage === img
                    ? 'border-emerald-500 dark:border-emerald-400 border-2 scale-95'
                    : 'border-zinc-200 dark:border-zinc-800 hover:border-zinc-400'
                }`}
              >
                <img src={img} alt="thumb" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* Info detail and choices */}
        <div className="flex flex-col gap-6">
          <div className="space-y-2">
            <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">{product.brand}</p>
            <h1 className="text-3xl font-extrabold text-zinc-900 dark:text-zinc-100 leading-tight">{product.title}</h1>
            
            {/* Reviews count */}
            <div className="flex items-center gap-2">
              <div className="flex items-center">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${
                      i < Math.round(product.rating) ? 'fill-amber-400 text-amber-400' : 'text-zinc-600'
                    }`}
                  />
                ))}
              </div>
              <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-300">{product.rating.toFixed(1)}</span>
              <span className="text-xs text-zinc-400">({product.ratingCount} user reviews)</span>
            </div>
          </div>

          <div className="text-2xl font-black text-zinc-900 dark:text-zinc-100 flex items-baseline gap-2">
            <span>₹{currentPrice.toLocaleString()}</span>
            {product.discountPrice && (
              <span className="text-sm text-zinc-400 line-through font-normal">
                ₹{(product.price + (selectedVariant?.additionalPrice || 0)).toLocaleString()}
              </span>
            )}
          </div>

          <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed border-t border-zinc-200 dark:border-zinc-800 pt-4">
            {product.description}
          </p>

          {/* Variants Selector */}
          {product.variants && product.variants.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Select Variant / Switches</h4>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => (
                  <button
                    key={v._id}
                    onClick={() => setSelectedVariant(v)}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
                      selectedVariant?._id === v._id
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                        : 'border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-200'
                    }`}
                  >
                    {v.size} {v.color ? `(${v.color})` : ''}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Stock state */}
          <div className="space-y-1">
            <span className="text-xs text-zinc-400">Stock Availability:</span>
            {currentStock === 0 ? (
              <span className="text-xs font-bold text-red-400 block">Out of Stock</span>
            ) : currentStock <= 5 ? (
              <span className="text-xs font-bold text-amber-400 block">Only {currentStock} left in stock - order soon!</span>
            ) : (
              <span className="text-xs font-bold text-emerald-400 block">In Stock ({currentStock} available)</span>
            )}
          </div>

          {/* Actions panel */}
          <div className="flex gap-4 border-t border-zinc-200 dark:border-zinc-800 pt-6 mt-auto">
            {currentStock > 0 && (
              <div className="flex items-center bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3 py-2 text-zinc-500 hover:text-zinc-200 focus:outline-none"
                >
                  -
                </button>
                <span className="px-3 font-bold text-sm w-10 text-center">{quantity}</span>
                <button
                  onClick={() => setQuantity((q) => Math.min(currentStock, q + 1))}
                  className="px-3 py-2 text-zinc-500 hover:text-zinc-200 focus:outline-none"
                >
                  +
                </button>
              </div>
            )}

            <button
              onClick={handleAddToCart}
              disabled={currentStock === 0}
              className="flex-grow bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 px-6 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/10 transition-colors disabled:opacity-50"
            >
              <ShoppingCart className="w-5 h-5" />
              <span>Add to Cart</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. Vendor card summary */}
      {vendor && (
        <div className="rounded-2xl p-6 bg-zinc-900 border border-zinc-800/60 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4 text-center sm:text-left">
            <div className="w-14 h-14 rounded-full overflow-hidden bg-zinc-800 border border-zinc-700 flex items-center justify-center shrink-0">
              {vendor.logo ? <img src={vendor.logo} alt="logo" className="w-full h-full object-cover" /> : 'S'}
            </div>
            <div>
              <h3 className="font-bold text-zinc-200">{vendor.storeName}</h3>
              <p className="text-xs text-zinc-400 mt-1 max-w-sm">{vendor.description}</p>
            </div>
          </div>
          
          <div className="flex gap-4 shrink-0">
            <Link
              to={`/products?vendorId=${product.vendorId._id}`}
              className="border border-zinc-700 hover:border-zinc-500 text-zinc-300 font-semibold text-xs px-4 py-2 rounded-xl transition-all"
            >
              Visit Store
            </Link>
            <Link
              to={`/vendor/chat?userId=${product.vendorId._id}`}
              className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 hover:bg-emerald-500 hover:text-white font-semibold text-xs px-4 py-2 rounded-xl transition-all"
            >
              Chat Seller
            </Link>
          </div>
        </div>
      )}

      {/* 3. Review Lists & Review Entry */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Reviews sheet */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">Product Reviews</h2>
          {reviewData?.reviews?.length === 0 ? (
            <p className="text-sm text-zinc-500 italic">No reviews submitted yet for this product.</p>
          ) : (
            <div className="space-y-4">
              {reviewData?.reviews?.map((rev) => (
                <div key={rev._id} className="border-b border-zinc-200 dark:border-zinc-800 pb-4 flex flex-col gap-2">
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full overflow-hidden bg-zinc-800 border border-zinc-700 flex items-center justify-center text-[10px] font-bold text-zinc-400">
                        {rev.customerId.profilePhoto ? <img src={rev.customerId.profilePhoto} alt="pic" className="w-full h-full object-cover" /> : 'C'}
                      </div>
                      <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">{rev.customerId.name}</span>
                      {rev.isVerifiedPurchase && (
                        <span className="text-[9px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                          <ShieldCheck className="w-3 h-3" /> Verified Buy
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-0.5">
                      {[...Array(5)].map((_, idx) => (
                        <Star
                          key={idx}
                          className={`w-3 h-3 ${
                            idx < rev.rating ? 'fill-amber-400 text-amber-400' : 'text-zinc-600'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <p className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed pl-8">
                    {rev.comment}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Post review block */}
        <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800/60 self-start">
          <h3 className="font-bold text-sm text-zinc-200 uppercase tracking-wide mb-4">Write a Review</h3>
          {user ? (
            <form onSubmit={handleAddReview} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Rating (Stars)</label>
                <div className="flex gap-1.5 mt-1">
                  {[1, 2, 3, 4, 5].map((stars) => (
                    <button
                      key={stars}
                      type="button"
                      onClick={() => setReviewRating(stars)}
                      className="p-1 focus:outline-none"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          stars <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-zinc-700'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Review Comment</label>
                <textarea
                  placeholder="Share details of your experience with this hardware..."
                  required
                  rows={4}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl mt-1 py-2 px-3 text-sm focus:outline-none focus:border-emerald-500 text-zinc-200 resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-2 rounded-xl text-xs uppercase tracking-wide shadow"
              >
                Submit Review
              </button>
            </form>
          ) : (
            <div className="text-center py-4 space-y-3">
              <p className="text-xs text-zinc-400">You must log in to submit a review.</p>
              <Link to="/login" className="bg-emerald-500 text-white font-semibold text-xs px-4 py-1.5 rounded-full inline-block">
                Sign In
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductDetail;
