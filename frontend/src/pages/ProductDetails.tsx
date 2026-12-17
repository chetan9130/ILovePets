import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useParams, useNavigate } from "react-router-dom";
import axios from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { ShoppingCart, ArrowLeft, Zap, Package, Star, MessageSquare, ShieldCheck, Heart } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { API_URL as API, formatImageUrl } from "@/lib/utils";

interface Review {
  _id: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface Product {
  _id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  stock: number;
  imageUrl: string;
  reviews?: Review[];
}

const ProductDetails = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);

  // Review states
  const [user, setUser] = useState<any>(null);
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    // Get logged in user details
    try {
      const stored = localStorage.getItem("user");
      if (stored && stored !== "undefined") {
        setUser(JSON.parse(stored));
      }
    } catch (e) {
      console.error("Failed to parse user session", e);
    }
  }, []);

  useEffect(() => {
    axios
      .get(`${API}/products/${id}`)
      .then((res) => setProduct(res.data))
      .catch(() =>
        toast({
          title: "Product not found",
          variant: "destructive",
        })
      )
      .finally(() => setLoading(false));
  }, [id]);

  const addToCart = () => {
    if (!product) return;

    const cart = JSON.parse(localStorage.getItem("cart") || "[]");
    const exists = cart.find((i: any) => i._id === product._id);

    if (exists) exists.qty += 1;
    else cart.push({ ...product, qty: 1 });

    localStorage.setItem("cart", JSON.stringify(cart));
    toast({ title: "Added to cart 🛒" });
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    if (!user?._id) {
      toast({ title: "Please login to write a review", variant: "destructive" });
      return;
    }
    if (!newComment.trim()) {
      toast({ title: "Comment cannot be empty", variant: "destructive" });
      return;
    }

    setSubmittingReview(true);
    try {
      const res = await axios.post(`${API}/products/${product._id}/reviews`, {
        userId: user._id,
        userName: `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.email,
        rating: newRating,
        comment: newComment,
      });

      setProduct(res.data);
      setNewComment("");
      setNewRating(5);
      toast({ title: "Review submitted successfully! 🎉" });
    } catch (err: any) {
      toast({
        title: "Failed to submit review",
        description: err.response?.data?.error || "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col items-center justify-center p-6 text-center space-y-4">
        <p className="text-gray-500 font-medium">Fetching product details...</p>
      </div>
    );
  }
  if (!product) return null;

  const reviews = product.reviews || [];
  const totalReviews = reviews.length;
  const avgRating = totalReviews > 0 
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews).toFixed(1)
    : "0.0";

  const renderStars = (ratingNum: number, size = 14) => {
    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((s) => (
          <Star
            key={s}
            size={size}
            className={s <= ratingNum ? "text-amber-500 fill-amber-500" : "text-gray-300 dark:text-gray-650"}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-tr from-white via-blue-50/20 to-sky-100/10 dark:from-gray-955 dark:via-gray-900 dark:to-blue-955/20 flex flex-col font-sans">
      <Helmet>
        <title>{product ? `${product.name} | Buy online | ILovePets` : "Product Details | ILovePets"}</title>
      </Helmet>
      <Header />

      {/* Decorative Blur Blobs */}
      <div className="absolute inset-0 overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[15%] right-[10%] w-[30rem] h-[30rem] rounded-full bg-blue-100/30 dark:bg-blue-900/10 blur-3xl" />
        <div className="absolute bottom-[20%] left-[5%] w-[25rem] h-[25rem] rounded-full bg-cyan-50/20 dark:bg-cyan-955/10 blur-3xl" />
      </div>

      <main className="flex-grow pt-28 pb-16 px-4 max-w-6xl mx-auto w-full space-y-6">
        
        {/* Navigation / Back Button */}
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-gray-500 hover:text-osc-blue bg-white/40 dark:bg-gray-850 hover:bg-white dark:hover:bg-gray-800 border border-gray-100/50 dark:border-gray-800 rounded-full transition-all duration-200"
        >
          <ArrowLeft size={14} /> Back to Catalog
        </button>

        {/* DETAILS GRID */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          
          {/* LEFT: Product Image Card */}
          <div className="md:col-span-6 relative overflow-hidden bg-white/45 dark:bg-gray-850 rounded-xl border border-white/40 dark:border-gray-800 shadow-sm p-4">
            <div className="w-full h-[400px] md:h-[450px] rounded-xl overflow-hidden bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
              {product.imageUrl ? (
                <img
                  src={formatImageUrl(product.imageUrl, API)}
                  className="w-full h-full object-cover hover:scale-102 transition-transform duration-300"
                  alt={product.name}
                />
              ) : (
                <Package className="w-16 h-16 text-gray-300 dark:text-gray-700" />
              )}
            </div>
          </div>

          {/* RIGHT: Product Specs & Actions */}
          <div className="md:col-span-6 space-y-6">
            
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 text-[10px] font-bold bg-blue-50/80 dark:bg-blue-950/30 text-osc-blue border border-blue-150/40 rounded-full uppercase tracking-wider">
                  {product.category}
                </span>
                
                {/* Stock Indicator dot */}
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/60 dark:bg-gray-900/60 border border-gray-100 dark:border-gray-800 text-[10px] font-bold">
                  <span className={`w-2 h-2 rounded-full ${product.stock > 0 ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
                  {product.stock > 0 ? `${product.stock} In Stock` : 'Out of Stock'}
                </span>
              </div>

              <h1 className="text-3xl md:text-4xl font-extrabold font-sora text-osc-slate dark:text-white leading-tight">
                {product.name}
              </h1>

              {totalReviews > 0 ? (
                <div className="flex items-center gap-2">
                  {renderStars(Math.round(Number(avgRating)), 16)}
                  <span className="text-sm font-black text-osc-slate dark:text-white">{avgRating}</span>
                  <span className="text-xs text-gray-400 font-semibold">({totalReviews} customer reviews)</span>
                </div>
              ) : (
                <span className="text-xs text-gray-400 font-semibold block">No customer ratings yet</span>
              )}
            </div>

            {/* Price section */}
            <div className="p-6 rounded-xl bg-white/40 dark:bg-gray-850 border border-white/40 dark:border-gray-800 shadow-sm space-y-4">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">Best Purchase Price</span>
                <span className="text-4xl font-black text-osc-slate dark:text-white font-sora">
                  ${product.price.toLocaleString()}
                </span>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={addToCart}
                  disabled={product.stock <= 0}
                  className="flex-1 py-3.5 rounded-2xl border border-gray-200/80 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-750 dark:text-gray-300 text-sm font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                  <ShoppingCart size={16} className="text-osc-blue" /> Add to Cart
                </button>

                <button
                  onClick={() => {
                    addToCart();
                    navigate("/cart");
                  }}
                  disabled={product.stock <= 0}
                  className="flex-1 py-3.5 rounded-2xl bg-gradient-to-tr from-osc-blue to-osc-cyan text-white text-sm font-bold flex items-center justify-center gap-2 hover:opacity-95 transition-opacity disabled:opacity-50 shadow-md shadow-blue-500/10"
                >
                  <Zap size={16} /> Buy Now
                </button>
              </div>
            </div>

            {/* Description & Attributes */}
            <div className="space-y-4">
              <h3 className="font-extrabold text-osc-slate dark:text-white text-base">Product Highlights</h3>
              <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed font-medium">
                {product.description || "Detailed specifications not provided. Please consult manufacturer catalog details."}
              </p>
              
              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-2xl bg-white/30 dark:bg-gray-900/30 border border-gray-100/50 dark:border-gray-800 flex items-center gap-3">
                  <ShieldCheck size={20} className="text-osc-blue shrink-0" />
                  <div>
                    <h5 className="font-bold text-xs text-osc-slate dark:text-white">100% Genuine</h5>
                    <p className="text-[10px] text-gray-450">Official vendor sourced</p>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white/30 dark:bg-gray-900/30 border border-gray-100/50 dark:border-gray-800 flex items-center gap-3">
                  <Heart size={20} className="text-red-500 shrink-0" />
                  <div>
                    <h5 className="font-bold text-xs text-osc-slate dark:text-white">Pet Friendly</h5>
                    <p className="text-[10px] text-gray-455">Nutritionist approved</p>
                  </div>
                </div>
              </div>

              {/* Payment Methods Available Banner */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-50/70 to-indigo-50/70 dark:from-blue-950/20 dark:to-indigo-950/20 border border-blue-100/60 dark:border-blue-900/30 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-green-500" />
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Payment Options: Online UPI / Cards & Cash on Delivery (COD)
                  </p>
                </div>
                <p className="text-[11px] text-gray-500">
                  Instant secure payment via Razorpay (GPay, PhonePe, Cards) or pay upon doorstep arrival. 7 Days Replacement guaranteed.
                </p>
              </div>
            </div>

          </div>

        </div>

        {/* REVIEWS BLOCK */}
        <hr className="my-12 border-gray-100 dark:border-gray-800" />

        <div className="space-y-8">
          <h2 className="text-2xl font-bold font-sora text-osc-slate dark:text-white flex items-center gap-2">
            <MessageSquare className="text-osc-blue" size={22} /> Customer Reviews ({totalReviews})
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* LEFT: Review Stats & Review Form */}
            <div className="lg:col-span-4 space-y-6">
              
              {/* Rating Summary Card */}
              <div className="glass-card p-6 border border-white/40 dark:border-gray-700/20 text-center space-y-3">
                <span className="text-gray-400 dark:text-gray-500 text-xs font-bold uppercase tracking-wider block">Average Rating</span>
                <div className="text-5xl font-extrabold text-osc-slate dark:text-white font-sora">
                  {avgRating}
                </div>
                <div className="flex justify-center">
                  {renderStars(Math.round(Number(avgRating)), 18)}
                </div>
                <span className="text-xs text-gray-450 dark:text-gray-500 font-semibold block">Based on {totalReviews} {totalReviews === 1 ? 'review' : 'reviews'}</span>
              </div>

              {/* Add review form */}
              <div className="glass-card p-6 border border-white/40 dark:border-gray-700/20 space-y-4">
                <h3 className="font-bold text-base text-osc-slate dark:text-white border-b border-gray-100 dark:border-gray-800 pb-2">
                  Write a Review
                </h3>
                
                {user ? (
                  <form onSubmit={handleAddReview} className="space-y-4">
                    {/* Rating Selection */}
                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                        Your Rating
                      </label>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <button
                            key={s}
                            type="button"
                            onClick={() => setNewRating(s)}
                            className="p-0.5 hover:scale-110 transition-transform focus:outline-none"
                          >
                            <Star
                              size={24}
                              className={s <= newRating ? "text-amber-500 fill-amber-500" : "text-gray-300 dark:text-gray-700"}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Comment text area */}
                    <div className="space-y-1.5">
                      <label htmlFor="comment" className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                        Comments
                      </label>
                      <textarea
                        id="comment"
                        placeholder="What did you think of this product? Share your experience..."
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        rows={3}
                        className="w-full px-4 py-3 rounded-lg border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-450 focus:outline-none focus:ring-2 focus:ring-osc-blue/20 transition-all duration-200 text-xs font-semibold h-24 resize-none"
                        required
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={submittingReview}
                      className="w-full flex items-center justify-center gap-1.5 text-xs font-bold py-3.5 rounded-lg transform hover:scale-[1.01] transition-transform shadow-lg shadow-blue-500/10"
                    >
                      {submittingReview ? "Submitting..." : "Submit Review"}
                    </Button>
                  </form>
                ) : (
                  <div className="text-center py-4 space-y-3">
                    <p className="text-xs text-gray-500">Sign in to share your feedback for this product.</p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate("/login")}
                      className="text-xs font-bold rounded-xl"
                    >
                      Login Now
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT: User Reviews Card List */}
            <div className="lg:col-span-8 space-y-4">
              {reviews.length === 0 ? (
                <div className="glass-card p-12 text-center border border-white/40 dark:border-gray-700/20 text-gray-400 dark:text-gray-500 text-sm">
                  <Star size={32} className="mx-auto mb-3 opacity-30" />
                  No reviews yet. Be the first to share your thoughts!
                </div>
              ) : (
                <div className="space-y-4 max-h-[520px] overflow-y-auto pr-1">
                  {reviews.map((rev) => {
                    const initials = rev.userName
                      ? rev.userName.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
                      : "?";
                    return (
                      <div 
                        key={rev._id} 
                        className="glass-card p-5 border border-white/40 dark:border-gray-700/20 flex gap-4 items-start hover:shadow-md transition-shadow duration-200"
                      >
                        {/* Avatar */}
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-osc-blue/10 to-osc-cyan/10 border border-osc-blue/10 flex items-center justify-center text-xs font-extrabold text-osc-blue shrink-0">
                          {initials}
                        </div>

                        <div className="space-y-1.5 flex-grow min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                            <span className="font-bold text-sm text-osc-slate dark:text-white truncate">
                              {rev.userName}
                            </span>
                            <span className="text-[10px] text-gray-400 dark:text-gray-500 font-semibold uppercase">
                              {new Date(rev.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                            </span>
                          </div>
                          
                          <div>{renderStars(rev.rating)}</div>
                          
                          <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed font-medium mt-1">
                            {rev.comment}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>
        </div>

      </main>

      <Footer />
    </div>
  );
};

export default ProductDetails;
