import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import axios from "@/lib/axios";
import { ShoppingCart, Package, Zap, Search, ArrowUpDown, ChevronLeft, ChevronRight, HeartPulse, Scissors, Tag, Gamepad2, UtensilsCrossed, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useNavigate, useSearchParams } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { API_URL as API, formatImageUrl } from "@/lib/utils";

interface Product {
  _id: string;
  vendorId: string;
  name: string;
  description: string;
  category: string;
  price: number;
  stock: number;
  imageUrl: string;
  qty?: number;
}

const PetStore = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter and Search states (seeded from ?q= and ?category= set by the header search / home categories)
  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") || "");
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get("category") || "All");

  useEffect(() => {
    setSearchQuery(searchParams.get("q") || "");
    setSelectedCategory(searchParams.get("category") || "All");
  }, [searchParams]);
  const [sortBy, setSortBy] = useState("default");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const productsPerPage = 8;

  const categories = [
    { name: "All", icon: null },
    { name: "Food", icon: <UtensilsCrossed size={14} /> },
    { name: "Toys", icon: <Gamepad2 size={14} /> },
    { name: "Accessories", icon: <Tag size={14} /> },
    { name: "Health", icon: <Shield size={14} /> },
    { name: "Grooming", icon: <Scissors size={14} /> }
  ];

  /* ================= CART STORAGE ================= */
  useEffect(() => {
    const saved = localStorage.getItem("cart");
    if (saved) setCart(JSON.parse(saved));
  }, []);

  const saveCart = (newCart: Product[]) => {
    setCart(newCart);
    localStorage.setItem("cart", JSON.stringify(newCart));
    window.dispatchEvent(new Event("cartUpdated"));
  };

  /* ================= FETCH PRODUCTS ================= */
  useEffect(() => {
    setLoading(true);
    axios
      .get(`${API}/products`)
      .then((res) => setProducts(res.data))
      .catch(() =>
        toast({
          title: "Failed to load products",
          variant: "destructive",
        })
      )
      .finally(() => setLoading(false));
  }, []);

  /* ================= ADD TO CART ================= */
  const addToCart = (product: Product) => {
    if (product.stock <= 0) {
      toast({ title: "Out of stock", variant: "destructive" });
      return;
    }

    const exists = cart.find((item) => item._id === product._id);
    let updatedCart: Product[] = [];

    if (exists) {
      updatedCart = cart.map((item) =>
        item._id === product._id
          ? { ...item, qty: (item.qty || 1) + 1 }
          : item
      );
    } else {
      updatedCart = [...cart, { ...product, qty: 1 }];
    }

    saveCart(updatedCart);
    toast({ title: `${product.name} added to cart! 🛒` });
  };

  /* ================= BUY NOW ================= */
  const buyNow = (product: Product) => {
    if (product.stock <= 0) {
      toast({ title: "Out of stock", variant: "destructive" });
      return;
    }

    const item = { ...product, qty: 1 };
    localStorage.setItem("cart", JSON.stringify([item]));
    window.dispatchEvent(new Event("cartUpdated"));
    navigate("/cart");
  };

  // Reset page when search or category changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory]);

  /* ================= FILTER LOGIC ================= */
  const filteredProducts = products
    .filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (product.description && product.description.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCategory =
        selectedCategory === "All" ||
        product.category.toLowerCase() === selectedCategory.toLowerCase();
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (sortBy === "price-asc") return a.price - b.price;
      if (sortBy === "price-desc") return b.price - a.price;
      return 0; // default
    });

  // Paginated products
  const totalPages = Math.ceil(filteredProducts.length / productsPerPage);
  const indexOfLastProduct = currentPage * productsPerPage;
  const indexOfFirstProduct = indexOfLastProduct - productsPerPage;
  const currentProducts = filteredProducts.slice(indexOfFirstProduct, indexOfLastProduct);

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col font-sans">
      <Helmet>
        <title>Products Store | ILovePets</title>
      </Helmet>
      <Header />

      <main className="flex-grow pt-28 pb-16 px-4 max-w-7xl mx-auto w-full space-y-6">
        
        {/* SEARCH AND SORT BAR */}
        <div className="bg-white rounded-3xl border border-gray-100 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Search bar */}
          <div className="relative flex-grow max-w-xl">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search products by title, keyword, or benefits..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3.5 rounded-2xl border border-gray-100 bg-slate-50 text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-150 transition-all text-sm font-semibold"
            />
          </div>

          {/* Sort & Cart controls */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="relative">
              <ArrowUpDown className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-450 w-4 h-4" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="pl-9 pr-4 py-3.5 rounded-2xl border border-gray-100 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-150 text-xs font-bold cursor-pointer"
              >
                <option value="default">Sort by: Default</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>

            <Button
              variant="outline"
              onClick={() => navigate("/cart")}
              className="py-6 px-5 border border-gray-100 bg-white hover:bg-slate-50 rounded-2xl text-xs font-bold flex items-center gap-2 text-gray-700 shadow-sm"
            >
              <ShoppingCart className="w-4 h-4 text-[#ED0027]" />
              Cart ({cart.reduce((sum, i) => sum + (i.qty || 1), 0)})
            </Button>
          </div>
        </div>

        {/* CATEGORY SWITCHER PILLS */}
        <div className="flex flex-wrap gap-2.5 overflow-x-auto pb-1">
          {categories.map((cat) => {
            const isActive = selectedCategory.toLowerCase() === cat.name.toLowerCase();
            return (
              <button
                key={cat.name}
                onClick={() => setSelectedCategory(cat.name)}
                className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm border ${
                  isActive
                    ? "bg-[#ED0027] border-[#ED0027] text-white"
                    : "bg-white border-gray-100 text-gray-500 hover:text-[#ED0027] hover:border-blue-100"
                }`}
              >
                {cat.icon}
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>

        {/* PRODUCTS CATALOG GRID */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(8)].map((_, idx) => (
              <div
                key={idx}
                className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden flex flex-col justify-between p-5 space-y-4 animate-pulse h-[390px]"
              >
                <div className="h-44 bg-slate-100 rounded-2xl w-full" />
                <div className="space-y-2">
                  <div className="h-4 bg-slate-200 rounded w-2/3" />
                  <div className="h-3 bg-slate-200 rounded w-full" />
                </div>
                <div className="flex justify-between items-center pt-2">
                  <div className="h-6 bg-slate-200 rounded w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : currentProducts.length === 0 ? (
          <div className="bg-white p-16 text-center border border-gray-100 rounded-xl max-w-lg mx-auto space-y-4 shadow-sm">
            <Package className="w-16 h-16 mx-auto text-gray-300 animate-pulse" />
            <div className="space-y-1">
              <h3 className="text-lg font-black text-[#141414]">No Products Found</h3>
              <p className="text-sm text-gray-500 font-semibold">We couldn't find any products matching your search query or category.</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {currentProducts.map((product) => (
              <div
                key={product._id}
                onClick={() => navigate(`/product/${product._id}`)}
                className="group bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition-all duration-300 cursor-pointer relative h-[410px]"
              >
                <div>
                  {/* Category Badge on top of image */}
                  <span className="absolute top-4 left-4 z-10 px-3 py-1 text-[9px] font-extrabold bg-[#FFF1F2] text-[#ED0027] border border-blue-50 rounded-full uppercase tracking-wider shadow-sm">
                    {product.category}
                  </span>

                  {/* Product Image */}
                  <div className="h-48 bg-slate-50 flex items-center justify-center overflow-hidden border-b border-gray-50">
                    {product.imageUrl ? (
                      <img
                        src={formatImageUrl(product.imageUrl, API)}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                      />
                    ) : (
                      <Package className="w-12 h-12 text-gray-350" />
                    )}
                  </div>

                  {/* Body Content */}
                  <div className="p-5 space-y-2">
                    <h3 className="font-extrabold text-[#141414] text-[15px] font-sora line-clamp-1 group-hover:text-[#ED0027] transition-colors leading-tight">
                      {product.name}
                    </h3>
                    <p className="text-gray-400 text-xs line-clamp-2 leading-relaxed font-semibold">
                      {product.description || "No description provided."}
                    </p>
                  </div>
                </div>

                {/* Footer Content */}
                <div className="p-5 pt-0 space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-xl font-black text-[#141414] font-sora">
                      ${product.price.toLocaleString()}
                    </span>
                    <span className="text-[11px] font-extrabold">
                      {product.stock > 0 ? (
                        <span className="text-green-600">In Stock ({product.stock})</span>
                      ) : (
                        <span className="text-red-500 font-bold">Out of Stock</span>
                      )}
                    </span>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        addToCart(product);
                      }}
                      disabled={product.stock <= 0}
                      className="flex-1 py-2.5 rounded-xl border border-gray-250 hover:bg-slate-50 text-gray-700 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                    >
                      <ShoppingCart size={13} className="text-[#ED0027]" /> Add
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        buyNow(product);
                      }}
                      disabled={product.stock <= 0}
                      className="flex-1 py-2.5 rounded-xl bg-[#ED0027] hover:bg-[#C8001F] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 shadow-md shadow-blue-500/10"
                    >
                      <Zap size={13} className="fill-current" /> Buy
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* PAGINATION */}
        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 pt-8">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="w-10 h-10 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-500 hover:bg-slate-50 disabled:opacity-40 transition-colors shadow-sm"
            >
              <ChevronLeft size={16} />
            </button>

            {[...Array(totalPages)].map((_, index) => {
              const pageNumber = index + 1;
              const isActive = currentPage === pageNumber;
              return (
                <button
                  key={pageNumber}
                  onClick={() => setCurrentPage(pageNumber)}
                  className={`w-10 h-10 rounded-full text-xs font-bold transition-all border shadow-sm ${
                    isActive
                      ? "bg-[#ED0027] border-[#ED0027] text-white"
                      : "bg-white border-gray-200 text-gray-600 hover:bg-slate-50"
                  }`}
                >
                  {pageNumber}
                </button>
              );
            })}

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="w-10 h-10 rounded-full border border-gray-200 bg-white flex items-center justify-center text-gray-500 hover:bg-slate-50 disabled:opacity-40 transition-colors shadow-sm"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}

      </main>

      <Footer />
    </div>
  );
};

export default PetStore;
