import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import axios from "../lib/axios";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Minus, Plus, Trash2, ShoppingBag, MapPin, PlusCircle, ArrowLeft, ShieldCheck, FileText, ShoppingCart, CreditCard, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { API_URL as API } from "@/lib/utils";
import { openRazorpayModal } from "@/lib/razorpay";

interface CartItem {
  _id: string;
  vendorId: string;
  name: string;
  price: number;
  qty: number;
  description?: string;
  category?: string;
  imageUrl?: string;
}

interface Address {
  _id: string;
  label: string;
  address: string;
}

const Cart = () => {
  const { toast } = useToast();
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem("osc_user") || localStorage.getItem("user") || "{}");

  const [cart, setCart] = useState<CartItem[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState("");
  const [newAddress, setNewAddress] = useState("");
  const [addressLabel, setAddressLabel] = useState("Home");
  const [addingAddress, setAddingAddress] = useState(false);

  // Load cart & addresses
  useEffect(() => {
    const saved = localStorage.getItem("cart");
    if (saved) setCart(JSON.parse(saved));

    if (user?._id) {
      axios
        .get(`${API}/users/${user._id}/addresses`)
        .then((res) => {
          setAddresses(res.data);
          if (res.data.length > 0) {
            setSelectedAddress(res.data[0].address);
          }
        })
        .catch(() => {});
    }
  }, []);

  const saveCart = (newCart: CartItem[]) => {
    setCart(newCart);
    localStorage.setItem("cart", JSON.stringify(newCart));
    window.dispatchEvent(new Event("cartUpdated"));
  };

  const updateQty = (id: string, change: number) => {
    const updated = cart.map((i) =>
      i._id === id ? { ...i, qty: Math.max(1, i.qty + change) } : i
    );
    saveCart(updated);
  };

  const removeItem = (id: string) => {
    const filtered = cart.filter((i) => i._id !== id);
    saveCart(filtered);
    toast({ title: "Item removed from cart" });
  };

  const addAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?._id) {
      toast({
        title: "Login required",
        description: "Please log in to save a delivery address.",
        variant: "destructive",
      });
      navigate("/login");
      return;
    }
    if (!newAddress.trim()) {
      toast({
        title: "Address required",
        description: "Please enter a full delivery address.",
        variant: "destructive",
      });
      return;
    }

    try {
      const res = await axios.post(`${API}/users/${user._id}/addresses`, {
        label: addressLabel,
        address: newAddress,
      });

      setAddresses(res.data);
      setSelectedAddress(newAddress);
      setNewAddress("");
      setAddressLabel("Home");
      setAddingAddress(false);
      toast({ title: "New address added!" });
    } catch (err: any) {
      toast({
        title: err.response?.data?.error || "Address error",
        variant: "destructive",
      });
    }
  };

  const [paymentMethod, setPaymentMethod] = useState<"razorpay" | "cod">("razorpay");
  const [loading, setLoading] = useState(false);

  const checkout = async () => {
    if (!selectedAddress) {
      toast({ title: "Please select a delivery address", variant: "destructive" });
      return;
    }

    if (!user?._id) {
      toast({ title: "Please login to place an order", variant: "destructive" });
      navigate("/login");
      return;
    }

    try {
      setLoading(true);
      const checkoutRes = await axios.post(`${API}/orders/checkout`, {
        userId: user._id,
        paymentMethod: paymentMethod === "razorpay" ? "razorpay" : "cod",
        customer: {
          name: `${user.firstName || ""} ${user.lastName || ""}`.trim() || "Customer",
          phone: user.phone || "",
          address: selectedAddress,
        },
        cart: cart.map(i => ({
          productId: i._id,
          vendorId: i.vendorId,
          name: i.name,
          price: i.price,
          qty: i.qty,
        })),
      });

      const createdOrders = checkoutRes.data?.orders || [];
      const primaryOrderId = createdOrders[0]?._id;

      if (paymentMethod === "razorpay" && primaryOrderId) {
        const payOrderRes = await axios.post(`${API}/payments/create-order`, {
          userId: user._id,
          module: "STORE",
          referenceId: primaryOrderId,
          referenceType: "Order",
          amount: total,
          providerId: createdOrders[0]?.vendorId,
          providerType: "vendor",
          metadata: {
            customerName: `${user.firstName || ""} ${user.lastName || ""}`.trim(),
            customerPhone: user.phone || "",
          },
        });

        const { razorpayOrderId, paymentId, keyId } = payOrderRes.data;

        await openRazorpayModal({
          key: keyId || "rzp_test_placeholder",
          amount: Math.round(total * 100),
          currency: "USD",
          name: "ILovePets Marketplace",
          description: `Order Payment (#${primaryOrderId.slice(-6)})`,
          order_id: razorpayOrderId,
          prefill: {
            name: `${user.firstName || ""} ${user.lastName || ""}`.trim(),
            contact: user.phone || "",
            email: user.email || "",
          },
          theme: { color: "#ED0027" },
          handler: async (response) => {
            try {
              await axios.post(`${API}/payments/verify`, {
                paymentId,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
                paymentMethod: "razorpay",
              });
            } catch (e) {}

            localStorage.removeItem("cart");
            window.dispatchEvent(new Event("cartUpdated"));
            setCart([]);
            toast({ title: "🎉 Payment Captured & Order Placed Successfully!" });
            navigate("/myorders");
          },
        });
        return;
      }

      localStorage.removeItem("cart");
      window.dispatchEvent(new Event("cartUpdated"));
      setCart([]);
      toast({ title: "Order placed successfully (Cash on Delivery) 🎉" });
      navigate("/myorders");

    } catch (err: any) {
      console.error(err);
      toast({
        title: err.response?.data?.error || "Checkout failed",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col font-sans">
      <Helmet>
        <title>Shopping Cart | ILovePets</title>
      </Helmet>
      <Header />

      <main className="flex-grow pt-28 pb-16 px-4 max-w-7xl mx-auto w-full">
        
        {/* Title and Continue Shopping Row */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center text-[#ED0027] shrink-0 shadow-sm border border-blue-100/50">
              <ShoppingCart size={28} />
            </div>
            <div>
              <h1 className="text-3xl font-black text-[#141414] font-sora">Shopping Cart</h1>
              <p className="text-gray-400 text-sm mt-0.5 font-bold">
                Review your items and complete checkout with your delivery details.
              </p>
            </div>
          </div>
          
          <Link 
            to="/store" 
            className="flex items-center gap-1.5 text-[#ED0027] hover:text-[#C8001F] font-extrabold text-sm px-4 py-2 bg-white rounded-xl border border-gray-150 shadow-sm hover:shadow transition-all"
          >
            <ArrowLeft size={16} /> Continue Shopping
          </Link>
        </div>

        {cart.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white p-12 text-center border border-gray-100 rounded-3xl max-w-xl mx-auto space-y-6 shadow-sm"
          >
            <div className="w-16 h-16 mx-auto rounded-full bg-blue-50 flex items-center justify-center text-[#ED0027]">
              <ShoppingBag size={32} />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-black text-[#141414] font-sora">Your Cart is Empty</h2>
              <p className="text-sm text-gray-500 max-w-xs mx-auto font-semibold">
                Explore the ILovePets store to find premium accessories, food, and toys for your pet.
              </p>
            </div>
            <Link to="/store" className="bg-[#ED0027] hover:bg-[#C8001F] text-white font-extrabold text-sm px-6 py-3 rounded-full shadow-md inline-flex items-center gap-2 transition-colors">
              Explore Store <ArrowLeft size={16} className="rotate-180" />
            </Link>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* LEFT COLUMN: ITEMS LIST */}
            <div className="lg:col-span-7 space-y-4">
              <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm space-y-5">
                <h2 className="text-lg font-black text-[#141414] border-b border-gray-100 pb-3">
                  Items in Cart ({cart.length})
                </h2>
                
                <div className="space-y-5 divide-y divide-gray-100">
                  {cart.map((item, idx) => (
                    <div key={item._id} className={`flex flex-col sm:flex-row items-start sm:items-center gap-3.5 sm:gap-4 ${idx > 0 ? "pt-5" : ""}`}>
                      
                      <div className="flex items-start gap-3.5 w-full sm:w-auto flex-grow min-w-0">
                        {/* Product Image */}
                        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-slate-50 border border-gray-100 flex items-center justify-center overflow-hidden shrink-0">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl.startsWith("http") ? item.imageUrl : `${API}/${item.imageUrl}`}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ShoppingBag className="w-8 h-8 text-gray-300" />
                          )}
                        </div>

                        {/* Item Details */}
                        <div className="flex-grow min-w-0 space-y-1">
                          <span className="inline-block px-2.5 py-0.5 rounded bg-blue-50 text-[#ED0027] text-[9px] font-black uppercase tracking-wider">
                            {item.category || "TOYS"}
                          </span>
                          
                          <h3 className="font-extrabold text-sm sm:text-base text-[#141414] leading-tight truncate">
                            {item.name}
                          </h3>
                          
                          <p className="text-[#64748B] text-xs leading-normal font-semibold line-clamp-1">
                            {item.description || "Premium quality pet product selected for your companion."}
                          </p>
                          
                          <p className="text-sm sm:text-base font-black text-[#141414]">
                            ${item.price.toLocaleString()}
                          </p>
                        </div>
                      </div>

                      {/* Actions and Stepper */}
                      <div className="flex items-center justify-between w-full sm:w-auto gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100">
                        {/* Stepper */}
                        <div className="flex items-center bg-slate-50 border border-gray-200/80 p-1.5 rounded-full shadow-sm">
                          <button
                            onClick={() => updateQty(item._id, -1)}
                            className="w-6 h-6 rounded-full bg-white flex items-center justify-center text-gray-500 hover:text-[#ED0027] transition-colors shadow-sm"
                          >
                            <Minus size={10} />
                          </button>
                          <span className="px-3 text-xs font-black text-[#141414]">{item.qty}</span>
                          <button
                            onClick={() => updateQty(item._id, 1)}
                            className="w-6 h-6 rounded-full bg-white flex items-center justify-center text-gray-500 hover:text-[#ED0027] transition-colors shadow-sm"
                          >
                            <Plus size={10} />
                          </button>
                        </div>

                        {/* Remove Button */}
                        <button
                          onClick={() => removeItem(item._id)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-full transition-colors"
                          title="Remove item"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>

                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: DELIVERY & SUMMARY */}
            <div className="lg:col-span-5 space-y-6">
              
              {/* Delivery Address Card */}
              <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm space-y-4">
                <div className="flex justify-between items-center border-b border-gray-100 pb-3">
                  <h3 className="text-[17px] font-black text-[#141414] flex items-center gap-2">
                    <MapPin size={18} className="text-[#ED0027]" /> Delivery Address
                  </h3>
                  {addresses.length < 3 && !addingAddress && (
                    <button
                      onClick={() => setAddingAddress(true)}
                      className="text-xs font-extrabold text-[#ED0027] flex items-center gap-1 hover:underline"
                    >
                      <PlusCircle size={14} /> Add New
                    </button>
                  )}
                </div>

                {!user?._id && (
                  <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900">
                    <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                    <div className="text-xs font-semibold leading-relaxed">
                      Please{" "}
                      <Link to="/login" className="underline font-extrabold text-[#ED0027] hover:text-[#C8001F]">
                        log in
                      </Link>{" "}
                      to save a delivery address and complete your order.
                    </div>
                  </div>
                )}

                {addingAddress ? (
                  <form onSubmit={addAddress} className="space-y-3.5 pt-2">
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Label</label>
                      <select
                        value={addressLabel}
                        onChange={(e) => setAddressLabel(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm font-semibold outline-none focus:ring-2 focus:ring-blue-100"
                      >
                        <option value="Home">Home 🏠</option>
                        <option value="Work">Work 🏢</option>
                        <option value="Other">Other 📍</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Full Address</label>
                      <textarea
                        value={newAddress}
                        onChange={(e) => setNewAddress(e.target.value)}
                        placeholder="House / Flat No, Pincode, City, State"
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm font-semibold outline-none focus:ring-2 focus:ring-blue-100 h-16 resize-none"
                        required
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="px-4 py-2 bg-[#ED0027] hover:bg-[#C8001F] text-white text-xs font-bold rounded-full shadow-sm"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setAddingAddress(false)}
                        className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-600 text-xs font-bold rounded-full"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-3 pt-2">
                    {addresses.map((a) => (
                      <label
                        key={a._id}
                        className={`flex items-start gap-3 p-3.5 rounded-2xl border transition cursor-pointer ${
                          selectedAddress === a.address
                            ? "bg-blue-50/10 border-blue-200 shadow-sm"
                            : "border-gray-100 hover:bg-slate-50/50"
                        }`}
                      >
                        <input
                          type="radio"
                          name="address"
                          checked={selectedAddress === a.address}
                          onChange={() => setSelectedAddress(a.address)}
                          className="mt-1 text-[#ED0027] focus:ring-blue-100"
                        />
                        <div className="min-w-0">
                          <span className="inline-block px-2.5 py-0.5 text-[9px] font-black bg-blue-50 text-[#ED0027] rounded-full mb-1 border border-blue-100/50">
                            {a.label}
                          </span>
                          <p className="text-xs text-[#141414] font-semibold leading-relaxed truncate">
                            {a.address}
                          </p>
                        </div>
                      </label>
                    ))}
                    
                    {addresses.length === 0 && (
                      <div className="py-6 flex flex-col items-center justify-center border border-dashed border-gray-250 rounded-2xl text-center space-y-2">
                        <MapPin size={24} className="text-gray-300" />
                        <p className="text-xs text-gray-400 font-bold">
                          No shipping address saved. Please add one above.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Payment Summary & Checkout Card */}
              <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-sm space-y-4">
                <h3 className="text-[17px] font-black text-[#141414] border-b border-gray-100 pb-3 flex items-center gap-2">
                  <FileText size={18} className="text-gray-400" /> Payment Summary
                </h3>

                <div className="space-y-3 font-semibold text-[#475569] text-sm">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="text-[#141414] font-bold">${total.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Shipping fee</span>
                    <span className="text-green-500 font-extrabold">FREE</span>
                  </div>
                  
                  <div className="border-t border-gray-100 pt-3 flex justify-between items-center font-black text-lg text-[#141414]">
                    <span>Total Amount</span>
                    <span className="font-sora text-xl">${total.toLocaleString()}</span>
                  </div>
                </div>

                {/* Payment Method Selector */}
                <div className="pt-2 space-y-2">
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider">
                    Payment Method
                  </label>
                  
                  <div
                    onClick={() => setPaymentMethod("razorpay")}
                    className={`cursor-pointer p-3.5 rounded-2xl border transition-all flex items-center gap-3 ${
                      paymentMethod === "razorpay"
                        ? "border-blue-600 bg-blue-50/60 text-blue-700 font-bold"
                        : "border-gray-200 hover:bg-gray-50 text-gray-700"
                    }`}
                  >
                    <div className="w-4 h-4 rounded-full border-2 border-blue-600 flex items-center justify-center">
                      {paymentMethod === "razorpay" && <div className="w-2 h-2 rounded-full bg-blue-600" />}
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-bold">Online Payment (Razorpay)</p>
                      <p className="text-[10px] text-gray-500 font-normal">UPI, Cards, NetBanking</p>
                    </div>
                  </div>

                  <div
                    onClick={() => setPaymentMethod("cod")}
                    className={`cursor-pointer p-3.5 rounded-2xl border transition-all flex items-center gap-3 ${
                      paymentMethod === "cod"
                        ? "border-blue-600 bg-blue-50/60 text-blue-700 font-bold"
                        : "border-gray-200 hover:bg-gray-50 text-gray-700"
                    }`}
                  >
                    <div className="w-4 h-4 rounded-full border-2 border-gray-400 flex items-center justify-center">
                      {paymentMethod === "cod" && <div className="w-2 h-2 rounded-full bg-blue-600" />}
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-bold">Cash On Delivery (COD)</p>
                      <p className="text-[10px] text-gray-500 font-normal">Pay cash/UPI at doorstep</p>
                    </div>
                  </div>
                </div>

                {/* Checkout Button */}
                <button
                  onClick={checkout}
                  disabled={loading}
                  className="bg-[#ED0027] hover:bg-[#C8001F] text-white font-extrabold py-4 px-6 rounded-full w-full flex items-center justify-center gap-2 shadow-lg shadow-blue-500/10 hover:shadow-blue-500/15 hover:scale-[1.01] transition-all text-base mt-4 disabled:opacity-50"
                >
                  <ShieldCheck size={18} />
                  {loading
                    ? "Processing..."
                    : paymentMethod === "razorpay"
                    ? `Pay with Razorpay ($${total.toLocaleString()})`
                    : `Place COD Order ($${total.toLocaleString()})`}
                </button>

                <p className="text-center text-[10px] text-gray-400 font-bold flex items-center justify-center gap-1 mt-3">
                  <ShieldCheck size={12} className="text-green-500" />
                  Secure checkout. 100% safe & trusted.
                </p>
              </div>

            </div>

          </div>
        )}

      </main>

      <Footer />
    </div>
  );
};

export default Cart;
