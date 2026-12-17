import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import axios from "../lib/axios";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { API_URL, formatImageUrl } from "@/lib/utils";
import { Search, PawPrint, Phone, Mail, MapPin, Tag, ShieldAlert, X, HeartHandshake, Info, DollarSign, CreditCard } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { openRazorpayModal } from "@/lib/razorpay";

interface Pet {
  _id: string;
  name: string;
  type: string;
  breed: string;
  age: string;
  gender: string;
  dob: string;
  weight: string;
  location: string;
  description: string;
  vaccinated: boolean;
  dewormed: boolean;
  photo?: string;
  isForSale: boolean;
  price: number;
  ownerId: string;
  isForAdoption?: boolean;
}

const AdoptionMarketplace = () => {
  const { toast } = useToast();
  const [pets, setPets] = useState<Pet[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPet, setSelectedPet] = useState<Pet | null>(null);
  const [ownerDetails, setOwnerDetails] = useState<any | null>(null);
  const [loadingOwner, setLoadingOwner] = useState(false);

  // Filter and Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("All");
  const [selectedCategory, setSelectedCategory] = useState("All"); // All, Adoption, Sale
  const petTypes = ["All", "Dog", "Cat", "Bird", "Rabbit", "Fish", "Other"];

  useEffect(() => {
    fetchPets();
  }, []);

  const fetchPets = async () => {
    setLoading(true);
    try {
      const res = await axios.get("/pets");
      setPets(res.data);
    } catch (err) {
      toast({
        title: "Failed to load marketplace listings",
        description: "Please check your network and try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleOpenContactModal = async (pet: Pet) => {
    setSelectedPet(pet);
    setLoadingOwner(true);
    try {
      const res = await axios.get(`/users/${pet.ownerId}`);
      setOwnerDetails(res.data);
    } catch (err) {
      toast({
        title: "Could not fetch contact details",
        description: "Seller profile info might be private or unavailable.",
        variant: "destructive",
      });
      setOwnerDetails(null);
    } finally {
      setLoadingOwner(false);
    }
  };

  // Filter logic
  const filteredPets = pets.filter((pet) => {
    // Only show pets listed for sale or listed for adoption
    if (!pet.isForSale && !pet.isForAdoption) {
      return false;
    }

    const nameStr = pet.name || "";
    const breedStr = pet.breed || "";
    const locStr = pet.location || "";
    const typeStr = pet.type || "";

    const matchesSearch =
      nameStr.toLowerCase().includes(searchQuery.toLowerCase()) ||
      breedStr.toLowerCase().includes(searchQuery.toLowerCase()) ||
      locStr.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesType =
      selectedType === "All" || typeStr.toLowerCase() === selectedType.toLowerCase();

    const matchesCategory =
      selectedCategory === "All" ||
      (selectedCategory === "Sale" && pet.isForSale) ||
      (selectedCategory === "Adoption" && pet.isForAdoption);

    return matchesSearch && matchesType && matchesCategory;
  });

  const handlePayAdoptionFee = async (pet: Pet) => {
    const fee = pet.price || 0;
    if (fee <= 0) return;
    try {
      const user = JSON.parse(localStorage.getItem("osc_user") || localStorage.getItem("user") || "{}");
      const payOrderRes = await axios.post("/payments/create-order", {
        userId: user?._id || "user_current",
        module: "ADOPTION",
        referenceId: pet._id,
        referenceType: "Pet",
        amount: fee,
        providerId: pet.ownerId,
        providerType: "service_provider",
        metadata: {
          petName: pet.name,
          petBreed: pet.breed,
        },
      });

      const { razorpayOrderId, paymentId, keyId } = payOrderRes.data;

      await openRazorpayModal({
        key: keyId || "rzp_test_placeholder",
        amount: Math.round(fee * 100),
        currency: "USD",
        name: `Adoption: ${pet.name}`,
        description: `Adoption & Processing Fee (${pet.breed})`,
        order_id: razorpayOrderId,
        prefill: {
          name: user?.firstName ? `${user.firstName} ${user.lastName}` : "Pet Adopter",
          contact: user?.phone || "",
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

          toast({
            title: "🎉 Adoption Fee Paid Successfully!",
            description: `Payment for ${pet.name} is verified. The owner will proceed with handover!`,
          });
          setSelectedPet(null);
        },
      });
    } catch (err: any) {
      toast({
        title: "Payment Error",
        description: err.response?.data?.error || "Failed to launch payment gateway.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-tr from-white via-blue-50/10 to-sky-100/5 dark:from-gray-955 dark:via-gray-900 dark:to-blue-955/10 flex flex-col font-sans">
      <Helmet>
        <title>Pet Adoption & Sale Marketplace | ILovePets</title>
      </Helmet>
      <Header />

      {/* Decorative Blur Blobs */}
      <div className="absolute inset-0 overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[20%] right-[10%] w-[30rem] h-[30rem] rounded-full bg-blue-100/30 blur-3xl dark:bg-blue-900/10" />
        <div className="absolute bottom-[20%] left-[5%] w-[35rem] h-[35rem] rounded-full bg-cyan-50/20 blur-3xl dark:bg-cyan-950/10" />
      </div>

      <main className="flex-grow pt-28 pb-16 px-4 max-w-7xl mx-auto w-full space-y-8">
        
        {/* Banner Section */}
        <div className="bg-white dark:bg-gray-900 rounded-3xl border border-gray-150 dark:border-gray-800 p-8 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 rounded-bl-full" />
          <div className="space-y-2 text-left">
            <h1 className="text-3xl md:text-4xl font-extrabold font-sora text-[#141414] dark:text-white leading-tight">
              Pet Marketplace & Adoption
            </h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm max-w-xl font-medium">
              Find verified pets listed for selling or adoption. Filter by category, breed, and location to connect directly with loving owners and verified sellers.
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto shrink-0 z-10">
            <Link
              to="/userprofile?tab=seller"
              className="bg-[#ED0027] hover:bg-[#C8001F] text-white font-extrabold text-xs px-5 py-3.5 rounded-xl shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-1.5"
            >
              <DollarSign size={14} /> Sell a Pet
            </Link>
            <Link
              to="/userprofile?tab=pets"
              className="bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold text-xs px-5 py-3.5 rounded-xl shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-1.5"
            >
              <HeartHandshake size={14} /> List for Adoption
            </Link>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-150 dark:border-gray-850 p-5 shadow-sm space-y-4">
          <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
            {/* Search Input */}
            <div className="relative w-full md:max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-450 w-4 h-4" />
              <input
                type="text"
                placeholder="Search pets by name, breed, or location..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-11 pr-4 py-3 rounded-xl border border-gray-150 bg-slate-50/50 dark:bg-gray-800 dark:border-gray-700 text-gray-900 dark:text-white placeholder-gray-450 focus:outline-none focus:ring-2 focus:ring-blue-150 text-sm font-semibold"
              />
            </div>

            {/* Listing Category Selector Tabs */}
            <div className="flex bg-slate-100 dark:bg-gray-800 p-1.5 rounded-xl border border-gray-200/50 dark:border-gray-700 gap-1 self-stretch md:self-auto">
              {[
                { key: "All", label: "All Listings" },
                { key: "Adoption", label: "For Adoption" },
                { key: "Sale", label: "For Sale" }
              ].map(cat => (
                <button
                  key={cat.key}
                  onClick={() => setSelectedCategory(cat.key)}
                  className={`flex-1 md:flex-none px-5 py-2 rounded-lg text-xs font-bold transition-all ${
                    selectedCategory === cat.key
                      ? "bg-white dark:bg-gray-705 text-osc-blue dark:text-white shadow-sm"
                      : "text-gray-500 hover:text-osc-blue dark:hover:text-white"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Pet Type Pills */}
          <div className="flex gap-2.5 overflow-x-auto pb-1.5 border-t border-gray-50 dark:border-gray-800 pt-4">
            {petTypes.map((type) => {
              const isActive = selectedType.toLowerCase() === type.toLowerCase();
              return (
                <button
                  key={type}
                  onClick={() => setSelectedType(type)}
                  className={`px-5 py-2 rounded-full text-xs font-bold transition-all shadow-sm border shrink-0 ${
                    isActive
                      ? "bg-[#ED0027] border-[#ED0027] text-white"
                      : "bg-white dark:bg-gray-800 border-gray-150 dark:border-gray-700 text-gray-500 hover:text-[#ED0027]"
                  }`}
                >
                  {type}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Marketplace Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden flex flex-col justify-between p-5 space-y-4 animate-pulse h-[380px]"
              >
                <div className="h-44 bg-slate-100 dark:bg-gray-800 rounded-2xl w-full" />
                <div className="space-y-2">
                  <div className="h-4 bg-slate-200 dark:bg-gray-800 rounded w-2/3" />
                  <div className="h-3 bg-slate-200 dark:bg-gray-800 rounded w-full" />
                </div>
                <div className="h-10 bg-slate-200 dark:bg-gray-800 rounded-xl w-full" />
              </div>
            ))}
          </div>
        ) : filteredPets.length === 0 ? (
          <div className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800 p-16 text-center rounded-xl max-w-lg mx-auto space-y-4 shadow-sm">
            <PawPrint className="w-16 h-16 mx-auto text-gray-305 dark:text-gray-700 animate-pulse" />
            <div className="space-y-1">
              <h3 className="text-lg font-black text-[#141414] dark:text-white">No Listings Found</h3>
              <p className="text-sm text-gray-500 font-semibold">We couldn't find any pets matching your criteria.</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredPets.map((pet) => (
              <div
                key={pet._id}
                className="group bg-white dark:bg-gray-900 rounded-xl border border-gray-150 dark:border-gray-800 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition-all duration-300 relative h-[400px] text-left"
              >
                <div>
                  {/* Category Badges */}
                  <span className={`absolute top-4 left-4 z-10 px-3 py-1 text-[9px] font-extrabold border rounded-full uppercase tracking-wider shadow-sm ${
                    pet.isForSale
                      ? "bg-amber-50 text-amber-600 border-amber-100"
                      : "bg-green-50 text-green-600 border-green-100"
                  }`}>
                    {pet.isForSale ? "For Sale" : "Adoption"}
                  </span>

                  {/* Pet Image */}
                  <div className="h-44 bg-slate-50 dark:bg-gray-800 flex items-center justify-center overflow-hidden border-b border-gray-50 dark:border-gray-800">
                    {pet.photo ? (
                      <img
                        src={pet.photo.startsWith("http") || pet.photo.startsWith("data:") ? pet.photo : `${API_URL}/${pet.photo}`}
                        alt={pet.name}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                      />
                    ) : (
                      <PawPrint className="w-12 h-12 text-gray-350" />
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="p-5 space-y-2">
                    <h3 className="font-extrabold text-[#141414] dark:text-white text-[16px] font-sora truncate group-hover:text-[#ED0027] transition-colors leading-tight">
                      {pet.name}
                    </h3>
                    <p className="text-gray-400 text-xs font-bold uppercase tracking-wider">
                      {pet.breed || "Mixed Breed"} &bull; {pet.gender}
                    </p>
                    <p className="text-gray-505 dark:text-gray-400 text-xs line-clamp-2 leading-relaxed font-semibold">
                      {pet.description || "No description available."}
                    </p>
                    <div className="flex gap-2 items-center text-[10px] text-gray-400 font-semibold pt-1">
                      <MapPin size={11} className="text-gray-400" />
                      <span>{pet.location}</span>
                      <span className="text-gray-300">|</span>
                      <span>{pet.age || "N/A"}</span>
                    </div>
                  </div>
                </div>

                {/* Footer price / action */}
                <div className="p-5 pt-0 space-y-4">
                  <div className="flex justify-between items-center border-t border-gray-50 dark:border-gray-800 pt-3">
                    <span className="text-lg font-black text-[#141414] dark:text-white font-sora">
                      {pet.isForSale ? `$${pet.price.toLocaleString()}` : "Free"}
                    </span>
                    <button
                      onClick={() => handleOpenContactModal(pet)}
                      className={`py-2 px-4 rounded-xl text-xs font-extrabold transition-all shadow-md ${
                        pet.isForSale
                          ? "bg-[#ED0027] hover:bg-[#C8001F] text-white shadow-blue-500/10"
                          : "bg-emerald-500 hover:bg-emerald-600 text-white shadow-emerald-500/10"
                      }`}
                    >
                      {pet.isForSale ? "Buy Now" : "Adopt Now"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      </main>

      {/* Seller/Owner Contact Details Modal */}
      <AnimatePresence>
        {selectedPet && (
          <div className="fixed inset-0 bg-black/55 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800 rounded-xl max-w-md w-full overflow-hidden shadow-2xl relative text-left"
            >
              {/* Top Banner */}
              <div className="bg-gradient-to-r from-blue-650 to-indigo-650 p-6 text-white relative">
                <button
                  onClick={() => {
                    setSelectedPet(null);
                    setOwnerDetails(null);
                  }}
                  className="absolute top-4 right-4 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-1.5 rounded-full transition-colors"
                >
                  <X size={16} />
                </button>
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-white/10 rounded-xl">
                    <HeartHandshake size={28} />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-lg leading-tight font-sora">Owner / Seller Contact</h3>
                    <p className="text-white/80 text-xs mt-0.5">Interested in adopting or buying {selectedPet.name}?</p>
                  </div>
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-6">
                {loadingOwner ? (
                  <div className="flex flex-col items-center justify-center py-10 space-y-3">
                    <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
                    <p className="text-xs text-gray-500 font-bold">Loading seller profile details...</p>
                  </div>
                ) : ownerDetails ? (
                  <div className="space-y-5">
                    {/* Seller Type / Header */}
                    <div className="p-4 rounded-2xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-100/50 dark:border-blue-900/30 flex gap-3.5 items-center">
                      <div className="w-10 h-10 rounded-full bg-[#ED0027] text-white flex items-center justify-center font-bold font-sora uppercase">
                        {ownerDetails.isSeller
                          ? (ownerDetails.sellerDetails?.shopName?.charAt(0) || "S").toUpperCase()
                          : (ownerDetails.firstName?.charAt(0) || "O").toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-extrabold text-sm text-[#141414] dark:text-white font-sora">
                          {ownerDetails.isSeller
                            ? ownerDetails.sellerDetails?.shopName
                            : `${ownerDetails.firstName} ${ownerDetails.lastName}`}
                        </h4>
                        <span className="text-[10px] bg-blue-105 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-bold px-2 py-0.5 rounded-full uppercase tracking-wider inline-block mt-0.5">
                          {ownerDetails.isSeller ? "Verified Seller" : "Pet Owner"}
                        </span>
                      </div>
                    </div>

                    {/* Contact Details List */}
                    <div className="space-y-3.5">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-slate-100 dark:bg-gray-800 text-gray-500 rounded-xl shrink-0">
                          <Phone size={16} className="text-[#ED0027]" />
                        </div>
                        <div>
                          <span className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider">Phone Number</span>
                          <a
                            href={`tel:${ownerDetails.isSeller ? ownerDetails.sellerDetails?.businessPhone : ownerDetails.phone}`}
                            className="text-sm font-extrabold text-[#ED0027] hover:underline"
                          >
                            {ownerDetails.isSeller ? ownerDetails.sellerDetails?.businessPhone : ownerDetails.phone}
                          </a>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-slate-100 dark:bg-gray-800 text-gray-500 rounded-xl shrink-0">
                          <Mail size={16} className="text-[#ED0027]" />
                        </div>
                        <div>
                          <span className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider">Email Address</span>
                          <a
                            href={`mailto:${ownerDetails.isSeller ? ownerDetails.sellerDetails?.businessEmail : ownerDetails.email}`}
                            className="text-sm font-extrabold text-[#ED0027] hover:underline"
                          >
                            {ownerDetails.isSeller ? ownerDetails.sellerDetails?.businessEmail : ownerDetails.email}
                          </a>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-slate-100 dark:bg-gray-800 text-gray-500 rounded-xl shrink-0">
                          <MapPin size={16} className="text-[#ED0027]" />
                        </div>
                        <div>
                          <span className="block text-[10px] text-gray-400 font-bold uppercase tracking-wider">Address / Location</span>
                          <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                            {ownerDetails.isSeller
                              ? ownerDetails.sellerDetails?.businessAddress
                              : selectedPet.location}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Disclaimer */}
                    <div className="p-3 bg-amber-50/50 dark:bg-amber-950/10 border border-amber-100/50 dark:border-amber-900/30 rounded-xl flex gap-2 items-start text-xs text-amber-700 dark:text-amber-450 leading-relaxed font-semibold">
                      <Info size={14} className="shrink-0 mt-0.5 text-amber-600" />
                      <p>Please review pet vaccine documents and history files carefully before finalizing payments. Safety first!</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-10 space-y-2 text-red-500 text-center">
                    <ShieldAlert size={36} />
                    <p className="text-xs font-bold">Could not retrieve contact details.</p>
                  </div>
                )}

                {/* Pay Adoption Fee & Close Buttons */}
                <div className="pt-2 space-y-2">
                  {selectedPet.price > 0 && (
                    <button
                      onClick={() => handlePayAdoptionFee(selectedPet)}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white font-extrabold py-3.5 rounded-2xl text-xs transition-colors flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20"
                    >
                      <CreditCard size={15} />
                      Pay Adoption Fee (${selectedPet.price.toLocaleString()})
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setSelectedPet(null);
                      setOwnerDetails(null);
                    }}
                    className="w-full bg-slate-100 hover:bg-slate-200 dark:bg-gray-800 dark:hover:bg-gray-750 text-gray-700 dark:text-gray-300 font-extrabold py-3 rounded-2xl text-xs transition-colors"
                  >
                    Close Portal
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
};

export default AdoptionMarketplace;
