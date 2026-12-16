import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import axios from "../lib/axios";
import { Badge } from "@/components/ui/badge";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import {
  ShoppingBag,
  ArrowRight,
  Loader2,
  MapPin,
  Phone,
  User,
  Calendar,
  CheckCircle2,
  Clock,
  Truck,
  Package,
  RotateCcw,
  ExternalLink,
  CreditCard,
  Ban,
  HelpCircle,
  FileText,
  ChevronRight,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { openRazorpayModal } from "@/lib/razorpay";
import { useToast } from "@/hooks/use-toast";
import { Upload, AlertTriangle, Eye, X as CloseIcon } from "lucide-react";

interface OrderItem {
  productId?: string;
  _id?: string;
  name: string;
  price: number;
  qty: number;
  image?: string;
  category?: string;
  returnStatus?: "none" | "requested" | "approved" | "rejected" | "returned";
  returnedQty?: number;
}

interface ReturnRecord {
  _id: string;
  orderId: string | any;
  orderNumber: string;
  items: {
    productId: string;
    name: string;
    price: number;
    quantity: number;
    reason: string;
    description?: string;
    images?: string[];
    refundAmount: number;
  }[];
  totalRefundAmount: number;
  status: string;
  rejectionReason?: string;
  pickup?: {
    status: string;
    deliveryPartner?: { name: string; phone: string };
    assignedAt?: string;
    pickedAt?: string;
    receivedAt?: string;
  };
  refund?: {
    amount: number;
    status: string;
    razorpayRefundId?: string;
    processedAt?: string;
  };
  timeline?: {
    status: string;
    message: string;
    timestamp: string;
  }[];
  createdAt: string;
  updatedAt?: string;
}

interface Order {
  _id: string;
  customer: {
    userId: string;
    name: string;
    phone: string;
    address: string;
  };
  items: OrderItem[];
  totalAmount: number;
  status: string;
  paymentMethod?: string;
  paymentStatus?: string;
  trackingNumber?: string;
  estimatedDelivery?: string;
  createdAt: string;
  updatedAt?: string;
}

const ORDER_STEPS = [
  { key: "confirmed", label: "Order Confirmed", icon: CheckCircle2 },
  { key: "shipped", label: "Shipped", icon: Package },
  { key: "out_for_delivery", label: "Out for Delivery", icon: Truck },
  { key: "delivered", label: "Delivered", icon: CheckCircle2 },
];

const getStepProgress = (status: string): number => {
  switch (status) {
    case "pending":
      return 0;
    case "confirmed":
      return 1;
    case "processing":
    case "ready_to_pick":
    case "shipped":
      return 2;
    case "out_for_delivery":
      return 3;
    case "delivered":
      return 4;
    case "cancelled":
    case "returned":
      return -1;
    default:
      return 1;
  }
};

const statusColors: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 border-amber-300",
  confirmed: "bg-blue-100 text-blue-800 border-blue-300",
  processing: "bg-purple-100 text-purple-800 border-purple-300",
  ready_to_pick: "bg-purple-100 text-purple-800 border-purple-300",
  shipped: "bg-indigo-100 text-indigo-800 border-indigo-300",
  out_for_delivery: "bg-cyan-100 text-cyan-800 border-cyan-300",
  delivered: "bg-emerald-100 text-emerald-800 border-emerald-300",
  cancelled: "bg-red-100 text-red-800 border-red-300",
  returned: "bg-emerald-100 text-emerald-800 border-emerald-300",
  return_successful: "bg-emerald-100 text-emerald-800 border-emerald-300",
};

const returnStatusColors: Record<string, string> = {
  RETURN_REQUESTED: "bg-amber-100 text-amber-800 border-amber-300",
  RETURN_APPROVED: "bg-blue-100 text-blue-800 border-blue-300",
  RETURN_REJECTED: "bg-red-100 text-red-800 border-red-300",
  PICKUP_ASSIGNED: "bg-purple-100 text-purple-800 border-purple-300",
  PICKED_UP: "bg-indigo-100 text-indigo-800 border-indigo-300",
  RETURN_RECEIVED: "bg-teal-100 text-teal-800 border-teal-300",
  REFUND_PROCESSING: "bg-yellow-100 text-yellow-800 border-yellow-300",
  REFUNDED: "bg-emerald-100 text-emerald-800 border-emerald-300",
  REFUND_FAILED: "bg-rose-100 text-rose-800 border-rose-300",
  CANCELLED: "bg-gray-100 text-gray-800 border-gray-300",
};

const formatStatusText = (status: string): string => {
  if (status === "returned" || status === "return_successful") return "RETURN SUCCESSFUL";
  return (status || "confirmed").replace(/_/g, " ").toUpperCase();
};

const RETURN_REASONS = [
  { value: "DAMAGED_PRODUCT", label: "Damaged / Broken Product" },
  { value: "WRONG_PRODUCT", label: "Wrong Product Delivered" },
  { value: "PRODUCT_NOT_AS_DESCRIBED", label: "Product Not As Described" },
  { value: "QUALITY_ISSUE", label: "Quality Issue / Defective" },
  { value: "EXPIRED_PRODUCT", label: "Expired Product" },
  { value: "MISSING_ITEM", label: "Missing Parts or Items" },
  { value: "OTHER", label: "Other Reasons" },
];

const UserOrders = () => {
  const { toast } = useToast();
  const user = JSON.parse(localStorage.getItem("osc_user") || localStorage.getItem("user") || "{}");
  const [orders, setOrders] = useState<Order[]>([]);
  const [userReturns, setUserReturns] = useState<ReturnRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  // Return Modal State
  const [returnModalOrder, setReturnModalOrder] = useState<Order | null>(null);
  const [returnModalItem, setReturnModalItem] = useState<OrderItem | null>(null);
  const [returnQty, setReturnQty] = useState<number>(1);
  const [returnReason, setReturnReason] = useState<string>("DAMAGED_PRODUCT");
  const [returnDescription, setReturnDescription] = useState<string>("");
  const [returnImages, setReturnImages] = useState<File[]>([]);
  const [returnSubmitting, setReturnSubmitting] = useState<boolean>(false);
  const [cancellingReturnId, setCancellingReturnId] = useState<string | null>(null);
  const [expandedOrderIds, setExpandedOrderIds] = useState<Record<string, boolean>>({});

  const toggleOrderExpansion = (orderId: string) => {
    setExpandedOrderIds((prev) => ({
      ...prev,
      [orderId]: !prev[orderId],
    }));
  };

  const fetchOrders = () => {
    if (!user?._id) return;
    setLoading(true);
    Promise.all([
      axios.get(`/orders/user/${user._id}`),
      axios.get(`/returns/user/${user._id}`).catch(() => ({ data: { returns: [] } })),
    ])
      .then(([ordersRes, returnsRes]) => {
        const sorted = (ordersRes.data || []).sort(
          (a: Order, b: Order) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setOrders(sorted);
        setUserReturns(returnsRes.data?.returns || []);
      })
      .catch((err) => console.error("Order fetch error:", err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchOrders();
  }, [user?._id]);

  const handleOpenReturnModal = (order: Order, item: OrderItem) => {
    setReturnModalOrder(order);
    setReturnModalItem(item);
    setReturnQty(1);
    setReturnReason("DAMAGED_PRODUCT");
    setReturnDescription("");
    setReturnImages([]);
  };

  const handleCloseReturnModal = () => {
    setReturnModalOrder(null);
    setReturnModalItem(null);
    setReturnImages([]);
  };

  const handleReturnImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files).slice(0, 5);
      setReturnImages((prev) => [...prev, ...filesArray].slice(0, 5));
    }
  };

  const handleRemoveImage = (index: number) => {
    setReturnImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmitReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnModalOrder || !returnModalItem) return;

    setReturnSubmitting(true);
    try {
      const currentUserId = user?._id || user?.id || user?.userId || returnModalOrder.customer?.userId || "user_current";
      const formData = new FormData();
      formData.append("orderId", returnModalOrder._id);
      formData.append("userId", currentUserId);

      const itemsPayload = [
        {
          productId: returnModalItem.productId || returnModalItem._id,
          _id: returnModalItem._id,
          name: returnModalItem.name,
          quantity: returnQty,
          price: returnModalItem.price,
          reason: returnReason,
          description: returnDescription,
        },
      ];
      formData.append("items", JSON.stringify(itemsPayload));

      if (returnModalOrder.customer) {
        formData.append("customer", JSON.stringify(returnModalOrder.customer));
      }

      returnImages.forEach((img) => {
        formData.append("images", img);
      });

      const res = await axios.post("/returns", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      toast({
        title: "🔄 Return Request Submitted",
        description: `Your request for ${returnModalItem.name} has been submitted for review.`,
      });

      handleCloseReturnModal();
      fetchOrders();
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || "Failed to submit return request.";
      toast({
        title: "Return Request Notice",
        description: errorMsg,
        variant: "destructive",
      });
    } finally {
      setReturnSubmitting(false);
    }
  };

  const handleCancelReturn = async (returnId: string) => {
    if (!window.confirm("Are you sure you want to cancel this return request?")) return;
    setCancellingReturnId(returnId);
    try {
      await axios.patch(`/returns/${returnId}/cancel`, { userId: user?._id });
      toast({ title: "Return request cancelled successfully." });
      fetchOrders();
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to cancel return request.");
    } finally {
      setCancellingReturnId(null);
    }
  };

  const isItemReturnEligible = (order: Order, item: OrderItem) => {
    if (order.status !== "delivered") return false;
    const deliveryDate = new Date(order.updatedAt || order.createdAt).getTime();
    const isWithin7Days = Date.now() - deliveryDate <= 7 * 24 * 60 * 60 * 1000;
    if (!isWithin7Days) return false;

    // Check if already returned or has active return
    if (item.returnStatus === "returned" || item.returnStatus === "requested" || item.returnStatus === "approved") {
      return false;
    }

    const previouslyReturnedQty = item.returnedQty || 0;
    return (item.qty - previouslyReturnedQty) > 0;
  };

  const handleCancelOrder = async (orderId: string) => {
    if (!window.confirm("Are you sure you want to cancel this order?")) return;
    setCancellingId(orderId);
    try {
      await axios.put(`/orders/${orderId}`, { status: "cancelled" });
      fetchOrders();
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to cancel order.");
    } finally {
      setCancellingId(null);
    }
  };

  const handlePayNow = async (order: Order) => {
    try {
      const payOrderRes = await axios.post("/payments/create-order", {
        userId: user?._id || "user_current",
        module: "STORE",
        referenceId: order._id,
        referenceType: "Order",
        amount: order.totalAmount,
        metadata: {
          customerName: order.customer.name,
          customerPhone: order.customer.phone,
        },
      });

      const { razorpayOrderId, paymentId, keyId } = payOrderRes.data;

      await openRazorpayModal({
        key: keyId || "rzp_test_placeholder",
        amount: Math.round(order.totalAmount * 100),
        currency: "INR",
        name: "ILovePets Marketplace",
        description: `Order Payment (#${order._id.slice(-6)})`,
        order_id: razorpayOrderId,
        prefill: {
          name: order.customer.name,
          contact: order.customer.phone,
          email: user?.email || "",
        },
        theme: { color: "#ED0027" },
        handler: async (response) => {
          try {
            await axios.post("/payments/verify", {
              paymentId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
              paymentMethod: "razorpay",
            });
          } catch (e) {}

          toast({ title: "🎉 Payment Captured & Order Confirmed!" });
          fetchOrders();
        },
      });
    } catch (err: any) {
      alert(err.response?.data?.error || "Failed to launch payment gateway.");
    }
  };

  if (!user?._id) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans">
        <Header />
        <main className="flex-grow pt-32 pb-16 px-4 flex items-center justify-center">
          <div className="bg-white p-10 text-center max-w-md rounded-2xl shadow-sm border border-gray-200 space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-blue-50 flex items-center justify-center text-osc-blue">
              <User size={32} />
            </div>
            <h2 className="text-xl font-bold font-sora text-slate-800">Please Sign In</h2>
            <p className="text-sm text-gray-500">
              Sign in to your ILovePets account to view and track your orders.
            </p>
            <Link to="/login" className="btn-primary inline-block w-full">
              Sign In to Your Account
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col font-sans">
      <Helmet>
        <title>Your Orders | Amazon & Flipkart Style Tracking | ILovePets</title>
      </Helmet>
      <Header />

      <main className="flex-grow pt-28 pb-20 px-4 max-w-5xl mx-auto w-full space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-200 pb-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold font-sora text-slate-900">
              Your Orders
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              Track packages, manage return requests, and view product details.
            </p>
          </div>
          <Link
            to="/store"
            className="inline-flex items-center gap-2 text-sm font-bold text-osc-blue hover:underline"
          >
            Continue Shopping <ArrowRight size={16} />
          </Link>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 space-y-4">
            <Loader2 className="animate-spin text-osc-blue" size={36} />
            <p className="text-sm text-gray-500 font-semibold">Retrieving your orders & returns...</p>
          </div>
        ) : orders.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white p-12 text-center rounded-2xl border border-gray-200 max-w-md mx-auto space-y-5 shadow-sm"
          >
            <div className="w-20 h-20 mx-auto rounded-full bg-blue-50 flex items-center justify-center text-osc-blue">
              <ShoppingBag size={40} />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-bold font-sora text-slate-900">No Orders Yet</h2>
              <p className="text-sm text-gray-500 max-w-xs mx-auto">
                Looks like you haven't placed any orders yet. Discover premium food, toys, and accessories for your pets!
              </p>
            </div>
            <Link to="/store" className="btn-primary inline-flex items-center gap-2">
              Explore Pet Store <ArrowRight size={16} />
            </Link>
          </motion.div>
        ) : (
          <div className="space-y-6">
            {orders.map((o) => {
              const currentStep = getStepProgress(o.status);
              const isCancelled = o.status === "cancelled" || o.status === "returned";
              const isCancellable = ["pending", "confirmed", "ready_to_pick"].includes(o.status);
              const isExpanded = !!expandedOrderIds[o._id];
              const orderReturns = userReturns.filter(
                (r) => (r.orderId?._id || r.orderId) === o._id
              );
              const firstItem = o.items && o.items[0];
              const totalItemsCount = o.items ? o.items.reduce((s, i) => s + (i.qty || 1), 0) : 1;

              return (
                <div
                  key={o._id}
                  className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden transition-all duration-200 hover:shadow-md hover:border-blue-200/80"
                >
                  {/* Compact Clickable Summary Row showing Order Image, Name, Status, Date & Price */}
                  <div
                    onClick={() => toggleOrderExpansion(o._id)}
                    className="p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/70 transition-colors select-none"
                  >
                    {/* Left: Product Image & Overview */}
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="relative shrink-0">
                        {firstItem?.image ? (
                          <img
                            src={firstItem.image}
                            alt={firstItem.name || "Order Item"}
                            className="w-16 h-16 sm:w-18 sm:h-18 rounded-xl object-cover border border-gray-200 bg-white shadow-xs"
                          />
                        ) : (
                          <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-osc-blue">
                            <Package size={28} />
                          </div>
                        )}
                        {o.items.length > 1 && (
                          <span className="absolute -bottom-1 -right-1 bg-slate-900 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-full border-2 border-white shadow-xs">
                            +{o.items.length - 1}
                          </span>
                        )}
                      </div>

                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[11px] font-mono font-bold text-gray-400 uppercase tracking-tight">
                            ORDER #{o._id.slice(-8).toUpperCase()}
                          </span>
                          <span className="text-gray-300">•</span>
                          <span className="text-[11px] font-semibold text-gray-500">
                            {o.createdAt
                              ? new Date(o.createdAt).toLocaleDateString("en-IN", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                })
                              : "—"}
                          </span>
                        </div>

                        <h4 className="font-bold text-sm sm:text-base text-slate-900 truncate max-w-[280px] sm:max-w-md">
                          {firstItem?.name || "Pet Product"}
                        </h4>

                        <div className="text-xs text-gray-500 flex items-center gap-2">
                          <span>
                            {totalItemsCount} {totalItemsCount === 1 ? "item" : "items"}
                          </span>
                          <span>•</span>
                          <span className="font-extrabold text-slate-900 font-sora">
                            ₹{o.totalAmount.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Status Badge, Tracking & Expand Toggle Button */}
                    <div className="flex items-center justify-between md:justify-end gap-3 w-full md:w-auto border-t md:border-t-0 pt-3 md:pt-0 border-gray-100">
                      <Badge
                        className={`font-bold text-xs border px-3 py-1 rounded-full shadow-xs flex items-center gap-1.5 ${
                          statusColors[o.status] || "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {isCancelled ? (
                          <Ban size={12} />
                        ) : o.status === "returned" || o.status === "return_successful" ? (
                          <RotateCcw size={12} className="text-emerald-700" />
                        ) : o.status === "delivered" ? (
                          <CheckCircle2 size={12} />
                        ) : (
                          <Truck size={12} />
                        )}
                        {formatStatusText(o.status)}
                      </Badge>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleOrderExpansion(o._id);
                        }}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs ${
                          isExpanded
                            ? "bg-slate-900 text-white hover:bg-slate-800"
                            : "bg-blue-50 text-osc-blue hover:bg-blue-100 border border-blue-200"
                        }`}
                      >
                        <span>{isExpanded ? "Hide Details" : "View Details & Track"}</span>
                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>
                    </div>
                  </div>

                  {/* Expandable In-Depth Order Details, Tracking Stepper & Actions */}
                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        key="content"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.25, ease: "easeInOut" }}
                        className="border-t border-gray-200 bg-slate-50/40 overflow-hidden"
                      >
                        {/* Amazon/Flipkart Order Top Summary Bar */}
                        <div className="bg-slate-100/70 border-b border-gray-200 px-6 py-3.5 flex flex-wrap items-center justify-between gap-4 text-xs">
                          <div className="flex flex-wrap items-center gap-6 sm:gap-8">
                            <div>
                              <span className="text-gray-500 font-bold uppercase tracking-wider block text-[10px]">
                                FULL ORDER ID
                              </span>
                              <span className="font-mono font-bold text-slate-800 text-xs mt-0.5 block">
                                {o._id}
                              </span>
                            </div>

                            <div>
                              <span className="text-gray-500 font-bold uppercase tracking-wider block text-[10px]">
                                SHIP TO
                              </span>
                              <span className="text-slate-800 font-bold text-xs mt-0.5 block truncate max-w-[160px]">
                                {o.customer?.name}
                              </span>
                            </div>

                            <div>
                              <span className="text-gray-500 font-bold uppercase tracking-wider block text-[10px]">
                                PAYMENT METHOD
                              </span>
                              <span className="text-slate-800 font-bold text-xs mt-0.5 block uppercase">
                                {o.paymentMethod || "COD"}
                              </span>
                            </div>
                          </div>

                          {o.trackingNumber && (
                            <div className="text-xs text-slate-700 bg-white px-3 py-1 rounded-lg border border-gray-200 font-semibold shadow-xs">
                              Tracking: <strong className="font-mono text-osc-blue">{o.trackingNumber}</strong>
                            </div>
                          )}
                        </div>

                        {/* Main Details Body */}
                        <div className="p-6 space-y-6">
                          {/* Delivery Status Headline */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200/80 pb-4">
                            <div className="flex items-center gap-2.5">
                              {isCancelled ? (
                                <div className="w-8 h-8 rounded-full bg-red-100 text-red-600 flex items-center justify-center">
                                  <Ban size={18} />
                                </div>
                              ) : o.status === "returned" || o.status === "return_successful" ? (
                                <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                                  <RotateCcw size={18} />
                                </div>
                              ) : o.status === "delivered" ? (
                                <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                                  <CheckCircle2 size={18} />
                                </div>
                              ) : (
                                <div className="w-8 h-8 rounded-full bg-blue-100 text-osc-blue flex items-center justify-center">
                                  <Truck size={18} />
                                </div>
                              )}

                              <div>
                                <h3 className="font-extrabold text-base text-slate-900 font-sora">
                                  {isCancelled
                                    ? "Order Cancelled"
                                    : o.status === "returned" || o.status === "return_successful"
                                    ? "Return Successful & Refund Processed"
                                    : o.status === "delivered"
                                    ? "Delivered Successfully"
                                    : "Arriving Soon / In Transit"}
                                </h3>
                                <p className="text-xs text-gray-500 font-medium">
                                  {isCancelled
                                    ? "This order has been cancelled and refunded if pre-paid."
                                    : o.status === "returned" || o.status === "return_successful"
                                    ? "Items have been returned and refund processed back to the original payment method."
                                    : o.status === "delivered"
                                    ? "Package was delivered to your shipping address."
                                    : `Estimated delivery by ${
                                        o.estimatedDelivery
                                          ? new Date(o.estimatedDelivery).toLocaleDateString("en-IN", {
                                              weekday: "short",
                                              month: "short",
                                              day: "numeric",
                                            })
                                          : "in 2-3 business days"
                                      }`}
                                </p>
                              </div>
                            </div>
                          </div>

                          {/* Progress Stepper (if not cancelled) */}
                          {!isCancelled && (
                            <div className="py-2 bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
                              <div className="relative flex items-center justify-between">
                                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1.5 bg-gray-100 rounded-full z-0" />
                                <div
                                  className="absolute left-0 top-1/2 -translate-y-1/2 h-1.5 bg-gradient-to-r from-osc-blue to-osc-cyan rounded-full z-0 transition-all duration-500"
                                  style={{
                                    width: `${Math.min(100, Math.max(0, ((currentStep - 1) / (ORDER_STEPS.length - 1)) * 100))}%`,
                                  }}
                                />

                                {ORDER_STEPS.map((step, idx) => {
                                  const isDone = currentStep >= idx + 1;
                                  const isCurrent = currentStep === idx + 1;
                                  const IconComponent = step.icon;

                                  return (
                                    <div key={step.key} className="flex flex-col items-center relative z-10">
                                      <div
                                        className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all ${
                                          isDone
                                            ? "bg-osc-blue border-osc-blue text-white shadow-md shadow-blue-500/20"
                                            : isCurrent
                                            ? "bg-white border-osc-blue text-osc-blue animate-pulse"
                                            : "bg-white border-gray-300 text-gray-400"
                                        }`}
                                      >
                                        <IconComponent size={16} />
                                      </div>
                                      <span
                                        className={`text-[11px] mt-2 font-bold tracking-tight text-center max-w-[80px] ${
                                          isDone ? "text-slate-900" : "text-gray-400"
                                        }`}
                                      >
                                        {step.label}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Products List in this Order */}
                          <div className="space-y-4">
                            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                              Purchased Items ({o.items.reduce((s, i) => s + (i.qty || 1), 0)})
                            </h4>

                            <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden bg-white shadow-xs">
                              {o.items.map((item, idx) => {
                                const eligibleForReturn = isItemReturnEligible(o, item);

                                return (
                                  <div
                                    key={idx}
                                    className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-gray-50/50 transition-colors"
                                  >
                                    <div className="flex items-center gap-4">
                                      {item.image ? (
                                        <img
                                          src={item.image}
                                          alt={item.name}
                                          className="w-16 h-16 rounded-xl object-cover border border-gray-200 shrink-0 bg-white"
                                        />
                                      ) : (
                                        <div className="w-16 h-16 rounded-xl bg-blue-50 flex items-center justify-center text-osc-blue border border-blue-100 shrink-0">
                                          <Package size={24} />
                                        </div>
                                      )}

                                      <div className="space-y-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                          <span className="inline-block px-2 py-0.5 text-[10px] font-bold bg-blue-50 text-osc-blue rounded-full">
                                            {item.category || "Pet Store"}
                                          </span>
                                          {item.returnStatus && item.returnStatus !== "none" && (
                                            <span className="inline-block px-2 py-0.5 text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 rounded-full capitalize">
                                              Return {item.returnStatus}
                                            </span>
                                          )}
                                        </div>
                                        <h5 className="font-bold text-sm text-slate-800 line-clamp-1">
                                          {item.name}
                                        </h5>
                                        <div className="text-xs text-gray-500 font-semibold flex items-center gap-3">
                                          <span>
                                            Qty: <strong className="text-slate-800">{item.qty || 1}</strong>
                                          </span>
                                          <span>•</span>
                                          <span>
                                            Price: <strong className="text-slate-800">₹{item.price}</strong>
                                          </span>
                                          <span>•</span>
                                          <span className="text-emerald-600 font-bold flex items-center gap-1">
                                            <RotateCcw size={12} /> 7 Days Return Policy
                                          </span>
                                        </div>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-2.5 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 pt-2 sm:pt-0 border-gray-100">
                                      <span className="font-sora font-extrabold text-sm text-slate-900">
                                        ₹{((item.price || 0) * (item.qty || 1)).toLocaleString()}
                                      </span>

                                      <div className="flex items-center gap-2">
                                        {eligibleForReturn && (
                                          <button
                                            onClick={() => handleOpenReturnModal(o, item)}
                                            className="px-3 py-1.5 text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg transition-colors inline-flex items-center gap-1.5 shadow-xs"
                                          >
                                            <RotateCcw size={13} />
                                            Return Item
                                          </button>
                                        )}

                                        <Link
                                          to={item.productId ? `/store` : "/store"}
                                          className="px-3 py-1.5 text-xs font-bold bg-gray-100 hover:bg-gray-200 text-slate-700 rounded-lg transition-colors inline-flex items-center gap-1"
                                        >
                                          Buy Again
                                        </Link>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* Active / Historical Return Tracking Section for this Order */}
                          {orderReturns.length > 0 && (
                            <div className="space-y-3 bg-amber-50/50 p-4 rounded-xl border border-amber-200/80">
                              <div className="flex items-center justify-between">
                                <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
                                  <RotateCcw size={14} className="text-amber-600" />
                                  Return & Refund Tracking ({orderReturns.length})
                                </h4>
                              </div>

                              <div className="space-y-3">
                                {orderReturns.map((ret) => (
                                  <div
                                    key={ret._id}
                                    className="bg-white p-4 rounded-xl border border-amber-200 shadow-xs space-y-3"
                                  >
                                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-2.5 text-xs">
                                      <div className="space-y-0.5">
                                        <span className="text-[10px] font-bold text-gray-400 block uppercase">
                                          Return ID: #{ret._id.slice(-8).toUpperCase()}
                                        </span>
                                        <span className="font-bold text-slate-800">
                                          Refund Amount:{" "}
                                          <strong className="text-emerald-600 font-extrabold font-sora">
                                            ₹{ret.totalRefundAmount}
                                          </strong>
                                        </span>
                                      </div>

                                      <div className="flex items-center gap-2">
                                        <Badge
                                          className={`font-bold text-[10px] px-2.5 py-0.5 rounded-full ${
                                            returnStatusColors[ret.status] || "bg-gray-100 text-gray-800"
                                          }`}
                                        >
                                          {formatStatusText(ret.status)}
                                        </Badge>

                                        {["RETURN_REQUESTED", "RETURN_APPROVED"].includes(ret.status) && (
                                          <button
                                            onClick={() => handleCancelReturn(ret._id)}
                                            disabled={cancellingReturnId === ret._id}
                                            className="text-xs font-bold text-red-600 hover:text-red-700 hover:underline inline-flex items-center gap-1"
                                          >
                                            {cancellingReturnId === ret._id ? (
                                              <Loader2 size={11} className="animate-spin" />
                                            ) : (
                                              <CloseIcon size={12} />
                                            )}
                                            Cancel Return
                                          </button>
                                        )}
                                      </div>
                                    </div>

                                    {/* Items in this return */}
                                    <div className="text-xs space-y-1.5">
                                      {ret.items.map((rItem, rIdx) => (
                                        <div key={rIdx} className="flex items-center justify-between text-slate-700">
                                          <span className="font-semibold">
                                            {rItem.name} (x{rItem.quantity})
                                          </span>
                                          <span className="text-gray-500 font-mono text-[11px]">
                                            Reason: {rItem.reason.replace(/_/g, " ")}
                                          </span>
                                        </div>
                                      ))}
                                    </div>

                                    {/* Rejection alert */}
                                    {ret.rejectionReason && (
                                      <div className="p-2.5 bg-red-50 text-red-700 rounded-lg text-xs flex items-start gap-2">
                                        <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                                        <span>
                                          <strong>Rejection Reason:</strong> {ret.rejectionReason}
                                        </span>
                                      </div>
                                    )}

                                    {/* Pickup info */}
                                    {ret.pickup?.deliveryPartner && (
                                      <div className="p-2.5 bg-blue-50 text-blue-800 rounded-lg text-xs flex items-center justify-between">
                                        <span className="flex items-center gap-1.5">
                                          <Truck size={13} />
                                          Pickup Agent: <strong>{ret.pickup.deliveryPartner.name}</strong>
                                        </span>
                                        {ret.pickup.deliveryPartner.phone && (
                                          <a
                                            href={`tel:${ret.pickup.deliveryPartner.phone}`}
                                            className="font-bold underline text-blue-700"
                                          >
                                            {ret.pickup.deliveryPartner.phone}
                                          </a>
                                        )}
                                      </div>
                                    )}

                                    {/* Refund Status summary */}
                                    {ret.status === "REFUNDED" && (
                                      <div className="p-2.5 bg-emerald-50 text-emerald-800 rounded-lg text-xs flex items-center justify-between">
                                        <span className="font-bold flex items-center gap-1.5">
                                          <CheckCircle2 size={13} />
                                          Refund of ₹{ret.totalRefundAmount} credited to original payment method.
                                        </span>
                                        {ret.refund?.razorpayRefundId && (
                                          <span className="font-mono text-[10px] text-emerald-700">
                                            Ref: {ret.refund.razorpayRefundId}
                                          </span>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Delivery & Payment Information Footnote */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white p-4 rounded-xl border border-gray-200 shadow-xs text-xs">
                            {/* Shipping Info */}
                            <div className="space-y-1.5">
                              <span className="font-bold text-gray-400 uppercase tracking-wider block text-[10px]">
                                Delivery Address
                              </span>
                              <p className="font-bold text-slate-800 flex items-center gap-1.5">
                                <User size={13} className="text-gray-400" /> {o.customer.name}
                              </p>
                              <p className="text-gray-600 font-medium flex items-center gap-1.5">
                                <Phone size={13} className="text-gray-400" /> {o.customer.phone}
                              </p>
                              <p className="text-gray-600 font-medium flex items-start gap-1.5">
                                <MapPin size={13} className="text-gray-400 shrink-0 mt-0.5" /> {o.customer.address}
                              </p>
                            </div>

                            {/* Payment & Actions */}
                            <div className="space-y-2 flex flex-col justify-between">
                              <div>
                                <span className="font-bold text-gray-400 uppercase tracking-wider block text-[10px]">
                                  Payment Info
                                </span>
                                <p className="font-bold text-slate-800 flex items-center gap-1.5 mt-1">
                                  <CreditCard size={13} className="text-gray-400" />
                                  Method: <span className="uppercase">{o.paymentMethod || "Cash on Delivery (COD)"}</span>
                                </p>
                                <p className="text-gray-500 font-medium">
                                  Status:{" "}
                                  <strong className="capitalize text-emerald-600 font-bold">
                                    {o.paymentStatus || "Pending upon delivery"}
                                  </strong>
                                </p>
                              </div>

                              {/* Payment & Cancellation Actions */}
                              <div className="pt-2 flex flex-wrap gap-2">
                                {(o.paymentStatus === "pending" || !o.paymentStatus) && o.status !== "cancelled" && (
                                  <button
                                    onClick={() => handlePayNow(o)}
                                    className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-xs transition-colors flex items-center gap-1.5 shadow-xs"
                                  >
                                    <CreditCard size={13} />
                                    Pay Now (₹{o.totalAmount.toLocaleString()})
                                  </button>
                                )}

                                {isCancellable && (
                                  <button
                                    onClick={() => handleCancelOrder(o._id)}
                                    disabled={cancellingId === o._id}
                                    className="px-3.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg font-bold text-xs transition-colors flex items-center gap-1.5"
                                  >
                                    {cancellingId === o._id ? (
                                      <Loader2 size={13} className="animate-spin" />
                                    ) : (
                                      <Ban size={13} />
                                    )}
                                    Cancel This Order
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Return Request Modal */}
      {returnModalOrder && returnModalItem && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-200 space-y-5 my-8"
          >
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2 text-slate-900">
                <RotateCcw className="text-osc-blue" size={20} />
                <h3 className="text-lg font-bold font-sora">Return Product</h3>
              </div>
              <button
                onClick={handleCloseReturnModal}
                className="text-gray-400 hover:text-gray-600 p-1.5 rounded-lg hover:bg-gray-100"
              >
                <CloseIcon size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitReturn} className="space-y-4 text-xs font-sans">
              {/* Product Info Card */}
              <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 flex items-center gap-3">
                {returnModalItem.image ? (
                  <img
                    src={returnModalItem.image}
                    alt={returnModalItem.name}
                    className="w-14 h-14 rounded-lg object-cover bg-white border border-gray-200 shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-lg bg-blue-50 flex items-center justify-center text-osc-blue shrink-0">
                    <Package size={24} />
                  </div>
                )}
                <div>
                  <h4 className="font-bold text-sm text-slate-900 line-clamp-1">{returnModalItem.name}</h4>
                  <p className="text-gray-500 font-semibold mt-0.5">Price: ₹{returnModalItem.price} each</p>
                  <p className="text-gray-400 text-[11px]">Purchased Qty: {returnModalItem.qty}</p>
                </div>
              </div>

              {/* Quantity Picker */}
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider text-[10px] mb-1">
                  Quantity to Return
                </label>
                <select
                  value={returnQty}
                  onChange={(e) => setReturnQty(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-osc-blue"
                >
                  {Array.from(
                    { length: (returnModalItem.qty || 1) - (returnModalItem.returnedQty || 0) },
                    (_, i) => i + 1
                  ).map((q) => (
                    <option key={q} value={q}>
                      {q} {q === 1 ? "unit" : "units"}
                    </option>
                  ))}
                </select>
              </div>

              {/* Return Reason Dropdown */}
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider text-[10px] mb-1">
                  Reason for Return *
                </label>
                <select
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-osc-blue"
                >
                  {RETURN_REASONS.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Description textarea */}
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider text-[10px] mb-1">
                  Detailed Description (Optional)
                </label>
                <textarea
                  value={returnDescription}
                  onChange={(e) => setReturnDescription(e.target.value)}
                  placeholder="Please describe any defects, damages, or discrepancies..."
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-osc-blue"
                />
              </div>

              {/* Photos Upload */}
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider text-[10px] mb-1">
                  Upload Evidence Photos (Max 5)
                </label>
                <div className="flex flex-wrap gap-2 mt-1">
                  {returnImages.map((file, i) => (
                    <div key={i} className="relative w-16 h-16 rounded-lg overflow-hidden border border-gray-200">
                      <img
                        src={URL.createObjectURL(file)}
                        alt={`Evidence ${i + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(i)}
                        className="absolute top-0 right-0 bg-red-600 text-white rounded-bl-lg p-0.5 hover:bg-red-700"
                      >
                        <CloseIcon size={12} />
                      </button>
                    </div>
                  ))}

                  {returnImages.length < 5 && (
                    <label className="w-16 h-16 rounded-lg border-2 border-dashed border-gray-300 hover:border-osc-blue flex flex-col items-center justify-center cursor-pointer text-gray-400 hover:text-osc-blue transition-colors">
                      <Upload size={18} />
                      <span className="text-[9px] font-bold mt-1">Add Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleReturnImageChange}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* Estimated Refund Calculation */}
              <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-gray-500 font-bold uppercase text-[10px] block">
                    Estimated Refund
                  </span>
                  <span className="text-xs text-gray-600">
                    Will be refunded after item pickup & inspection
                  </span>
                </div>
                <span className="text-lg font-extrabold font-sora text-osc-blue">
                  ₹{(returnModalItem.price * returnQty).toLocaleString()}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleCloseReturnModal}
                  className="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={returnSubmitting}
                  className="px-5 py-2 text-xs font-bold bg-osc-blue hover:bg-blue-700 text-white rounded-xl transition-colors inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50"
                >
                  {returnSubmitting ? (
                    <>
                      <Loader2 size={13} className="animate-spin" /> Submitting...
                    </>
                  ) : (
                    <>Submit Return Request</>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default UserOrders;
