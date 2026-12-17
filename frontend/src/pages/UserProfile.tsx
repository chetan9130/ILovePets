import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import axios from "../lib/axios";
import { motion } from "framer-motion";
import {
  User as UserIcon,
  Mail,
  Phone,
  MapPin,
  Edit3,
  Save,
  LogOut,
  ShoppingBag,
  Calendar,
  Plus,
  Trash2,
  CheckCircle,
  Briefcase,
  PawPrint,
  CreditCard,
  Loader2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { API_URL, formatImageUrl } from "@/lib/utils";

interface User {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  isSeller?: boolean;
  sellerDetails?: {
    shopName?: string;
    businessPhone?: string;
    businessEmail?: string;
    businessAddress?: string;
  };
}

interface Address {
  _id?: string;
  address: string;
  label: string;
}

const UserProfile = () => {
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [pets, setPets] = useState<any[]>([]);
  const [loadingPets, setLoadingPets] = useState(true);
  const [payments, setPayments] = useState<any[]>([]);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<"info" | "addresses" | "quick" | "pets" | "seller" | "payments">("info");
  
  // Edit mode details
  const [isEditing, setIsEditing] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);

  // Address inputs
  const [newAddress, setNewAddress] = useState("");
  const [addressLabel, setAddressLabel] = useState("Home");
  const [savingAddress, setSavingAddress] = useState(false);

  // Seller portal states
  const [shopName, setShopName] = useState("");
  const [businessPhone, setBusinessPhone] = useState("");
  const [businessEmail, setBusinessEmail] = useState("");
  const [businessAddress, setBusinessAddress] = useState("");
  const [registeringSeller, setRegisteringSeller] = useState(false);

  // Add pet for sale states
  const [showAddPetForm, setShowAddPetForm] = useState(false);
  const [salePetForm, setSalePetForm] = useState({
    name: "",
    type: "Dog",
    breed: "",
    gender: "Male",
    dob: "",
    weight: "",
    location: "",
    price: "",
    description: "",
    vaccinated: false,
    dewormed: false,
  });
  const [salePetPhoto, setSalePetPhoto] = useState<File | null>(null);
  const [salePetPhotoPreview, setSalePetPhotoPreview] = useState<string | null>(null);
  const [submittingSalePet, setSubmittingSalePet] = useState(false);

  // Calculate age helper
  const calculateAge = (dobString: string) => {
    if (!dobString) return "N/A";
    const dob = new Date(dobString);
    const today = new Date();
    if (isNaN(dob.getTime())) return "N/A";

    let years = today.getFullYear() - dob.getFullYear();
    let months = today.getMonth() - dob.getMonth();
    
    if (months < 0 || (months === 0 && today.getDate() < dob.getDate())) {
      years--;
      months += 12;
    }
    
    if (years < 0) return "Just born";
    if (years === 0) {
      return `${months} month${months !== 1 ? "s" : ""}`;
    }
    return `${years} year${years !== 1 ? "s" : ""}`;
  };

  useEffect(() => {
    try {
      const stored = localStorage.getItem("osc_user") || localStorage.getItem("user");
      if (stored && stored !== "undefined") {
        const userData = JSON.parse(stored);
        setUser(userData);
        setFirstName(userData.firstName || "");
        setLastName(userData.lastName || "");
        setEmail(userData.email || "");
        setPhone(userData.phone || "");
        if (userData.sellerDetails) {
          setShopName(userData.sellerDetails.shopName || "");
          setBusinessPhone(userData.sellerDetails.businessPhone || "");
          setBusinessEmail(userData.sellerDetails.businessEmail || "");
          setBusinessAddress(userData.sellerDetails.businessAddress || "");
        }
      } else {
        window.location.href = "/login";
      }
    } catch (e) {
      console.error("Failed to parse user data:", e);
      window.location.href = "/login";
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");
    if (tab && ["info", "addresses", "quick", "pets", "seller"].includes(tab)) {
      setActiveSubTab(tab as any);
    }
  }, []);

  // Fetch addresses
  const loadAddresses = async () => {
    if (!user?._id) return;
    try {
      const res = await axios.get(`/users/${user._id}/addresses`);
      setAddresses(res.data);
    } catch (err) {
      console.error("Failed to load addresses", err);
    }
  };

  // Fetch pet profiles
  const loadPets = async () => {
    if (!user?._id) return;
    setLoadingPets(true);
    try {
      const res = await axios.get(`/pets/owner/${user._id}`);
      setPets(res.data);
    } catch (err) {
      console.error("Failed to load user pets", err);
    } finally {
      setLoadingPets(false);
    }
  };

  const loadPayments = async () => {
    if (!user?._id) return;
    setLoadingPayments(true);
    try {
      const res = await axios.get(`/payments/user/${user._id}`);
      setPayments(res.data.payments || []);
    } catch (err) {
      console.error("Failed to load payments", err);
    } finally {
      setLoadingPayments(false);
    }
  };

  useEffect(() => {
    if (activeSubTab === "payments") {
      loadPayments();
    }
  }, [activeSubTab, user?._id]);

  const handleDeletePet = async (petId: string) => {
    if (!confirm("Are you sure you want to delete this pet profile?")) return;
    try {
      await axios.delete(`/pets/${petId}`);
      toast({ title: "Pet profile deleted successfully!" });
      loadPets();
    } catch (err) {
      toast({ title: "Failed to delete pet profile", variant: "destructive" });
    }
  };

  const handleToggleAdoption = async (petId: string, currentStatus: boolean) => {
    try {
      await axios.put(`/pets/${petId}`, {
        isForAdoption: !currentStatus
      });
      toast({
        title: !currentStatus ? "Listed for Adoption! 🎉" : "Removed from Adoption Marketplace"
      });
      loadPets();
    } catch (err) {
      toast({
        title: "Failed to update adoption status",
        variant: "destructive"
      });
    }
  };

  useEffect(() => {
    if (user?._id) {
      loadAddresses();
      loadPets();
    }
  }, [user]);

  const handleLogout = () => {
    localStorage.removeItem("user");
    toast({ title: "Logged out successfully" });
    setTimeout(() => {
      window.location.href = "/login";
    }, 1000);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?._id) return;
    setLoading(true);
    try {
      const res = await axios.put(`/users/${user._id}`, {
        firstName,
        lastName,
        email,
        phone,
      });

      if (res.data?.success) {
        const updatedUser = res.data.user;
        setUser(updatedUser);
        localStorage.setItem("user", JSON.stringify(updatedUser));
        toast({ title: "Profile updated successfully!" });
        setIsEditing(false);
      }
    } catch (err: any) {
      toast({
        title: "Update failed",
        description: err.response?.data?.error || "Unable to save profile changes.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?._id) {
      toast({
        title: "Login required",
        description: "Please log in to save an address.",
        variant: "destructive",
      });
      navigate("/login");
      return;
    }
    if (!newAddress.trim()) {
      toast({ title: "Please enter an address", variant: "destructive" });
      return;
    }
    setSavingAddress(true);
    try {
      const res = await axios.post(`/users/${user._id}/addresses`, {
        address: newAddress,
        label: addressLabel
      });
      setAddresses(res.data);
      setNewAddress("");
      setAddressLabel("Home");
      toast({ title: "Address added successfully!" });
    } catch (err: any) {
      toast({
        title: "Failed to add address",
        description: err.response?.data?.error || "Maximum 3 addresses allowed",
        variant: "destructive"
      });
    } finally {
      setSavingAddress(false);
    }
  };

  const handleRegisterSeller = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?._id) return;
    if (!shopName.trim() || !businessPhone.trim() || !businessEmail.trim() || !businessAddress.trim()) {
      toast({ title: "Please fill out all fields", variant: "destructive" });
      return;
    }
    setRegisteringSeller(true);
    try {
      const res = await axios.post(`/users/${user._id}/become-seller`, {
        shopName,
        businessPhone,
        businessEmail,
        businessAddress
      });
      if (res.data?.success) {
        const updatedUser = res.data.user;
        setUser(updatedUser);
        localStorage.setItem("user", JSON.stringify(updatedUser));
        toast({ title: "Registered as Seller successfully! 🎉" });
      }
    } catch (err: any) {
      toast({
        title: "Registration failed",
        description: err.response?.data?.error || "Unable to register as a seller.",
        variant: "destructive"
      });
    } finally {
      setRegisteringSeller(false);
    }
  };

  const handleAddSalePet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?._id) return;
    if (!salePetForm.name.trim() || !salePetForm.breed.trim() || !salePetForm.dob || !salePetForm.price) {
      toast({ title: "Please fill out all required fields", variant: "destructive" });
      return;
    }
    setSubmittingSalePet(true);
    try {
      const data = new FormData();
      data.append("name", salePetForm.name);
      data.append("type", salePetForm.type);
      data.append("breed", salePetForm.breed);
      data.append("gender", salePetForm.gender);
      data.append("dob", salePetForm.dob);
      data.append("weight", salePetForm.weight);
      data.append("location", salePetForm.location);
      data.append("price", salePetForm.price);
      data.append("description", salePetForm.description);
      data.append("vaccinated", String(salePetForm.vaccinated));
      data.append("dewormed", String(salePetForm.dewormed));
      data.append("isForSale", "true");
      data.append("ownerId", user._id);
      
      const petAge = calculateAge(salePetForm.dob);
      data.append("age", petAge);

      if (salePetPhoto) {
        data.append("photo", salePetPhoto);
      }

      await axios.post("/pets", data);
      toast({ title: "Pet listed for sale successfully! 🐾" });
      setShowAddPetForm(false);
      setSalePetForm({
        name: "",
        type: "Dog",
        breed: "",
        gender: "Male",
        dob: "",
        weight: "",
        location: "",
        price: "",
        description: "",
        vaccinated: false,
        dewormed: false,
      });
      setSalePetPhoto(null);
      setSalePetPhotoPreview(null);
      loadPets();
    } catch (err: any) {
      toast({
        title: "Failed to list pet",
        description: err.response?.data?.error || "Error saving pet listing.",
        variant: "destructive"
      });
    } finally {
      setSubmittingSalePet(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500 font-semibold">Loading profile details...</p>
      </div>
    );
  }

  // Get initials for Avatar
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();

  return (
    <div className="min-h-screen bg-gradient-to-tr from-white via-blue-50/20 to-sky-100/10 dark:from-gray-955 dark:via-gray-900 dark:to-blue-955/20 flex flex-col font-sans">
      <Helmet>
        <title>My Profile | Account Settings | ILovePets</title>
      </Helmet>
      <Header />
      
      {/* Decorative Blur Blobs */}
      <div className="absolute inset-0 overflow-hidden -z-10 pointer-events-none">
        <div className="absolute top-[15%] right-[15%] w-[30rem] h-[30rem] rounded-full bg-blue-100/40 dark:bg-blue-900/10 blur-3xl" />
        <div className="absolute bottom-[20%] left-[10%] w-[35rem] h-[35rem] rounded-full bg-cyan-50/30 dark:bg-cyan-950/10 blur-3xl" />
      </div>

      <main className="flex-grow pt-28 pb-16 px-4 max-w-7xl mx-auto w-full">
        
        {/* Page Title */}
        <div className="mb-10 text-center md:text-left">
          <h1 className="text-3xl md:text-4xl font-bold font-sora text-osc-slate dark:text-white">Account Settings</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1.5 font-medium">
            Manage your personal profile, registered delivery addresses, and account actions.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT SIDEBAR PANEL */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* User Meta Glass Card */}
            <div className="glass-card p-6 text-center border border-white/40 dark:border-gray-700/20 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-blue-400/10 to-cyan-300/15 rounded-bl-full -z-10" />
              
              <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-tr from-osc-blue to-osc-cyan text-white flex items-center justify-center text-2xl font-bold font-sora shadow-lg shadow-blue-500/10 mb-4">
                {initials || <UserIcon size={32} />}
              </div>
              
              <h2 className="text-xl font-bold font-sora text-osc-slate dark:text-white">
                {firstName} {lastName}
              </h2>
              <p className="text-sm text-gray-400 dark:text-gray-500 font-medium mb-4 mt-0.5">{email}</p>
              
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50/80 dark:bg-blue-950/30 border border-blue-100/50 dark:border-blue-900/30 text-xs font-bold text-blue-600 dark:text-blue-400">
                <CheckCircle size={12} className="text-blue-500" /> Premium Member
              </span>
            </div>

            {/* Navigation Tabs Glass Card */}
            <div className="glass-card p-3 border border-white/40 dark:border-gray-700/20 space-y-1">
              <button
                onClick={() => setActiveSubTab("info")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-bold transition-all ${
                  activeSubTab === "info"
                    ? "bg-white dark:bg-gray-800 text-osc-blue shadow-sm border border-gray-100/60 dark:border-gray-700/50"
                    : "text-gray-500 hover:text-osc-blue hover:bg-white/40 dark:hover:bg-gray-700/20"
                }`}
              >
                <UserIcon size={18} /> Personal Info
              </button>
              
              <button
                onClick={() => setActiveSubTab("addresses")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-bold transition-all ${
                  activeSubTab === "addresses"
                    ? "bg-white dark:bg-gray-800 text-osc-blue shadow-sm border border-gray-100/60 dark:border-gray-700/50"
                    : "text-gray-500 hover:text-osc-blue hover:bg-white/40 dark:hover:bg-gray-700/20"
                }`}
              >
                <MapPin size={18} /> Manage Addresses ({addresses.length})
              </button>

              <button
                onClick={() => setActiveSubTab("quick")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-bold transition-all ${
                  activeSubTab === "quick"
                    ? "bg-white dark:bg-gray-800 text-osc-blue shadow-sm border border-gray-100/60 dark:border-gray-700/50"
                    : "text-gray-500 hover:text-osc-blue hover:bg-white/40 dark:hover:bg-gray-700/20"
                }`}
              >
                <ShoppingBag size={18} /> Quick Portal Actions
              </button>

              <button
                onClick={() => setActiveSubTab("pets")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-bold transition-all ${
                  activeSubTab === "pets"
                    ? "bg-white dark:bg-gray-800 text-osc-blue shadow-sm border border-gray-100/60 dark:border-gray-700/50"
                    : "text-gray-500 hover:text-osc-blue hover:bg-white/40 dark:hover:bg-gray-700/20"
                }`}
              >
                <PawPrint size={18} /> {pets.length > 0 ? `My Pets (${pets.length})` : "Create Pet Profile"}
              </button>

              <button
                onClick={() => setActiveSubTab("seller")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-bold transition-all ${
                  activeSubTab === "seller"
                    ? "bg-white dark:bg-gray-800 text-osc-blue shadow-sm border border-gray-100/60 dark:border-gray-700/50"
                    : "text-gray-500 hover:text-osc-blue hover:bg-white/40 dark:hover:bg-gray-700/20"
                }`}
              >
                <Briefcase size={18} /> Seller Portal
              </button>

              <button
                onClick={() => setActiveSubTab("payments")}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-bold transition-all ${
                  activeSubTab === "payments"
                    ? "bg-white dark:bg-gray-800 text-osc-blue shadow-sm border border-gray-100/60 dark:border-gray-700/50"
                    : "text-gray-500 hover:text-osc-blue hover:bg-white/40 dark:hover:bg-gray-700/20"
                }`}
              >
                <CreditCard size={18} /> Payments & Receipts
              </button>

              <div className="pt-2 border-t border-gray-100 dark:border-gray-750/50">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all"
                >
                  <LogOut size={18} /> Logout Account
                </button>
              </div>
            </div>

          </div>

          {/* RIGHT DETAIL PANEL */}
          <div className="lg:col-span-8">
            
            {/* SUBTAB: PERSONAL INFO */}
            {activeSubTab === "info" && (
              <div className="glass-card p-6 md:p-8 border border-white/40 dark:border-gray-700/20 space-y-6">
                <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-750 pb-4">
                  <h3 className="text-xl font-bold font-sora text-osc-slate dark:text-white">Profile Details</h3>
                  
                  {!isEditing && (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="flex items-center gap-1.5 text-xs font-bold text-osc-blue border border-osc-blue/20 px-3 py-1.5 rounded-full hover:bg-osc-pale-blue/30 transition-all"
                    >
                      <Edit3 size={14} /> Edit Details
                    </button>
                  )}
                </div>

                <form onSubmit={handleUpdateProfile} className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">First Name</label>
                      <input
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        disabled={!isEditing}
                        className="w-full px-4 py-3 rounded-lg border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-osc-blue/20 transition-all duration-200 disabled:bg-gray-50/50 dark:disabled:bg-gray-900/30 text-sm font-semibold"
                        required
                      />
                    </div>
                    
                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Last Name</label>
                      <input
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        disabled={!isEditing}
                        className="w-full px-4 py-3 rounded-lg border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-osc-blue/20 transition-all duration-200 disabled:bg-gray-50/50 dark:disabled:bg-gray-900/30 text-sm font-semibold"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Email Address</label>
                    <div className="relative">
                      <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={!isEditing}
                        className="w-full pl-12 pr-4 py-3 rounded-lg border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-osc-blue/20 transition-all duration-200 disabled:bg-gray-50/50 dark:disabled:bg-gray-900/30 text-sm font-semibold"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Mobile Phone</label>
                    <div className="relative">
                      <Phone size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        disabled={!isEditing}
                        className="w-full pl-12 pr-4 py-3 rounded-lg border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-osc-blue/20 transition-all duration-200 disabled:bg-gray-50/50 dark:disabled:bg-gray-900/30 text-sm font-semibold"
                      />
                    </div>
                  </div>

                  {isEditing && (
                    <div className="flex gap-3 pt-2">
                      <button
                        type="submit"
                        disabled={loading}
                        className="btn-primary py-3 px-6 flex items-center gap-2 transform hover:scale-[1.02] transition-transform text-sm"
                      >
                        <Save size={16} /> {loading ? "Saving Changes..." : "Save Changes"}
                      </button>
                      
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditing(false);
                          setFirstName(user.firstName || "");
                          setLastName(user.lastName || "");
                          setEmail(user.email || "");
                          setPhone(user.phone || "");
                        }}
                        className="btn-secondary py-3 px-6 text-sm"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </form>
              </div>
            )}

            {/* SUBTAB: MANAGE ADDRESSES */}
            {activeSubTab === "addresses" && (
              <div className="space-y-6">
                
                {/* List of Registered Addresses */}
                <div className="glass-card p-6 border border-white/40 dark:border-gray-700/20 space-y-4">
                  <h3 className="text-xl font-bold font-sora text-osc-slate dark:text-white border-b border-gray-100 dark:border-gray-750 pb-4">
                    Registered Delivery Addresses
                  </h3>

                  {addresses.length === 0 ? (
                    <p className="text-sm text-gray-400 dark:text-gray-500 font-medium py-6 text-center">
                      No shipping addresses saved yet. Save up to 3 addresses below!
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {addresses.map((item, idx) => (
                        <div
                          key={item._id || idx}
                          className="p-4 rounded-xl bg-white/45 dark:bg-gray-900/40 border border-gray-100/80 dark:border-gray-800 shadow-sm relative flex flex-col justify-between"
                        >
                          <div>
                            <span className="inline-block px-2.5 py-1 text-[10px] font-bold bg-blue-50/80 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 border border-blue-100/50 rounded-full mb-3 uppercase tracking-wider">
                              {item.label}
                            </span>
                            <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed font-semibold">
                              {item.address}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Add New Address Form */}
                {addresses.length < 3 && (
                  <div className="glass-card p-6 border border-white/40 dark:border-gray-700/20">
                    <h3 className="text-lg font-bold font-sora mb-4 flex items-center gap-2">
                      <Plus className="text-osc-blue" size={20} /> Add New Address
                    </h3>

                    <form onSubmit={handleAddAddress} className="space-y-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Address Label</label>
                        <select
                          value={addressLabel}
                          onChange={(e) => setAddressLabel(e.target.value)}
                          className="w-full px-4 py-3 rounded-lg border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-osc-blue/20 outline-none text-sm font-semibold"
                        >
                          <option value="Home">Home 🏠</option>
                          <option value="Work">Work 🏢</option>
                          <option value="Other">Other 📍</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Full Shipping Address</label>
                        <textarea
                          placeholder="House No, Apartment Name, Street, City, State - Pincode"
                          value={newAddress}
                          onChange={(e) => setNewAddress(e.target.value)}
                          className="w-full px-4 py-3 rounded-lg border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 focus:ring-2 focus:ring-osc-blue/20 outline-none text-sm font-semibold h-24 resize-none"
                          required
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={savingAddress}
                        className="btn-primary py-3 px-6 flex items-center gap-2 transform hover:scale-[1.02] transition-transform text-sm"
                      >
                        <Save size={16} /> {savingAddress ? "Saving..." : "Save Address"}
                      </button>
                    </form>
                  </div>
                )}

              </div>
            )}

            {/* SUBTAB: QUICK PORTALS */}
            {activeSubTab === "quick" && (
              <div className="glass-card p-6 md:p-8 border border-white/40 dark:border-gray-700/20 space-y-6">
                <h3 className="text-xl font-bold font-sora text-osc-slate dark:text-white border-b border-gray-100 dark:border-gray-750 pb-4">
                  Quick Actions Panel
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <a
                    href="/myorders"
                    className="p-5 rounded-xl bg-white/40 dark:bg-gray-900/35 border border-gray-100 dark:border-gray-800 shadow-sm flex items-center gap-4 hover:scale-[1.02] hover:bg-blue-50/20 transition-all duration-300"
                  >
                    <div className="bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 p-3.5 rounded-lg text-osc-blue shrink-0">
                      <ShoppingBag size={24} />
                    </div>
                    <div>
                      <h4 className="font-bold text-osc-slate dark:text-white text-base">My Shop Orders</h4>
                      <p className="text-xs text-gray-400 mt-0.5">Track shipping and review receipt details.</p>
                    </div>
                  </a>

                  <a
                    href="/my-appointments"
                    className="p-5 rounded-xl bg-white/40 dark:bg-gray-900/35 border border-gray-100 dark:border-gray-800 shadow-sm flex items-center gap-4 hover:scale-[1.02] hover:bg-blue-50/20 transition-all duration-300"
                  >
                    <div className="bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 p-3.5 rounded-lg text-osc-blue shrink-0">
                      <Calendar size={24} />
                    </div>
                    <div>
                      <h4 className="font-bold text-osc-slate dark:text-white text-base">My Vet Consultations</h4>
                      <p className="text-xs text-gray-400 mt-0.5">Check dates, times, and prescription notes.</p>
                    </div>
                  </a>

                  <button
                    onClick={() => setActiveSubTab("pets")}
                    className="p-5 rounded-xl bg-white/40 dark:bg-gray-900/35 border border-gray-100 dark:border-gray-800 shadow-sm flex items-center gap-4 hover:scale-[1.02] hover:bg-blue-50/20 transition-all duration-300 text-left w-full focus:outline-none"
                  >
                    <div className="bg-gradient-to-tr from-blue-500/10 to-cyan-500/10 p-3.5 rounded-lg text-osc-blue shrink-0">
                      <PawPrint size={24} />
                    </div>
                    <div>
                      <h4 className="font-bold text-osc-slate dark:text-white text-base">
                        {pets.length > 0 ? "My Pet Profiles" : "Create Pet Profile"}
                      </h4>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {pets.length > 0 ? `Manage your ${pets.length} registered pets.` : "Register pet details, age, weight, and history."}
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {/* SUBTAB: MY PETS */}
            {activeSubTab === "pets" && (
              <div className="glass-card p-6 md:p-8 border border-white/40 dark:border-gray-700/20 space-y-6">
                <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-750 pb-4">
                  <h3 className="text-xl font-bold font-sora text-osc-slate dark:text-white">Registered Pets</h3>
                  <button
                    onClick={() => window.location.href = "/createpetprofile"}
                    className="flex items-center gap-1.5 text-xs font-bold text-osc-blue border border-osc-blue/20 px-3 py-1.5 rounded-full hover:bg-osc-pale-blue/30 transition-all"
                  >
                    <Plus size={14} /> Add Pet Profile
                  </button>
                </div>

                {loadingPets ? (
                  <div className="text-center py-12 text-gray-400">Loading pet profiles...</div>
                ) : pets.length === 0 ? (
                  <div className="text-center py-12 space-y-4">
                    <PawPrint size={48} className="mx-auto text-gray-300 dark:text-gray-750 animate-pulse" />
                    <div className="space-y-1">
                      <h4 className="text-base font-bold text-osc-slate dark:text-white">No Registered Pets</h4>
                      <p className="text-sm text-gray-500">Create a pet profile to manage their health record, track vaccinations, and book vet visits.</p>
                    </div>
                    <button
                      onClick={() => window.location.href = "/createpetprofile"}
                      className="btn-primary py-2 px-5 text-xs"
                    >
                      Register Pet Profile
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {pets.map((pet) => (
                      <div
                        key={pet._id}
                        className="p-5 rounded-xl bg-white/40 dark:bg-gray-900/35 border border-white/40 dark:border-gray-800 shadow-sm flex gap-4 hover:scale-[1.01] transition-transform duration-300 relative group"
                      >
                        {/* Pet Photo */}
                        <div className="w-16 h-16 rounded-full overflow-hidden border border-gray-100 dark:border-gray-800 bg-muted shrink-0 flex items-center justify-center">
                          {pet.photo ? (
                            <img
                              src={formatImageUrl(pet.photo, API_URL)}
                              className="w-full h-full object-cover"
                              alt={pet.name}
                            />
                          ) : (
                            <PawPrint className="w-8 h-8 text-gray-300" />
                          )}
                        </div>

                        {/* Pet Details */}
                        <div className="space-y-1">
                          <h4 className="font-extrabold text-osc-slate dark:text-white text-base">{pet.name}</h4>
                          <p className="text-xs text-gray-400 font-semibold uppercase">{pet.type} &bull; {pet.breed || "Mixed Breed"}</p>
                          <p className="text-xs text-gray-500 font-medium">Age: {pet.age} &bull; Gender: {pet.gender}</p>
                          
                          {/* Badges */}
                          <div className="flex flex-wrap gap-1.5 pt-1.5">
                            {pet.vaccinated && (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-green-50 dark:bg-green-950/20 text-green-600 dark:text-green-400 border border-green-150/30 font-semibold">
                                Vaccinated
                              </span>
                            )}
                            {pet.dewormed && (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 border border-blue-150/30 font-semibold">
                                Dewormed
                              </span>
                            )}
                            {pet.isForAdoption && (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 border border-emerald-150/30 font-semibold">
                                Listed for Adoption
                              </span>
                            )}
                          </div>

                          {/* Adoption Toggle Button */}
                          <div className="pt-2">
                            <button
                              onClick={() => handleToggleAdoption(pet._id, !!pet.isForAdoption)}
                              className={`text-[10px] font-extrabold px-3 py-1 rounded-lg border transition-all ${
                                pet.isForAdoption
                                  ? "bg-amber-50 border-amber-200 text-amber-600 hover:bg-amber-100"
                                  : "bg-emerald-50 border-emerald-200 text-emerald-600 hover:bg-emerald-100"
                              }`}
                            >
                              {pet.isForAdoption ? "Remove from Adoption" : "List for Adoption"}
                            </button>
                          </div>
                        </div>

                        {/* Delete action */}
                        <button
                          onClick={() => handleDeletePet(pet._id)}
                          className="absolute top-4 right-4 p-2 text-gray-400 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                          title="Delete pet profile"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeSubTab === "seller" && (
              <div className="space-y-6">
                {!user.isSeller ? (
                  <div className="glass-card p-6 md:p-8 border border-white/40 dark:border-gray-700/20 space-y-6 text-left">
                    <div className="border-b border-gray-150 pb-4">
                      <h3 className="text-xl font-bold font-sora text-osc-slate dark:text-white flex items-center gap-2">
                        <Briefcase className="text-osc-blue" size={24} /> Become a Verified Seller
                      </h3>
                      <p className="text-gray-500 dark:text-gray-400 text-sm mt-1.5 font-medium">
                        Start posting your pets for selling safely. Fill in your business or contact details to create your seller portal profile.
                      </p>
                    </div>

                    <form onSubmit={handleRegisterSeller} className="space-y-5">
                      <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Shop / Seller Name</label>
                        <input
                          type="text"
                          value={shopName}
                          onChange={(e) => setShopName(e.target.value)}
                          placeholder="e.g. Happy Tails Kennel or John's Pet Care"
                          className="w-full px-4 py-3 rounded-lg border border-gray-200 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-osc-blue/20 text-sm font-semibold"
                          required
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Business Phone</label>
                          <input
                            type="tel"
                            value={businessPhone}
                            onChange={(e) => setBusinessPhone(e.target.value)}
                            placeholder="10-digit mobile number"
                            className="w-full px-4 py-3 rounded-lg border border-gray-200 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-osc-blue/20 text-sm font-semibold"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Business Email</label>
                          <input
                            type="email"
                            value={businessEmail}
                            onChange={(e) => setBusinessEmail(e.target.value)}
                            placeholder="seller@example.com"
                            className="w-full px-4 py-3 rounded-lg border border-gray-200 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-osc-blue/20 text-sm font-semibold"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5">Business Address</label>
                        <textarea
                          value={businessAddress}
                          onChange={(e) => setBusinessAddress(e.target.value)}
                          placeholder="Full address of your shop/residence"
                          className="w-full px-4 py-3 rounded-lg border border-gray-200 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-osc-blue/20 text-sm font-semibold h-24 resize-none"
                          required
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={registeringSeller}
                        className="btn-primary py-3 px-6 flex items-center gap-2 transform hover:scale-[1.02] transition-transform text-sm"
                      >
                        {registeringSeller ? "Registering..." : "Register as Seller"}
                      </button>
                    </form>
                  </div>
                ) : (
                  <div className="space-y-6 text-left">
                    <div className="glass-card p-6 border border-white/40 dark:border-gray-700/20">
                      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div>
                          <h3 className="text-xl font-bold font-sora text-osc-slate dark:text-white flex items-center gap-2">
                            <Briefcase className="text-osc-blue" size={24} /> {user.sellerDetails?.shopName || "Seller Portal"}
                          </h3>
                          <p className="text-gray-400 dark:text-gray-400 text-xs mt-1">
                            Status: <span className="text-green-600 font-bold uppercase">Active Verified Seller</span>
                          </p>
                        </div>
                        
                        <button
                          onClick={() => setShowAddPetForm(!showAddPetForm)}
                          className="btn-primary py-2.5 px-5 text-xs flex items-center gap-1.5"
                        >
                          {showAddPetForm ? "Show Active Listings" : "List a Pet for Sale"}
                        </button>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
                        <div className="bg-blue-50/50 p-4 rounded-2xl border border-blue-100/50">
                          <span className="text-xs text-blue-600 font-bold uppercase tracking-wider block">Pets for Sale</span>
                          <span className="text-2xl font-black text-[#141414] mt-1 block">
                            {pets.filter(p => p.isForSale).length}
                          </span>
                        </div>
                        <div className="bg-green-50/50 p-4 rounded-2xl border border-green-100/50">
                          <span className="text-xs text-green-600 font-bold uppercase tracking-wider block">Shop Name</span>
                          <span className="text-sm font-extrabold text-[#141414] mt-1 block truncate">
                            {user.sellerDetails?.shopName || "N/A"}
                          </span>
                        </div>
                        <div className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100/50">
                          <span className="text-xs text-indigo-600 font-bold uppercase tracking-wider block">Sales Contact</span>
                          <span className="text-sm font-extrabold text-[#141414] mt-1 block truncate">
                            {user.sellerDetails?.businessPhone || "N/A"}
                          </span>
                        </div>
                        <div className="bg-amber-50/50 p-4 rounded-2xl border border-amber-100/50">
                          <span className="text-xs text-amber-600 font-bold uppercase tracking-wider block">Sales Email</span>
                          <span className="text-sm font-extrabold text-[#141414] mt-1 block truncate">
                            {user.sellerDetails?.businessEmail || "N/A"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {showAddPetForm ? (
                      <div className="glass-card p-6 border border-white/40 dark:border-gray-700/20">
                        <h4 className="text-lg font-bold font-sora mb-4 border-b pb-2">List New Pet for Sale</h4>
                        <form onSubmit={handleAddSalePet} className="space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Pet Name *</label>
                              <input
                                type="text"
                                value={salePetForm.name}
                                onChange={(e) => setSalePetForm({ ...salePetForm, name: e.target.value })}
                                placeholder="Pet Name"
                                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:ring-1 focus:ring-osc-blue text-sm font-semibold font-sora"
                                required
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Pet Type *</label>
                              <select
                                value={salePetForm.type}
                                onChange={(e) => setSalePetForm({ ...salePetForm, type: e.target.value })}
                                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none text-sm font-semibold"
                              >
                                <option value="Dog">Dog</option>
                                <option value="Cat">Cat</option>
                                <option value="Bird">Bird</option>
                                <option value="Rabbit">Rabbit</option>
                                <option value="Other">Other</option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Breed *</label>
                              <input
                                type="text"
                                value={salePetForm.breed}
                                onChange={(e) => setSalePetForm({ ...salePetForm, breed: e.target.value })}
                                placeholder="e.g. Golden Retriever"
                                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:ring-1 focus:ring-osc-blue text-sm font-semibold"
                                required
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Gender *</label>
                              <select
                                value={salePetForm.gender}
                                onChange={(e) => setSalePetForm({ ...salePetForm, gender: e.target.value })}
                                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none text-sm font-semibold"
                              >
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Date of Birth *</label>
                              <input
                                type="date"
                                value={salePetForm.dob}
                                onChange={(e) => setSalePetForm({ ...salePetForm, dob: e.target.value })}
                                max={new Date().toISOString().split("T")[0]}
                                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:ring-1 focus:ring-osc-blue text-sm font-semibold"
                                required
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Weight (kg)</label>
                              <input
                                type="number"
                                value={salePetForm.weight}
                                onChange={(e) => setSalePetForm({ ...salePetForm, weight: e.target.value })}
                                placeholder="Weight in kg"
                                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:ring-1 focus:ring-osc-blue text-sm font-semibold"
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Location *</label>
                              <input
                                type="text"
                                value={salePetForm.location}
                                onChange={(e) => setSalePetForm({ ...salePetForm, location: e.target.value })}
                                placeholder="City Name"
                                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:ring-1 focus:ring-osc-blue text-sm font-semibold"
                                required
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Price ($) *</label>
                              <input
                                type="number"
                                value={salePetForm.price}
                                onChange={(e) => setSalePetForm({ ...salePetForm, price: e.target.value })}
                                placeholder="Sale Price in USD"
                                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:ring-1 focus:ring-osc-blue text-sm font-semibold"
                                required
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Pet Description</label>
                            <textarea
                              value={salePetForm.description}
                              onChange={(e) => setSalePetForm({ ...salePetForm, description: e.target.value })}
                              placeholder="Tell buyers about this pet's temperament, habits, vaccine status..."
                              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-900 focus:outline-none focus:ring-1 focus:ring-osc-blue text-sm font-semibold h-20 resize-none"
                            />
                          </div>

                          <div className="flex gap-4">
                            <label className="flex items-center gap-2 text-xs font-bold text-gray-600 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={salePetForm.vaccinated}
                                onChange={(e) => setSalePetForm({ ...salePetForm, vaccinated: e.target.checked })}
                                className="rounded text-[#ED0027] focus:ring-[#ED0027] w-4 h-4"
                              />
                              Vaccinated
                            </label>

                            <label className="flex items-center gap-2 text-xs font-bold text-gray-600 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={salePetForm.dewormed}
                                onChange={(e) => setSalePetForm({ ...salePetForm, dewormed: e.target.checked })}
                                className="rounded text-[#ED0027] focus:ring-[#ED0027] w-4 h-4"
                              />
                              Dewormed
                            </label>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Pet Photo</label>
                            <div className="flex items-center gap-4">
                              <button
                                type="button"
                                onClick={() => {
                                  const fileInput = document.getElementById("salePetPhotoInput");
                                  fileInput?.click();
                                }}
                                className="px-4 py-2.5 rounded-xl border border-dashed border-gray-300 text-gray-500 text-xs font-bold hover:bg-slate-50"
                              >
                                Upload Photo
                              </button>
                              <input
                                id="salePetPhotoInput"
                                type="file"
                                accept="image/*"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    setSalePetPhoto(file);
                                    const reader = new FileReader();
                                    reader.onloadend = () => {
                                      setSalePetPhotoPreview(reader.result as string);
                                    };
                                    reader.readAsDataURL(file);
                                  }
                                }}
                                className="hidden"
                              />
                              {salePetPhotoPreview && (
                                <img
                                  src={salePetPhotoPreview}
                                  alt="Preview"
                                  className="w-16 h-16 rounded-xl object-cover border border-gray-200"
                                />
                              )}
                            </div>
                          </div>

                          <div className="flex gap-2 pt-2">
                            <button
                              type="submit"
                              disabled={submittingSalePet}
                              className="btn-primary py-2.5 px-6 text-xs"
                            >
                              {submittingSalePet ? "Submitting..." : "Post Listing"}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setShowAddPetForm(false);
                                setSalePetPhoto(null);
                                setSalePetPhotoPreview(null);
                              }}
                              className="btn-secondary py-2.5 px-6 text-xs"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      </div>
                    ) : (
                      <div className="glass-card p-6 border border-white/40 dark:border-gray-700/20 space-y-4">
                        <h4 className="text-lg font-bold font-sora border-b pb-2">Active listings for Sale</h4>
                        {pets.filter(p => p.isForSale).length === 0 ? (
                          <p className="text-sm text-gray-400 font-medium py-6 text-center">
                            No listings for sale. Create your first listing using the "List a Pet for Sale" button above!
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {pets.filter(p => p.isForSale).map((pet) => (
                              <div
                                key={pet._id}
                                className="p-5 rounded-xl bg-white/40 dark:bg-gray-900/35 border border-white/40 dark:border-gray-800 shadow-sm flex gap-4 hover:scale-[1.01] transition-transform duration-300 relative group"
                              >
                                <div className="w-16 h-16 rounded-full overflow-hidden border border-gray-100 dark:border-gray-800 bg-muted shrink-0 flex items-center justify-center">
                                  {pet.photo ? (
                                    <img
                                      src={pet.photo.startsWith("http") || pet.photo.startsWith("data:") ? pet.photo : `${API_URL}/${pet.photo}`}
                                      alt={pet.name}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <PawPrint className="w-8 h-8 text-gray-300" />
                                  )}
                                </div>
                                <div className="space-y-1">
                                  <h4 className="font-extrabold text-osc-slate dark:text-white text-base">{pet.name}</h4>
                                  <p className="text-xs text-gray-450 font-bold uppercase">{pet.breed || "Mixed Breed"} &bull; {pet.gender}</p>
                                  <p className="text-xs font-black text-blue-600">${pet.price.toLocaleString()}</p>
                                </div>

                                <button
                                  onClick={() => handleDeletePet(pet._id)}
                                  className="absolute top-4 right-4 p-2 text-gray-400 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                                  title="Delete Listing"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* SUBTAB: PAYMENTS & TRANSACTION HISTORY */}
            {activeSubTab === "payments" && (
              <div className="glass-card p-6 md:p-8 border border-white/40 dark:border-gray-700/20 space-y-6">
                <div className="flex justify-between items-center border-b border-gray-100 dark:border-gray-750 pb-4">
                  <div>
                    <h3 className="text-xl font-bold font-sora text-osc-slate dark:text-white">Payment Receipts & History</h3>
                    <p className="text-xs text-gray-500 mt-1">Verified digital receipts and transactions captured via Razorpay</p>
                  </div>
                  <button
                    onClick={loadPayments}
                    disabled={loadingPayments}
                    className="text-xs font-bold text-osc-blue hover:underline"
                  >
                    Refresh
                  </button>
                </div>

                {loadingPayments ? (
                  <div className="py-12 text-center text-gray-400">
                    <Loader2 size={24} className="animate-spin mx-auto mb-2 text-osc-blue" />
                    <p className="text-xs font-bold">Loading payment receipts...</p>
                  </div>
                ) : payments.length === 0 ? (
                  <div className="py-12 text-center text-gray-400 space-y-2">
                    <CreditCard size={36} className="mx-auto text-gray-300 dark:text-gray-600" />
                    <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No payment transactions found</p>
                    <p className="text-xs text-gray-500 max-w-sm mx-auto">
                      Transactions for Store orders, Vet consultations, and Pet services will appear here with downloadable receipt records.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-gray-100 dark:border-gray-800 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                          <th className="pb-3">Transaction / ID</th>
                          <th className="pb-3">Module</th>
                          <th className="pb-3">Amount</th>
                          <th className="pb-3">Method</th>
                          <th className="pb-3">Date</th>
                          <th className="pb-3 text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
                        {payments.map((p: any) => (
                          <tr key={p._id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                            <td className="py-3.5">
                              <p className="font-bold text-slate-800 dark:text-slate-200 font-mono text-[11px]">
                                {p.razorpayPaymentId || p._id.slice(-8)}
                              </p>
                              <p className="text-[10px] text-gray-400">Order: {p.razorpayOrderId || "N/A"}</p>
                            </td>
                            <td className="py-3.5">
                              <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-bold text-[10px] uppercase">
                                {p.module}
                              </span>
                            </td>
                            <td className="py-3.5 font-extrabold text-sm text-slate-900 dark:text-white">
                              ${p.amount?.toLocaleString()}
                            </td>
                            <td className="py-3.5 uppercase text-gray-500 font-semibold text-[11px]">
                              {p.paymentMethod || "Razorpay"}
                            </td>
                            <td className="py-3.5 text-gray-500 text-[11px]">
                              {new Date(p.createdAt).toLocaleDateString()}
                            </td>
                            <td className="py-3.5 text-right">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                                p.status === "PAID"
                                  ? "bg-green-50 text-green-600 dark:bg-green-950/20"
                                  : p.status === "PENDING"
                                  ? "bg-amber-50 text-amber-600 dark:bg-amber-950/20"
                                  : "bg-red-50 text-red-600 dark:bg-red-950/20"
                              }`}>
                                {p.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

          </div>

        </div>

      </main>

      <Footer />
    </div>
  );
};

export default UserProfile;
