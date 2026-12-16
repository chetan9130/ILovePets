import { useState, useEffect, useRef } from "react";
import { Helmet } from "react-helmet-async";
import axios from "@/lib/axios";
import { motion, AnimatePresence } from "framer-motion";
import { 
  PawPrint, Plus, Trash2, Edit2, Check, X, Calendar, 
  Scale, FileText, Camera, Loader2, Sparkles, Heart, 
  Info, ArrowLeft, AlertCircle, HeartHandshake, MapPin, CheckCircle, PlusCircle, Lock,
  ChevronRight
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { API_URL as API, cn } from "@/lib/utils";

interface PetType {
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
  medicalNotes: string;
  photo: string;
  ownerId: string;
  createdAt: string;
}

export default function CreatePetProfile() {
  const [activeTab, setActiveTab] = useState<"list" | "form">("list");
  const [formStep, setFormStep] = useState(1);
  const [editPetId, setEditPetId] = useState<string | null>(null);
  const [pets, setPets] = useState<PetType[]>([]);
  const [loadingPets, setLoadingPets] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [user, setUser] = useState<any>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form State
  const [form, setForm] = useState<any>({
    name: "",
    type: "Dog",
    breed: "",
    gender: "Male",
    dob: "",
    weight: "15",
    location: "",
    description: "",
    vaccinated: true,
    dewormed: true,
    medicalNotes: "",
    // Wizard Meta Fields
    size: "Medium",
    coatType: "Medium",
    color: "",
    markings: "",
    lookingFor: "Female",
    breedPreference: "Any breed",
    ageRangePreference: "1 year to 5 years",
    radius: "10 km",
    sizePreference: "Medium (10-25 kg)",
    specialPreferences: "Good with kids, Active",
  });
  
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);

  // Load User from LocalStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem("user");
      if (stored && stored !== "undefined") {
        const userData = JSON.parse(stored);
        setUser(userData);
      } else {
        setLoadingPets(false);
      }
    } catch (e) {
      console.error("Failed to parse user data:", e);
      setLoadingPets(false);
    }
  }, []);

  // Fetch Pets
  const fetchPets = async () => {
    if (!user?._id) return;
    setLoadingPets(true);
    try {
      const res = await axios.get(`${API}/pets/owner/${user._id}`);
      setPets(res.data);
    } catch (err) {
      console.error("Error fetching pets:", err);
      toast({
        title: "Error fetching pets",
        description: "We couldn't retrieve your pet profiles at this moment.",
        variant: "destructive",
      });
    } finally {
      setLoadingPets(false);
    }
  };

  useEffect(() => {
    if (user?._id) {
      fetchPets();
    }
  }, [user]);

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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhoto(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Metadata serialization helper
  const serializeForm = (rawForm: any) => {
    const meta = {
      size: rawForm.size,
      coatType: rawForm.coatType,
      color: rawForm.color,
      markings: rawForm.markings,
      lookingFor: rawForm.lookingFor,
      breedPreference: rawForm.breedPreference,
      ageRangePreference: rawForm.ageRangePreference,
      radius: rawForm.radius,
      sizePreference: rawForm.sizePreference,
      specialPreferences: rawForm.specialPreferences,
    };
    return {
      ...rawForm,
      description: rawForm.description, 
      medicalNotes: JSON.stringify(meta), 
    };
  };

  const deserializeForm = (pet: any) => {
    let meta: any = {};
    try {
      if (pet.medicalNotes && pet.medicalNotes.startsWith("{")) {
        meta = JSON.parse(pet.medicalNotes);
      }
    } catch (e) {
      console.error("Failed to parse metadata", e);
    }
    return {
      name: pet.name || "",
      type: pet.type || "Dog",
      breed: pet.breed || "",
      gender: pet.gender || "Male",
      dob: pet.dob || "",
      weight: pet.weight || "15",
      location: pet.location || "",
      description: pet.description || "",
      vaccinated: pet.vaccinated || false,
      dewormed: pet.dewormed || false,
      medicalNotes: pet.medicalNotes || "",
      // Meta fields
      size: meta.size || "Medium",
      coatType: meta.coatType || "Medium",
      color: meta.color || "",
      markings: meta.markings || "",
      lookingFor: meta.lookingFor || "Female",
      breedPreference: meta.breedPreference || "Any breed",
      ageRangePreference: meta.ageRangePreference || "1 year to 5 years",
      radius: meta.radius || "10 km",
      sizePreference: meta.sizePreference || "Medium (10-25 kg)",
      specialPreferences: meta.specialPreferences || "Good with kids, Active",
    };
  };

  const handleAddClick = () => {
    setEditPetId(null);
    setForm({
      name: "",
      type: "Dog",
      breed: "",
      gender: "Male",
      dob: "",
      weight: "15",
      location: "",
      description: "",
      vaccinated: true,
      dewormed: true,
      medicalNotes: "",
      size: "Medium",
      coatType: "Medium",
      color: "",
      markings: "",
      lookingFor: "Female",
      breedPreference: "Any breed",
      ageRangePreference: "1 year to 5 years",
      radius: "10 km",
      sizePreference: "Medium (10-25 kg)",
      specialPreferences: "Good with kids, Active",
    });
    setPhotoPreview(null);
    setPhoto(null);
    setFormStep(1);
    setActiveTab("form");
  };

  const handleEditClick = (pet: PetType) => {
    setEditPetId(pet._id);
    const deserialized = deserializeForm(pet);
    setForm(deserialized);
    setFormStep(1);
    if (pet.photo) {
      setPhotoPreview(pet.photo.startsWith("http") || pet.photo.startsWith("data:") ? pet.photo : `${API}/${pet.photo}`);
    } else {
      setPhotoPreview(null);
    }
    setPhoto(null);
    setActiveTab("form");
  };

  const submitPet = async () => {
    if (!form.name.trim()) {
      toast({
        title: "Name Required",
        description: "Please specify a name for your pet.",
        variant: "destructive",
      });
      return;
    }
    if (!form.breed.trim()) {
      toast({
        title: "Breed Required",
        description: "Please enter your pet's breed.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    try {
      const serialized = serializeForm(form);
      const data = new FormData();
      Object.keys(serialized).forEach(key => {
        data.append(key, serialized[key]);
      });
      if (photo) {
        data.append("photo", photo);
      }
      data.append("ownerId", user._id);
      
      if (form.dob) {
        data.append("age", calculateAge(form.dob));
      }

      if (editPetId) {
        await axios.put(`${API}/pets/${editPetId}`, data);
        toast({
          title: "Profile Updated 🐾",
          description: `${form.name}'s profile has been updated successfully.`,
        });
      } else {
        await axios.post(`${API}/pets`, data);
        toast({
          title: "Profile Created 🎉",
          description: `${form.name} has been added to your pet family.`,
        });
      }

      await fetchPets();
      setActiveTab("list");
    } catch (err: any) {
      console.error("Save Pet Error:", err);
      toast({
        title: "Failed to Save",
        description: err.response?.data?.error || "An error occurred while saving the pet profile.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePet = async (petId: string, name: string) => {
    if (!window.confirm(`Are you sure you want to remove ${name}'s profile? This action cannot be undone.`)) {
      return;
    }

    try {
      await axios.delete(`${API}/pets/${petId}`);
      toast({
        title: "Profile Deleted 🐾",
        description: `${name} has been removed from your account.`,
      });
      fetchPets();
    } catch (err) {
      console.error("Delete Pet Error:", err);
      toast({
        title: "Delete Failed",
        description: "We couldn't delete the pet profile. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleNextStep = () => {
    if (formStep === 1) {
      if (!form.name.trim() || !form.breed.trim() || !form.dob || !form.location.trim()) {
        toast({ title: "Please fill out all required fields", variant: "destructive" });
        return;
      }
    }
    if (formStep === 3) {
      // Step 3 Preferences validated, continue to review
    }
    if (formStep === 4) {
      submitPet();
      return;
    }
    setFormStep(prev => prev + 1);
  };

  const handleBackStep = () => {
    setFormStep(prev => prev - 1);
  };

  // Helper for size selects
  const selectSize = (sizeName: "Small" | "Medium" | "Large", defaultWeight: string) => {
    setForm({ ...form, size: sizeName, weight: defaultWeight });
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col justify-between font-sans">
      <Helmet>
        <title>Register Pet Profile | Health Records | ILovePets</title>
      </Helmet>
      <Header />

      <main className="flex-grow pt-28 pb-16 px-4 sm:px-6 md:px-8 max-w-7xl mx-auto w-full">
        
        {/* LIST VIEW */}
        {activeTab === "list" && (
          <div className="space-y-8">
            {/* Header Banner */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
              <div>
                <div className="flex items-center gap-2.5 mb-1">
                  <h1 className="text-3xl font-extrabold font-sans text-[#141414] dark:text-white">
                    Pet Profiles
                  </h1>
                  {user && (
                    <span className="bg-[#FFF1F2] text-[#ED0027] text-xs font-extrabold px-3 py-1 rounded-full">
                      {pets.length} {pets.length === 1 ? "Pet" : "Pets"}
                    </span>
                  )}
                </div>
                <p className="text-gray-500 text-sm">
                  Manage your beloved pet companions, breeding matchmaking details, and records.
                </p>
              </div>
              
              {user && (
                <button
                  onClick={handleAddClick}
                  className="bg-[#ED0027] hover:bg-[#C8001F] text-white font-extrabold text-sm px-6 py-3 rounded-[12px] shadow-sm hover:shadow-md transition-all flex items-center gap-2"
                >
                  <Plus size={18} />
                  Register New Pet
                </button>
              )}
            </div>

            {/* User Not Logged In */}
            {!user ? (
              <div className="bg-white dark:bg-gray-900 rounded-xl p-12 text-center shadow-sm border border-gray-100 dark:border-gray-800 max-w-md mx-auto mt-12">
                <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center mx-auto mb-6">
                  <AlertCircle size={32} />
                </div>
                <h3 className="text-xl font-bold mb-2">Access Restricted</h3>
                <p className="text-gray-500 text-sm mb-6">
                  You need to log in to create and manage pet profiles.
                </p>
                <button
                  onClick={() => window.location.href = "/login"}
                  className="bg-[#ED0027] hover:bg-[#C8001F] text-white font-extrabold w-full py-3 rounded-[12px] shadow-sm transition-all"
                >
                  Login Now
                </button>
              </div>
            ) : loadingPets ? (
              <div className="flex flex-col items-center justify-center py-20 text-gray-500">
                <Loader2 className="animate-spin text-[#ED0027] mb-4" size={40} />
                <p className="text-sm font-medium">Fetching pet profiles...</p>
              </div>
            ) : pets.length === 0 ? (
              <div className="bg-white dark:bg-gray-900 rounded-xl p-12 text-center shadow-sm border border-gray-100 dark:border-gray-800">
                <div className="w-20 h-20 bg-[#FFF1F2] text-[#ED0027] rounded-full flex items-center justify-center mx-auto mb-6">
                  <PawPrint size={40} className="transform rotate-12" />
                </div>
                <h3 className="text-2xl font-bold mb-2 text-[#141414] dark:text-white">
                  No Pets Registered Yet
                </h3>
                <p className="text-gray-500 max-w-sm mx-auto mb-6 text-sm">
                  Keep all your pets' medical records, breed information, and personal details organized in one secure place.
                </p>
                <button
                  onClick={handleAddClick}
                  className="bg-[#ED0027] hover:bg-[#C8001F] text-white font-extrabold text-sm px-6 py-3 rounded-[12px] shadow-sm hover:shadow-md transition-all flex items-center gap-2 mx-auto"
                >
                  <PlusCircle size={18} />
                  Register Your First Pet
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {pets.map((pet) => {
                  const info = deserializeForm(pet);
                  return (
                    <div
                      key={pet._id}
                      className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden flex flex-col h-full relative"
                    >
                      {/* Accent Top Bar */}
                      <div className="h-2.5 w-full bg-gradient-to-r from-blue-400 via-[#ED0027] to-indigo-500" />

                      {/* Pet Image Header */}
                      <div className="p-6 pb-2 flex items-center gap-4">
                        <div className="relative w-16 h-16 rounded-2xl overflow-hidden bg-gray-50 border border-gray-150 shadow-sm shrink-0 flex items-center justify-center">
                          {pet.photo ? (
                            <img 
                              src={pet.photo.startsWith("http") || pet.photo.startsWith("data:") ? pet.photo : `${API}/${pet.photo}`}
                              alt={pet.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <PawPrint size={24} className="text-gray-300" />
                          )}
                        </div>
                        <div className="min-w-0 text-left">
                          <h3 className="text-xl font-extrabold text-[#141414] dark:text-white truncate font-sans">
                            {pet.name}
                          </h3>
                          <span className={cn(
                            "inline-flex items-center text-xs font-bold px-2.5 py-0.5 rounded-full mt-1",
                            pet.gender === "Female" 
                              ? "bg-rose-50 text-rose-600"
                              : "bg-blue-50 text-blue-600"
                          )}>
                            {pet.gender}
                          </span>
                        </div>
                      </div>

                      {/* Details Grid */}
                      <div className="px-6 py-4 flex-grow text-left">
                        <div className="grid grid-cols-2 gap-3 text-xs bg-gray-50 dark:bg-gray-800/40 p-3.5 rounded-xl mb-4">
                          <div>
                            <p className="text-gray-400 uppercase tracking-wider font-bold text-[10px]">Breed</p>
                            <p className="font-extrabold text-gray-700 dark:text-gray-200 truncate mt-0.5">{pet.breed || "Unknown"}</p>
                          </div>
                          <div>
                            <p className="text-gray-400 uppercase tracking-wider font-bold text-[10px]">Age</p>
                            <p className="font-extrabold text-gray-700 dark:text-gray-200 truncate mt-0.5">{calculateAge(pet.dob)}</p>
                          </div>
                          <div>
                            <p className="text-gray-400 uppercase tracking-wider font-bold text-[10px]">Weight</p>
                            <p className="font-extrabold text-gray-700 dark:text-gray-200 truncate mt-0.5">{pet.weight ? `${pet.weight} kg` : "N/A"}</p>
                          </div>
                          <div>
                            <p className="text-gray-400 uppercase tracking-wider font-bold text-[10px]">Type</p>
                            <p className="font-extrabold text-gray-700 dark:text-gray-200 truncate mt-0.5">{pet.type || "Dog"}</p>
                          </div>
                        </div>

                        {pet.location && (
                          <div className="flex items-center gap-1.5 text-xs text-gray-400 font-semibold mb-2">
                            <MapPin size={13} className="text-gray-400" />
                            <span>{pet.location}</span>
                          </div>
                        )}

                        {pet.description && (
                          <p className="text-xs text-gray-500 line-clamp-3 bg-gray-50/50 p-2.5 rounded-lg border border-gray-100">
                            {pet.description}
                          </p>
                        )}
                      </div>

                      {/* Card Footer Actions */}
                      <div className="mt-auto px-6 py-4 bg-gray-50 dark:bg-gray-800/20 border-t border-gray-100 dark:border-gray-800 flex justify-between gap-3">
                        <button
                          onClick={() => handleEditClick(pet)}
                          className="flex items-center justify-center gap-1.5 flex-1 py-2.5 text-xs font-extrabold rounded-xl border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
                        >
                          <Edit2 size={13} />
                          Edit Profile
                        </button>
                        <button
                          onClick={() => handleDeletePet(pet._id, pet.name)}
                          className="flex items-center justify-center gap-1.5 flex-1 py-2.5 text-xs font-extrabold rounded-xl border border-rose-100 bg-white text-rose-600 hover:bg-rose-50 transition-colors shadow-sm"
                        >
                          <Trash2 size={13} />
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 4-STEP WIZARD FORM VIEW */}
        {activeTab === "form" && (
          <div className="space-y-6">
            
            {/* Back to List */}
            <div className="flex items-center justify-between pb-4 border-b border-gray-150">
              <button
                onClick={() => setActiveTab("list")}
                className="text-gray-500 hover:text-[#ED0027] flex items-center gap-1.5 text-sm font-bold transition-colors"
              >
                <ArrowLeft size={16} />
                Back to My Pets
              </button>
              <h2 className="text-xl font-black text-[#141414] dark:text-white">
                {editPetId ? "Edit Pet Profile" : "Register Your Pet"}
              </h2>
            </div>

            {/* STEP PROGRESS STEPPER */}
            <div className="relative w-full max-w-2xl mx-auto flex items-center justify-between py-4">
              {/* Stepper Dotted Line */}
              <div className="absolute top-[32px] left-[10%] right-[10%] h-0 border-t-2 border-dashed border-gray-200 z-0" />
              
              {[
                { step: 1, label: "Basic Info" },
                { step: 2, label: "About Pet" },
                { step: 3, label: "Preferences" },
                { step: 4, label: "Review" }
              ].map((item, idx) => {
                const isActive = formStep === item.step;
                const isCompleted = formStep > item.step;
                return (
                  <div key={idx} className="flex-1 flex flex-col items-center relative">
                    <div
                      className={cn(
                        "w-9 h-9 rounded-full flex items-center justify-center border-2 text-xs font-black relative z-10 transition-all",
                        isCompleted
                          ? "bg-[#ED0027] border-[#ED0027] text-white"
                          : isActive
                          ? "bg-[#ED0027] border-[#ED0027] text-white shadow-md shadow-blue-500/20"
                          : "bg-white border-gray-200 text-gray-400"
                      )}
                    >
                      {isCompleted ? <Check size={14} className="stroke-[3]" /> : item.step}
                    </div>
                    <span
                      className={cn(
                        "text-[10px] md:text-xs mt-2.5 font-bold transition-colors",
                        isActive ? "text-[#ED0027]" : "text-gray-400"
                      )}
                    >
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* SPLIT WIZARD CONTENT AND PREVIEW */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* Left Column: Form Steps (col-span-7) */}
              <div className="lg:col-span-7 bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm p-6 sm:p-8 min-h-[480px] flex flex-col justify-between">
                <div>
                  
                  {/* STEP 1: Basic Info */}
                  {formStep === 1 && (
                    <div className="space-y-5 text-left">
                      <div>
                        <h3 className="text-xl font-extrabold text-[#141414] dark:text-white font-sans">Basic Information</h3>
                        <p className="text-gray-500 text-xs mt-0.5">Let's start with your pet's basic details.</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Pet Name */}
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-gray-500">Pet Name *</label>
                          <input
                            type="text"
                            name="name"
                            value={form.name}
                            onChange={handleChange}
                            placeholder="Enter pet name"
                            className="w-full h-11 px-3.5 text-sm rounded-xl border border-gray-200 dark:border-gray-800 focus:outline-none focus:border-[#ED0027] focus:ring-1 focus:ring-[#ED0027] bg-transparent"
                            required
                          />
                        </div>

                        {/* Pet Type */}
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-gray-500">Pet Type *</label>
                          <select
                            name="type"
                            value={form.type}
                            onChange={handleChange}
                            className="w-full h-11 px-3 text-sm rounded-xl border border-gray-200 dark:border-gray-800 bg-white text-black focus:outline-none focus:border-[#ED0027]"
                          >
                            <option value="Dog">Dog</option>
                            <option value="Cat">Cat</option>
                            <option value="Bird">Bird</option>
                            <option value="Rabbit">Rabbit</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>

                        {/* Breed */}
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-gray-500">Breed *</label>
                          <input
                            type="text"
                            name="breed"
                            value={form.breed}
                            onChange={handleChange}
                            placeholder="Enter breed"
                            className="w-full h-11 px-3.5 text-sm rounded-xl border border-gray-200 dark:border-gray-800 focus:outline-none focus:border-[#ED0027] focus:ring-1 focus:ring-[#ED0027] bg-transparent"
                            required
                          />
                        </div>

                        {/* Gender selection */}
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-gray-500">Gender *</label>
                          <div className="grid grid-cols-2 gap-2 h-11">
                            <button
                              type="button"
                              onClick={() => setForm({ ...form, gender: "Male" })}
                              className={cn(
                                "flex items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-all",
                                form.gender === "Male"
                                  ? "bg-blue-50 border-blue-300 text-blue-600 shadow-sm"
                                  : "border-gray-200 text-gray-500 bg-transparent hover:bg-gray-50"
                              )}
                            >
                              ♂ Male
                            </button>
                            <button
                              type="button"
                              onClick={() => setForm({ ...form, gender: "Female" })}
                              className={cn(
                                "flex items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-all",
                                form.gender === "Female"
                                  ? "bg-rose-50 border-rose-300 text-rose-600 shadow-sm"
                                  : "border-gray-200 text-gray-500 bg-transparent hover:bg-gray-50"
                              )}
                            >
                              ♀ Female
                            </button>
                          </div>
                        </div>

                        {/* DOB */}
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-gray-500 flex items-center gap-1">
                            <Calendar size={13} className="text-gray-400" /> Date of Birth *
                          </label>
                          <input
                            type="date"
                            name="dob"
                            value={form.dob}
                            onChange={handleChange}
                            max={new Date().toISOString().split("T")[0]}
                            className="w-full h-11 px-3.5 text-sm rounded-xl border border-gray-200 dark:border-gray-800 focus:outline-none focus:border-[#ED0027] focus:ring-1 focus:ring-[#ED0027] bg-transparent"
                            required
                          />
                        </div>

                        {/* Location */}
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-gray-500 flex items-center gap-1">
                            <MapPin size={13} className="text-gray-400" /> Location *
                          </label>
                          <input
                            type="text"
                            name="location"
                            value={form.location}
                            onChange={handleChange}
                            placeholder="Enter your city"
                            className="w-full h-11 px-3.5 text-sm rounded-xl border border-gray-200 dark:border-gray-800 focus:outline-none focus:border-[#ED0027] focus:ring-1 focus:ring-[#ED0027] bg-transparent"
                            required
                          />
                        </div>
                      </div>
                      <p className="text-[11px] text-red-500 font-bold">* Required fields</p>
                    </div>
                  )}

                  {/* STEP 2: About Pet */}
                  {formStep === 2 && (
                    <div className="space-y-5 text-left">
                      <div>
                        <h3 className="text-xl font-extrabold text-[#141414] dark:text-white font-sans">About Your Pet</h3>
                        <p className="text-gray-500 text-xs mt-0.5">Tell us more about your furry friend.</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Breed Select */}
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-gray-500">Breed *</label>
                          <input
                            type="text"
                            name="breed"
                            value={form.breed}
                            onChange={handleChange}
                            placeholder="e.g. Shih Tzu"
                            className="w-full h-11 px-3.5 text-sm rounded-xl border border-gray-200 dark:border-gray-800 focus:outline-none focus:border-[#ED0027] focus:ring-1 focus:ring-[#ED0027] bg-transparent"
                          />
                        </div>

                        {/* Age dropdown range */}
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-gray-500">Age *</label>
                          <select
                            name="ageRange"
                            value={form.ageRange || calculateAge(form.dob)}
                            onChange={handleChange}
                            className="w-full h-11 px-3 text-sm rounded-xl border border-gray-200 dark:border-gray-800 bg-white text-black focus:outline-none focus:border-[#ED0027]"
                          >
                            <option value="6 months">0-6 months</option>
                            <option value="1 year">6-12 months</option>
                            <option value="2 years">1-2 years</option>
                            <option value="3 years">2-5 years</option>
                            <option value="5+ years">5+ years</option>
                          </select>
                        </div>

                        {/* Size Selection Cards */}
                        <div className="sm:col-span-2 space-y-1.5">
                          <label className="text-xs font-semibold text-gray-500">Size *</label>
                          <div className="grid grid-cols-3 gap-3">
                            {[
                              { key: "Small", weight: "8", range: "0-10 kg", desc: "Small" },
                              { key: "Medium", weight: "15", range: "10-25 kg", desc: "Medium" },
                              { key: "Large", weight: "30", range: "25+ kg", desc: "Large" }
                            ].map(item => (
                              <button
                                key={item.key}
                                type="button"
                                onClick={() => selectSize(item.key as any, item.weight)}
                                className={cn(
                                  "p-3 rounded-xl border-2 flex flex-col items-center justify-center transition-all text-center",
                                  form.size === item.key
                                    ? "bg-blue-50/50 border-[#ED0027] text-[#ED0027] font-bold"
                                    : "border-gray-150 hover:border-gray-300 text-gray-500 bg-transparent"
                                )}
                              >
                                <PawPrint size={16} className="mb-1" />
                                <span className="text-xs font-bold block">{item.desc}</span>
                                <span className="text-[10px] text-gray-400 mt-0.5">{item.range}</span>
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Coat Type */}
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-gray-500">Coat Type</label>
                          <select
                            name="coatType"
                            value={form.coatType}
                            onChange={handleChange}
                            className="w-full h-11 px-3 text-sm rounded-xl border border-gray-200 dark:border-gray-800 bg-white text-black focus:outline-none focus:border-[#ED0027]"
                          >
                            <option value="Short">Short</option>
                            <option value="Medium">Medium</option>
                            <option value="Long">Long</option>
                            <option value="Curly">Curly</option>
                            <option value="Wire">Wire</option>
                            <option value="Hairless">Hairless</option>
                          </select>
                        </div>

                        {/* Color */}
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-gray-500">Color</label>
                          <input
                            type="text"
                            name="color"
                            value={form.color}
                            onChange={handleChange}
                            placeholder="Enter primary color"
                            className="w-full h-11 px-3.5 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#ED0027] focus:ring-1 focus:ring-[#ED0027] bg-transparent"
                          />
                        </div>

                        {/* Markings */}
                        <div className="sm:col-span-2 space-y-1">
                          <label className="text-xs font-semibold text-gray-500">Markings (Optional)</label>
                          <input
                            type="text"
                            name="markings"
                            value={form.markings}
                            onChange={handleChange}
                            placeholder="e.g. White chest, brown spots"
                            className="w-full h-11 px-3.5 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#ED0027] focus:ring-1 focus:ring-[#ED0027] bg-transparent"
                          />
                        </div>

                        {/* Pet Bio */}
                        <div className="sm:col-span-2 space-y-1">
                          <label className="text-xs font-semibold text-gray-500">Pet Bio (Optional)</label>
                          <textarea
                            name="description"
                            value={form.description}
                            onChange={handleChange}
                            placeholder="Tell us something cute about your pet..."
                            rows={3}
                            maxLength={200}
                            className="w-full p-3.5 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#ED0027] focus:ring-1 focus:ring-[#ED0027] bg-transparent resize-none"
                          />
                          <div className="text-right text-[10px] text-gray-400">
                            {form.description?.length || 0}/200
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 3: Preferences */}
                  {formStep === 3 && (
                    <div className="space-y-5 text-left">
                      <div>
                        <h3 className="text-xl font-extrabold text-[#141414] dark:text-white font-sans">Review Preferences</h3>
                        <p className="text-gray-500 text-xs mt-0.5">Specify search parameters for the perfect mate.</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Looking for */}
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-gray-500">Looking for</label>
                          <select
                            name="lookingFor"
                            value={form.lookingFor}
                            onChange={handleChange}
                            className="w-full h-11 px-3 text-sm rounded-xl border border-gray-200 bg-white text-black focus:outline-none focus:border-[#ED0027]"
                          >
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Any">Any companion</option>
                          </select>
                        </div>

                        {/* Breed preference */}
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-gray-500">Breed Preference</label>
                          <input
                            type="text"
                            name="breedPreference"
                            value={form.breedPreference}
                            onChange={handleChange}
                            placeholder="e.g. Any breed, Same breed"
                            className="w-full h-11 px-3.5 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#ED0027] focus:ring-1 focus:ring-[#ED0027] bg-transparent"
                          />
                        </div>

                        {/* Age preference */}
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-gray-500">Age Range Preference</label>
                          <select
                            name="ageRangePreference"
                            value={form.ageRangePreference}
                            onChange={handleChange}
                            className="w-full h-11 px-3 text-sm rounded-xl border border-gray-200 bg-white text-black focus:outline-none focus:border-[#ED0027]"
                          >
                            <option value="0-12 months">0 to 12 months</option>
                            <option value="1 year to 5 years">1 year to 5 years</option>
                            <option value="5+ years">5+ years</option>
                            <option value="Any age">Any age range</option>
                          </select>
                        </div>

                        {/* Location radius */}
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-gray-500">Location Radius</label>
                          <select
                            name="radius"
                            value={form.radius}
                            onChange={handleChange}
                            className="w-full h-11 px-3 text-sm rounded-xl border border-gray-200 bg-white text-black focus:outline-none focus:border-[#ED0027]"
                          >
                            <option value="5 km">5 km</option>
                            <option value="10 km">10 km</option>
                            <option value="25 km">25 km</option>
                            <option value="50 km">50 km</option>
                            <option value="Global">No limit</option>
                          </select>
                        </div>

                        {/* Size preference */}
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-gray-500">Size Preference</label>
                          <select
                            name="sizePreference"
                            value={form.sizePreference}
                            onChange={handleChange}
                            className="w-full h-11 px-3 text-sm rounded-xl border border-gray-200 bg-white text-black focus:outline-none focus:border-[#ED0027]"
                          >
                            <option value="Small (0-10 kg)">Small (0-10 kg)</option>
                            <option value="Medium (10-25 kg)">Medium (10-25 kg)</option>
                            <option value="Large (25+ kg)">Large (25+ kg)</option>
                            <option value="Any size">Any size</option>
                          </select>
                        </div>

                        {/* Special preferences */}
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-gray-500">Special Preferences</label>
                          <input
                            type="text"
                            name="specialPreferences"
                            value={form.specialPreferences}
                            onChange={handleChange}
                            placeholder="e.g. Friendly, Active, Good with kids"
                            className="w-full h-11 px-3.5 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#ED0027] focus:ring-1 focus:ring-[#ED0027] bg-transparent"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 4: Review summary */}
                  {formStep === 4 && (
                    <div className="space-y-6 text-left max-h-[500px] overflow-y-auto pr-1">
                      <div>
                        <h3 className="text-xl font-extrabold text-[#141414] dark:text-white font-sans">Review Your Preferences</h3>
                        <p className="text-gray-500 text-xs mt-0.5">Please review your details before submitting.</p>
                      </div>

                      {/* Basic info block */}
                      <div className="border-b pb-4 border-gray-100">
                        <div className="flex justify-between items-center mb-3">
                          <span className="font-bold text-sm text-[#141414] dark:text-white flex items-center gap-1.5">
                            <FileText size={15} className="text-[#ED0027]" /> Basic Information
                          </span>
                          <button
                            type="button"
                            onClick={() => setFormStep(1)}
                            className="text-xs font-bold text-[#ED0027] flex items-center gap-1 hover:underline"
                          >
                            <Edit2 size={11} /> Edit
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-y-2 text-xs">
                          <div className="flex justify-between pr-4"><span className="text-gray-400">Pet Name:</span> <span className="font-bold">{form.name}</span></div>
                          <div className="flex justify-between pr-4"><span className="text-gray-400">Gender:</span> <span className="font-bold">{form.gender}</span></div>
                          <div className="flex justify-between pr-4"><span className="text-gray-400">Pet Type:</span> <span className="font-bold">{form.type}</span></div>
                          <div className="flex justify-between pr-4"><span className="text-gray-400">Date of Birth:</span> <span className="font-bold">{form.dob}</span></div>
                          <div className="flex justify-between pr-4"><span className="text-gray-400">Breed:</span> <span className="font-bold">{form.breed}</span></div>
                          <div className="flex justify-between pr-4"><span className="text-gray-400">Location:</span> <span className="font-bold">{form.location}</span></div>
                        </div>
                      </div>

                      {/* About Pet block */}
                      <div className="border-b pb-4 border-gray-100">
                        <div className="flex justify-between items-center mb-3">
                          <span className="font-bold text-sm text-[#141414] dark:text-white flex items-center gap-1.5">
                            <PawPrint size={15} className="text-[#ED0027]" /> About Your Pet
                          </span>
                          <button
                            type="button"
                            onClick={() => setFormStep(2)}
                            className="text-xs font-bold text-[#ED0027] flex items-center gap-1 hover:underline"
                          >
                            <Edit2 size={11} /> Edit
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-y-2 text-xs">
                          <div className="flex justify-between pr-4"><span className="text-gray-400">Age Range:</span> <span className="font-bold">{form.ageRange || calculateAge(form.dob)}</span></div>
                          <div className="flex justify-between pr-4"><span className="text-gray-400">Color:</span> <span className="font-bold">{form.color || "N/A"}</span></div>
                          <div className="flex justify-between pr-4"><span className="text-gray-400">Size:</span> <span className="font-bold">{form.size}</span></div>
                          <div className="flex justify-between pr-4"><span className="text-gray-400">Markings:</span> <span className="font-bold">{form.markings || "None"}</span></div>
                          <div className="flex justify-between pr-4"><span className="text-gray-400">Coat Type:</span> <span className="font-bold">{form.coatType}</span></div>
                          <div className="flex justify-between pr-4 sm:col-span-2"><span className="text-gray-400">Bio:</span> <span className="font-bold line-clamp-1">{form.description || "None"}</span></div>
                        </div>
                      </div>

                      {/* Preferences block */}
                      <div className="pb-2">
                        <div className="flex justify-between items-center mb-3">
                          <span className="font-bold text-sm text-[#141414] dark:text-white flex items-center gap-1.5">
                            <Heart size={15} className="text-[#ED0027]" /> Preferences
                          </span>
                          <button
                            type="button"
                            onClick={() => setFormStep(3)}
                            className="text-xs font-bold text-[#ED0027] flex items-center gap-1 hover:underline"
                          >
                            <Edit2 size={11} /> Edit
                          </button>
                        </div>
                        <div className="grid grid-cols-2 gap-y-2 text-xs">
                          <div className="flex justify-between pr-4"><span className="text-gray-400">Looking for:</span> <span className="font-bold">{form.lookingFor}</span></div>
                          <div className="flex justify-between pr-4"><span className="text-gray-400">Breed Preference:</span> <span className="font-bold">{form.breedPreference}</span></div>
                          <div className="flex justify-between pr-4"><span className="text-gray-400">Age Range:</span> <span className="font-bold">{form.ageRangePreference}</span></div>
                          <div className="flex justify-between pr-4"><span className="text-gray-400">Radius:</span> <span className="font-bold">{form.radius}</span></div>
                          <div className="flex justify-between pr-4"><span className="text-gray-400">Size Preference:</span> <span className="font-bold">{form.sizePreference}</span></div>
                          <div className="flex justify-between pr-4"><span className="text-gray-400">Special Preferences:</span> <span className="font-bold truncate max-w-[120px]">{form.specialPreferences}</span></div>
                        </div>
                      </div>
                    </div>
                  )}

                </div>

                {/* BOTTOM BACK AND CONTINUE ACTIONS */}
                <div className="flex justify-between items-center pt-6 border-t border-gray-100 mt-6">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={formStep === 1 ? () => setActiveTab("list") : handleBackStep}
                    className="px-5 py-3 rounded-full text-xs font-bold border border-gray-250 text-gray-500 hover:bg-gray-50 flex items-center gap-1"
                  >
                    <ArrowLeft size={14} /> Back
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleNextStep}
                    className="bg-[#ED0027] hover:bg-[#C8001F] text-white font-extrabold text-xs px-8 py-3 rounded-full flex items-center gap-1.5 shadow-sm shadow-blue-500/10"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="animate-spin" size={14} /> Saving...
                      </>
                    ) : formStep === 4 ? (
                      <>
                        Save & Match Profile <PawPrint size={14} />
                      </>
                    ) : (
                      <>
                        Continue <ChevronRight size={14} />
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Right Column: Live Pet Preview Card (col-span-5) */}
              <div className="lg:col-span-5 space-y-6">
                
                {/* Visual Preview Frame */}
                <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl p-6 shadow-sm flex flex-col items-center">
                  <div className="text-center mb-4 border-b border-gray-50 pb-2 w-full">
                    <h4 className="font-extrabold text-sm text-[#141414] dark:text-white">Pet Preview</h4>
                    <p className="text-[10px] text-gray-400">This is how your pet profile will appear.</p>
                  </div>

                  {/* Profile Layout */}
                  <div className="relative w-full max-w-[280px] rounded-xl border border-gray-100 shadow-lg p-5 flex flex-col items-center bg-white text-slate-800 overflow-hidden min-h-[360px] justify-between">
                    
                    {/* Pink Heart Animations on Step 4 Review Page */}
                    {formStep === 4 && (
                      <>
                        <span className="absolute top-10 left-6 text-rose-300 text-lg animate-bounce duration-1000">💖</span>
                        <span className="absolute top-24 right-5 text-rose-300 text-sm animate-bounce duration-700">💕</span>
                        <span className="absolute bottom-28 left-4 text-rose-200 text-base animate-bounce duration-500">💗</span>
                      </>
                    )}

                    {/* Circular photo uploader container */}
                    <div className="relative w-36 h-36 rounded-full border-2 border-dashed border-[#ED0027]/40 flex items-center justify-center bg-gray-50/50 group overflow-hidden">
                      {photoPreview ? (
                        <>
                          <img 
                            src={photoPreview} 
                            alt="Preview" 
                            className="w-full h-full object-cover" 
                          />
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                          >
                            <Camera size={24} className="text-white" />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="flex flex-col items-center text-center p-3 outline-none"
                        >
                          <Camera size={24} className="text-[#ED0027] mb-1.5" />
                          <span className="text-[10px] text-gray-400 font-extrabold">Add Photo</span>
                        </button>
                      )}
                      
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoChange}
                        className="hidden"
                      />
                    </div>

                    {/* Metadata summary */}
                    <div className="text-center space-y-1.5 mt-4 w-full">
                      <h3 className="text-xl font-extrabold text-[#141414] truncate max-w-[200px] mx-auto leading-none">
                        {form.name || "Pet Name"}
                      </h3>
                      
                      <p className="text-[11px] text-gray-500 font-bold truncate px-2">
                        {form.breed || "Breed"} &bull; {form.dob ? calculateAge(form.dob) : "Age"} &bull; {form.gender}
                      </p>

                      {form.location && (
                        <div className="flex items-center justify-center gap-1 text-[10px] text-gray-400 font-semibold">
                          <MapPin size={11} className="text-[#ED0027]" />
                          <span>{form.location}</span>
                        </div>
                      )}
                    </div>

                    {/* Custom Tip / Match Container */}
                    <div className="w-full mt-5 bg-[#FFF5F5] dark:bg-blue-950/20 text-[#ED0027] p-3.5 rounded-xl text-center flex items-center justify-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0 shadow-sm">
                        <PawPrint size={12} />
                      </div>
                      <p className="text-[10px] font-extrabold leading-tight text-left">
                        {photoPreview 
                          ? `Excited to find new friends! We can't wait to show ${form.name || "your pet"} some matches! 💕`
                          : "Add a photo to make your profile shine!"
                        }
                      </p>
                    </div>

                  </div>
                </div>

                {/* Bottom Information Tip Banner */}
                {formStep === 1 && (
                  <div className="bg-[#EBFDF5] border border-emerald-100 rounded-2xl p-4 flex items-center justify-between gap-3 text-left">
                    <div className="flex items-start gap-2.5">
                      <div className="p-1.5 bg-white rounded-full text-emerald-500 shrink-0">
                        <CheckCircle size={15} />
                      </div>
                      <div>
                        <h5 className="font-bold text-xs text-[#065F46] leading-none mb-1">Your pet's safety is our priority</h5>
                        <p className="text-[10px] text-emerald-700/80 leading-normal">
                          We never share your contact details publicly. You're in control!
                        </p>
                      </div>
                    </div>
                    <span className="text-[9px] font-extrabold text-emerald-700 shrink-0 flex items-center gap-0.5 bg-white px-2 py-1 rounded-full border border-emerald-100 shadow-sm">
                      <Lock size={10} /> 100% Secure
                    </span>
                  </div>
                )}

                {formStep === 2 && (
                  <div className="bg-[#FFF1F2] border border-blue-100 rounded-2xl p-4 flex items-start gap-2.5 text-left">
                    <div className="p-1.5 bg-white rounded-full text-[#ED0027] shrink-0">
                      <Sparkles size={15} className="fill-[#ED0027]/20" />
                    </div>
                    <div>
                      <h5 className="font-bold text-xs text-[#A5031E] leading-none mb-1">Quick Tip</h5>
                      <p className="text-[10px] text-blue-700/80 leading-normal">
                        A complete profile helps find better matches! Add personality traits to stand out. 💙
                      </p>
                    </div>
                  </div>
                )}

                {formStep === 4 && (
                  <div className="bg-[#FFF1F2] border border-blue-100 rounded-2xl p-4 flex items-start gap-2.5 text-left">
                    <div className="p-1.5 bg-white rounded-full text-[#ED0027] shrink-0">
                      <Heart size={15} className="fill-[#ED0027]/20" />
                    </div>
                    <div>
                      <h5 className="font-bold text-xs text-[#A5031E] leading-none mb-1">Looks good?</h5>
                      <p className="text-[10px] text-blue-700/80 leading-normal">
                        We'll use these preferences to find adorable companion matches for {form.name || "your pet"}!
                      </p>
                    </div>
                  </div>
                )}

              </div>

            </div>

          </div>
        )}

      </main>

      <Footer />
    </div>
  );
}
