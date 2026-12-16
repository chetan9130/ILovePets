import { useState, useEffect, useRef, forwardRef, useImperativeHandle } from "react";
import { Helmet } from "react-helmet-async";
import { motion, AnimatePresence, useMotionValue, useTransform, animate } from "framer-motion";
import { Link } from "react-router-dom";
import axios from "../lib/axios";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AddPetForMating from "@/components/pets/AddPetForMating";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { API_URL as API, cn } from "@/lib/utils";
import {
  Heart,
  X,
  Star,
  MessageCircle,
  Sparkles,
  User,
  Plus,
  MapPin,
  RotateCcw,
  Zap,
  Check,
  Send,
  Calendar,
  Activity,
  Info,
  ChevronRight,
  ShieldCheck,
  HeartHandshake,
  SlidersHorizontal,
  Flame,
  CalendarDays,
  Sparkle,
  Search,
  CheckCircle2,
  Stethoscope
} from "lucide-react";

// Fallback high-quality mock pets when no other profiles are available
const MOCK_PETS_POOL = [
  {
    _id: "mock-1",
    name: "Bella",
    type: "Dog",
    breed: "Siberian Husky",
    age: "2 years",
    gender: "Female",
    location: "Seattle, WA",
    description: "Super active, friendly, and loves running in the snow! Fully vaccinated, dewormed, and has an excellent pedigree. Looking for a healthy male companion.",
    photo: "https://images.unsplash.com/photo-1531804055935-76f44d7c3621?w=600&auto=format&fit=crop&q=80",
    vaccinated: true,
    dewormed: true,
    ownerName: "Sarah Miller"
  },
  {
    _id: "mock-2",
    name: "Milo",
    type: "Dog",
    breed: "French Bulldog",
    age: "1.5 years",
    gender: "Male",
    location: "Los Angeles, CA",
    description: "Gentle couch potato who loves belly rubs and squeaky toys. Very friendly and loves socializing. Fully vaccinated. Looking for a female Frenchie.",
    photo: "https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?w=600&auto=format&fit=crop&q=80",
    vaccinated: true,
    dewormed: true,
    ownerName: "Robert Dow"
  },
  {
    _id: "mock-3",
    name: "Luna",
    type: "Cat",
    breed: "Persian Cat",
    age: "2 years",
    gender: "Female",
    location: "New York, NY",
    description: "Fluffy white princess looking for a handsome Persian prince. Calm, clean, and fully vaccinated. Likes window watching and high perches.",
    photo: "https://images.unsplash.com/photo-1618826411640-d6df44dd3f7a?w=600&auto=format&fit=crop&q=80",
    vaccinated: true,
    dewormed: true,
    ownerName: "Emma Watson"
  },
  {
    _id: "mock-4",
    name: "Rocky",
    type: "Dog",
    breed: "German Shepherd",
    age: "3 years",
    gender: "Male",
    location: "Chicago, IL",
    description: "Loyal, protective, and highly trained. Certified pedigree, excellent hip scores, and active in agility training. Looking for a responsible breeding match.",
    photo: "https://images.unsplash.com/photo-1589941013453-ec89f33b5e95?w=600&auto=format&fit=crop&q=80",
    vaccinated: true,
    dewormed: true,
    ownerName: "James Carter"
  },
  {
    _id: "mock-5",
    name: "Coco",
    type: "Dog",
    breed: "Golden Retriever",
    age: "3 years",
    gender: "Female",
    location: "Seattle, WA",
    description: "Loves swimming, retrieving tennis balls, and long beach walks! Extremely gentle temperament, loves kids, and has a rich golden coat. Fully up to date on shots.",
    photo: "https://images.unsplash.com/photo-1552053831-71594a27632d?w=600&auto=format&fit=crop&q=80",
    vaccinated: true,
    dewormed: true,
    ownerName: "Michael Chang"
  },
  {
    _id: "mock-6",
    name: "Daisy",
    type: "Dog",
    breed: "Pembroke Welsh Corgi",
    age: "2 years",
    gender: "Female",
    location: "Seattle, WA",
    description: "Stubby legs but infinite energy! Smart, playful, and very affectionate. Excellent structure. Looking for a male Corgi for mating.",
    photo: "https://images.unsplash.com/photo-1583511655826-05700d52f4d9?w=600&auto=format&fit=crop&q=80",
    vaccinated: true,
    dewormed: true,
    ownerName: "Olivia Rose"
  },
  {
    _id: "mock-7",
    name: "Oliver",
    type: "Cat",
    breed: "Persian Cat",
    age: "3 years",
    gender: "Male",
    location: "Seattle, WA",
    description: "Charming Persian male with rich copper eyes. Calm demeanor, friendly with dogs, and fully vaccinated. Ready for a matching Persian queen.",
    photo: "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=600&auto=format&fit=crop&q=80",
    vaccinated: true,
    dewormed: true,
    ownerName: "Leo Bennett"
  }
];

const MOCK_LIKES_RECEIVED = [
  {
    _id: "like-1",
    name: "Teddy",
    breed: "Toy Poodle",
    type: "Dog",
    age: "2 years",
    gender: "Male",
    location: "Denver, CO",
    photo: "https://images.unsplash.com/photo-1596492784531-6e6eb5ea9993?w=300&auto=format&fit=crop&q=80",
    description: "Tiny curly fluffball! Extremely smart and energetic.",
    vaccinated: true,
    dewormed: true,
    ownerName: "Lily Evans"
  },
  {
    _id: "like-2",
    name: "Max",
    breed: "Rottweiler",
    type: "Dog",
    age: "4 years",
    gender: "Male",
    location: "Houston, TX",
    photo: "https://images.unsplash.com/photo-1567752881298-894bb81f9379?w=300&auto=format&fit=crop&q=80",
    description: "Big protective teddy bear. AKC registered pedigree.",
    vaccinated: true,
    dewormed: false,
    ownerName: "David Cole"
  }
];

// Helper to calculate pet compatibility score
const calculateCompatibility = (userPet: any, candidatePet: any) => {
  if (!userPet || !candidatePet) return 0;
  
  // Base check: Different species should have very low match
  const userType = String(userPet.type || "Dog").toLowerCase();
  const candidateType = String(candidatePet.type || "Dog").toLowerCase();
  if (userType !== candidateType) {
    return 15; // mismatched species
  }

  let score = 30; // base score for same species

  // Opposite Gender: +30%
  const userGender = String(userPet.gender || "").toLowerCase();
  const candidateGender = String(candidatePet.gender || "").toLowerCase();
  if (userGender !== candidateGender && userGender && candidateGender) {
    score += 30;
  }

  // Same Breed Match: +25%
  const userBreed = String(userPet.breed || "").toLowerCase().trim();
  const candidateBreed = String(candidatePet.breed || "").toLowerCase().trim();
  if (userBreed === candidateBreed && userBreed) {
    score += 25;
  }

  // Health Status (Vaccinated & Dewormed): +10%
  if (candidatePet.vaccinated) score += 5;
  if (candidatePet.dewormed) score += 5;

  // Location Match: +5%
  const userLoc = String(userPet.location || "").toLowerCase();
  const candidateLoc = String(candidatePet.location || "").toLowerCase();
  if (userLoc && candidateLoc) {
    const city1 = userLoc.split(",")[0].trim();
    const city2 = candidateLoc.split(",")[0].trim();
    if (city1 === city2 || userLoc.includes(city2) || candidateLoc.includes(city1)) {
      score += 5;
    }
  }

  return Math.min(score, 100);
};

// UI sound effects synthesised dynamically using browser Web Audio API
const playSwipeSound = (type: "like" | "nope" | "super" | "match") => {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    if (type === "like") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "sine";
      osc.frequency.setValueAtTime(350, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(750, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } else if (type === "nope") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "triangle";
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(80, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
      osc.start();
      osc.stop(ctx.currentTime + 0.12);
    } else if (type === "super") {
      const playTone = (freq: number, start: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
        gain.gain.setValueAtTime(0.06, ctx.currentTime + start);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);
        osc.start(ctx.currentTime + start);
        osc.stop(ctx.currentTime + start + duration);
      };
      playTone(523.25, 0, 0.12); // C5
      playTone(659.25, 0.04, 0.12); // E5
      playTone(783.99, 0.08, 0.12); // G5
      playTone(1046.50, 0.12, 0.2); // C6
    } else if (type === "match") {
      const playChordTone = (freq: number, delay: number, dur: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
        gain.gain.setValueAtTime(0.1, ctx.currentTime + delay);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + dur);
        osc.start(ctx.currentTime + delay);
        osc.stop(ctx.currentTime + delay + dur);
      };
      playChordTone(261.63, 0, 0.6); // C4
      playChordTone(329.63, 0.04, 0.6); // E4
      playChordTone(392.00, 0.08, 0.6); // G4
      playChordTone(523.25, 0.12, 1.0); // C5
      playChordTone(659.25, 0.16, 1.0); // E5
    }
  } catch (e) {
    console.warn("AudioContext block by browser or not supported.", e);
  }
};

// Tinder Swiper Card Component
interface TinderCardProps {
  pet: any;
  onSwipe: (direction: "left" | "right" | "up") => void;
  active: boolean;
  compScore: number;
}

const TinderCard = forwardRef<any, TinderCardProps>(({ pet, onSwipe, active, compScore }, ref) => {
  const [showInfo, setShowInfo] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const rotate = useTransform(x, [-200, 200], [-25, 25]);
  const opacity = useTransform(x, [-200, -150, 0, 150, 200], [0.6, 1, 1, 1, 0.6]);
  
  const nopeOpacity = useTransform(x, [-100, 0], [1, 0]);
  const likeOpacity = useTransform(x, [0, 100], [0, 1]);
  const superLikeOpacity = useTransform(y, [-80, 0], [1, 0]);

  useImperativeHandle(ref, () => ({
    swipe: async (dir: "left" | "right" | "up") => {
      if (dir === "left") {
        await animate(x, -500, { duration: 0.35 });
        onSwipe("left");
      } else if (dir === "right") {
        await animate(x, 500, { duration: 0.35 });
        onSwipe("right");
      } else if (dir === "up") {
        await animate(y, -500, { duration: 0.35 });
        onSwipe("up");
      }
    }
  }));

  const handleDragEnd = (event: any, info: any) => {
    if (!active) return;
    const threshold = 140;
    const yThreshold = -100;

    if (info.offset.x > threshold) {
      onSwipe("right");
    } else if (info.offset.x < -threshold) {
      onSwipe("left");
    } else if (info.offset.y < yThreshold) {
      onSwipe("up");
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return "from-rose-500 to-pink-500 text-white";
    if (score >= 60) return "from-amber-500 to-orange-500 text-white";
    return "from-slate-500 to-slate-700 text-white";
  };

  return (
    <motion.div
      style={active ? { x, y, rotate, opacity, zIndex: 10 } : { zIndex: 1 }}
      drag={active}
      dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
      onDragEnd={handleDragEnd}
      className={`absolute w-full h-[520px] max-w-[380px] rounded-xl overflow-hidden shadow-2xl bg-white border border-gray-150 cursor-grab active:cursor-grabbing select-none transition-shadow duration-300 ${
        active ? "shadow-sky-100/50 hover:shadow-sky-200/50" : "scale-[0.96] translate-y-3 opacity-60 pointer-events-none"
      }`}
    >
      {/* Visual Swipe Stamps */}
      {active && (
        <>
          <motion.div
            style={{ opacity: likeOpacity }}
            className="absolute top-8 left-8 border-4 border-emerald-500 text-emerald-500 font-extrabold text-3xl px-4 py-1.5 rounded-lg rotate-[-12deg] z-25 pointer-events-none tracking-widest font-mono uppercase"
          >
            LIKE
          </motion.div>
          <motion.div
            style={{ opacity: nopeOpacity }}
            className="absolute top-8 right-8 border-4 border-rose-500 text-rose-500 font-extrabold text-3xl px-4 py-1.5 rounded-lg rotate-[12deg] z-25 pointer-events-none tracking-widest font-mono uppercase"
          >
            NOPE
          </motion.div>
          <motion.div
            style={{ opacity: superLikeOpacity }}
            className="absolute bottom-36 left-1/2 transform -translate-x-1/2 border-4 border-sky-500 text-sky-500 font-extrabold text-3xl px-4 py-1.5 rounded-lg z-25 pointer-events-none tracking-widest font-mono uppercase"
          >
            SUPER
          </motion.div>
        </>
      )}

      {/* Pet Image */}
      <div className="relative w-full h-full">
        <img
          src={pet.photo || "https://placehold.co/400x500?text=Pet+Profile"}
          alt={pet.name}
          className="w-full h-full object-cover pointer-events-none"
        />

        {/* Compatibility badge */}
        <div className={`absolute top-4 right-4 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black shadow-lg bg-gradient-to-r ${getScoreColor(compScore)} animate-pulse`}>
          <Flame size={12} className="fill-white" />
          <span>{compScore}% Match</span>
        </div>

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent pointer-events-none" />

        {/* Profile Card Header Info */}
        <div className="absolute bottom-0 inset-x-0 p-6 text-white space-y-2 flex flex-col justify-end">
          <div className="flex items-center justify-between">
            <div className="flex items-baseline gap-2">
              <h2 className="text-2xl font-extrabold font-sora">{pet.name}</h2>
              <span className="text-lg font-semibold opacity-90">{pet.age}</span>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowInfo(!showInfo);
              }}
              className="p-2 bg-white/10 hover:bg-white/20 rounded-full backdrop-blur-md transition-colors"
            >
              <Info size={18} />
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-sm opacity-90">
            <Badge className="bg-sky-500/20 text-sky-200 border-sky-400/30 font-bold hover:bg-sky-500/20">{pet.breed}</Badge>
            <Badge className={`border-none font-bold text-white ${pet.gender === "Male" ? "bg-blue-500/50" : "bg-rose-500/50"}`}>{pet.gender}</Badge>
            <Badge className="bg-slate-500/30 border-none font-bold text-slate-200">{pet.type || "Dog"}</Badge>
          </div>

          <div className="flex items-center gap-1 text-xs opacity-80 pt-0.5">
            <MapPin size={12} className="text-sky-400" />
            <span>{pet.location}</span>
          </div>

          {/* Collapsible Info Drawer */}
          <AnimatePresence>
            {showInfo && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden text-xs text-gray-200 pt-2.5 border-t border-white/15 space-y-2"
              >
                <p className="leading-relaxed whitespace-pre-wrap">{pet.description}</p>
                <div className="flex gap-4 pt-1.5 font-semibold text-sky-200">
                  {pet.vaccinated && (
                    <span className="flex items-center gap-1">
                      <ShieldCheck size={13} className="text-emerald-400" /> Vaccinated
                    </span>
                  )}
                  {pet.dewormed && (
                    <span className="flex items-center gap-1">
                      <ShieldCheck size={13} className="text-emerald-400" /> Dewormed
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-gray-400 pt-1">Owned by {pet.ownerName || "Pet Parent"}</div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
});

// Main Matchmaking Component
const PetMatchmaking = () => {
  const { toast } = useToast();
  const activeCardRef = useRef<any>(null);
  const userObj = (() => {
    try {
      const stored = localStorage.getItem("osc_user") || localStorage.getItem("user");
      if (stored && stored !== "undefined") {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.error("Failed to parse user data:", e);
    }
    return {};
  })();

  const [showForm, setShowForm] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [activeTab, setActiveTab] = useState<"swipe" | "fast">("swipe");
  
  // Data States
  const [allPets, setAllPets] = useState<any[]>([]);
  const [userPets, setUserPets] = useState<any[]>([]);
  const [selectedUserPet, setSelectedUserPet] = useState<any | null>(null);
  
  // Deck & Swiper States
  const [petsPool, setPetsPool] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [swipedCards, setSwipedCards] = useState<any[]>([]);

  // Persistent States per Profile ID
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [dislikedIds, setDislikedIds] = useState<string[]>([]);
  const [matches, setMatches] = useState<any[]>([]);
  const [likesReceived, setLikesReceived] = useState<any[]>(MOCK_LIKES_RECEIVED);
  const [chatMessages, setChatMessages] = useState<Record<string, any[]>>({});

  // Overlay states
  const [showMatchOverlay, setShowMatchOverlay] = useState(false);
  const [matchedPet, setMatchedPet] = useState<any | null>(null);

  // Chat Panel states
  const [activeChatPet, setActiveChatPet] = useState<any | null>(null);
  const [chatInput, setChatInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Propose Playdate Modal State
  const [showPlaydateModal, setShowPlaydateModal] = useState(false);
  const [playdateDate, setPlaydateDate] = useState("");
  const [playdateLocation, setPlaydateLocation] = useState("");

  // Filters State
  const [filters, setFilters] = useState({
    species: "All",
    breed: "All",
    gender: "All",
    location: "",
    minComp: 50,
    onlyVaccinated: false
  });

  // Fetch pet profiles from database
  const loadDatabasePets = () => {
    axios
      .get("/pets")
      .then((res) => {
        const petsData = res.data || [];
        setAllPets(petsData);

        // Find current user's registered pets
        const userRegistered = petsData
          .filter((p: any) => p.ownerId === userObj._id)
          .map((p: any) => ({
            ...p,
            photo: p.photo
              ? (p.photo.startsWith("http") || p.photo.startsWith("data:")
                  ? p.photo
                  : `${API}/${p.photo}`)
              : "https://placehold.co/400x500?text=Pet"
          }));
        setUserPets(userRegistered);

        if (userRegistered.length > 0) {
          setSelectedUserPet(userRegistered[0]);
        } else {
          setSelectedUserPet(null);
        }
      })
      .catch((err) => {
        console.error("Fetch pets error:", err);
        setAllPets(MOCK_PETS_POOL);
        setUserPets([]);
        setSelectedUserPet(null);
      });
  };

  const handleToggleBreedingStatus = async () => {
    if (!selectedUserPet) return;
    const currentStatus = !!selectedUserPet.postedForBreeding;
    const newStatus = !currentStatus;
    
    try {
      await axios.put(`/pets/${selectedUserPet._id}`, {
        postedForBreeding: newStatus
      });
      
      const updatedPet = {
        ...selectedUserPet,
        postedForBreeding: newStatus
      };
      
      setSelectedUserPet(updatedPet);
      setUserPets(prev => prev.map(p => p._id === selectedUserPet._id ? updatedPet : p));
      
      toast({
        title: newStatus ? "Listed for Breeding!" : "Unlisted from Breeding",
        description: newStatus 
          ? `${selectedUserPet.name} is now listed for breeding and visible to other pet parents.`
          : `${selectedUserPet.name} is no longer listed for breeding.`,
      });
    } catch (err) {
      console.error(err);
      toast({
        title: "Error",
        description: "Failed to update breeding listing status.",
        variant: "destructive"
      });
    }
  };

  useEffect(() => {
    loadDatabasePets();
  }, []);

  // Sync state from localStorage when active user profile changes
  useEffect(() => {
    if (!selectedUserPet) return;

    const petId = selectedUserPet._id;
    
    // Load local history
    const storedLikes = JSON.parse(localStorage.getItem(`oscpets_likes_${petId}`) || "[]");
    const storedDislikes = JSON.parse(localStorage.getItem(`oscpets_dislikes_${petId}`) || "[]");
    const storedMatches = JSON.parse(localStorage.getItem(`oscpets_matches_${petId}`) || "[]");
    const storedChats = JSON.parse(localStorage.getItem(`oscpets_chats_${petId}`) || "{}");

    setLikedIds(storedLikes);
    setDislikedIds(storedDislikes);
    setMatches(storedMatches);
    setChatMessages(storedChats);
    setActiveChatPet(null); // Reset chat

    // Pre-populate filters based on selected pet's attributes
    setFilters({
      species: selectedUserPet.type || "Dog",
      breed: "All",
      gender: selectedUserPet.gender === "Male" ? "Female" : "Male", // search opposite gender
      location: "",
      minComp: 45,
      onlyVaccinated: false
    });
  }, [selectedUserPet]);

  // Re-calculate deck stack when allPets, selectedUserPet, history, or filters change
  useEffect(() => {
    if (!selectedUserPet) return;

    // Filter and compute candidate pool
    const otherPets = allPets
      .filter((p: any) => p.ownerId !== userObj._id && p.postedForBreeding === true)
      .map((p: any) => ({
        ...p,
        photo: p.photo
          ? (p.photo.startsWith("http") || p.photo.startsWith("data:")
              ? p.photo
              : `${API}/${p.photo}`)
          : "https://placehold.co/400x500?text=Pet",
        ownerName: p.ownerName || "Pet Parent"
      }));

    // Combine with high quality mock profiles (mock pets are posted for breeding by default)
    const mockPets = MOCK_PETS_POOL.map(p => ({ ...p, postedForBreeding: true }));
    const combinedPool = [...otherPets, ...mockPets];
    
    // Remove duplicates
    const uniquePool = combinedPool.filter(
      (pet, index, self) => self.findIndex((p) => p._id === pet._id) === index
    );

    // Apply swipe exclusions & filters
    const finalFiltered = uniquePool
      .filter((pet) => {
        // Exclude already swiped cards
        if (likedIds.includes(pet._id) || dislikedIds.includes(pet._id)) return false;

        // Apply species filter
        if (filters.species !== "All" && pet.type !== filters.species) return false;

        // Apply gender filter
        if (filters.gender !== "All" && pet.gender !== filters.gender) return false;

        // Apply breed filter
        if (filters.breed !== "All" && (!pet.breed || !pet.breed.toLowerCase().includes(filters.breed.toLowerCase()))) return false;

        // Apply location search
        if (filters.location && (!pet.location || !pet.location.toLowerCase().includes(filters.location.toLowerCase()))) return false;

        // Apply health filters
        if (filters.onlyVaccinated && !pet.vaccinated) return false;

        // Check compatibility score threshold
        const comp = calculateCompatibility(selectedUserPet, pet);
        if (comp < filters.minComp) return false;

        return true;
      })
      .map((pet) => ({
        ...pet,
        compScore: calculateCompatibility(selectedUserPet, pet)
      }))
      // Sort by compatibility score ascending so that highest matches are at the END (rendered on top of card stack)
      .sort((a, b) => a.compScore - b.compScore);

    setPetsPool(finalFiltered);
    setCurrentIndex(finalFiltered.length - 1);
  }, [allPets, selectedUserPet, likedIds, dislikedIds, filters]);

  // Scroll chat to bottom
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages, activeChatPet, isTyping]);

  // Persistent swipe helper
  const persistSwipe = (petId: string, direction: "left" | "right" | "up") => {
    if (!selectedUserPet) return;
    const profileId = selectedUserPet._id;

    if (direction === "right" || direction === "up") {
      const updatedLikes = [...likedIds, petId];
      setLikedIds(updatedLikes);
      localStorage.setItem(`oscpets_likes_${profileId}`, JSON.stringify(updatedLikes));
    } else {
      const updatedDislikes = [...dislikedIds, petId];
      setDislikedIds(updatedDislikes);
      localStorage.setItem(`oscpets_dislikes_${profileId}`, JSON.stringify(updatedDislikes));
    }
  };

  // Swipe Action Handler
  const handleSwipe = (direction: "left" | "right" | "up", cardIndex?: number) => {
    const targetIndex = cardIndex !== undefined ? cardIndex : currentIndex;
    if (targetIndex < 0 || targetIndex >= petsPool.length) return;

    const swipedPet = petsPool[targetIndex];
    
    // Save to swipe history in state & localStorage
    persistSwipe(swipedPet._id, direction);
    setSwipedCards((prev) => [...prev, { pet: swipedPet, direction }]);

    // Move to next card
    setCurrentIndex((prev) => prev - 1);

    if (direction === "right" || direction === "up") {
      // Dynamic match chance based on compatibility score
      const comp = swipedPet.compScore || calculateCompatibility(selectedUserPet, swipedPet);
      const isMatch = Math.random() < (comp >= 80 ? 0.70 : comp >= 60 ? 0.45 : 0.25);

      if (isMatch) {
        triggerMatch(swipedPet);
      } else {
        playSwipeSound(direction === "right" ? "like" : "super");
        toast({
          title: direction === "right" ? "Liked!" : "Super Liked! ⭐️",
          description: `Interested in breeding with ${swipedPet.name}`,
        });
      }
    } else {
      playSwipeSound("nope");
      toast({
        title: "Passed",
        description: `Skipped ${swipedPet.name}`,
      });
    }
  };

  const triggerMatch = (pet: any) => {
    if (!selectedUserPet) return;
    const profileId = selectedUserPet._id;

    const updatedMatches = [...matches, pet];
    setMatches(updatedMatches);
    localStorage.setItem(`oscpets_matches_${profileId}`, JSON.stringify(updatedMatches));

    setMatchedPet(pet);
    setShowMatchOverlay(true);
    playSwipeSound("match");

    toast({
      title: "💖 It's a Match!",
      description: `You and ${pet.name} matched for breeding!`,
    });
  };

  // Tinder Control Buttons
  const handleLikeClick = async () => {
    if (activeCardRef.current && currentIndex >= 0) {
      await activeCardRef.current.swipe("right");
    } else if (currentIndex >= 0) {
      handleSwipe("right");
    }
  };

  const handleNopeClick = async () => {
    if (activeCardRef.current && currentIndex >= 0) {
      await activeCardRef.current.swipe("left");
    } else if (currentIndex >= 0) {
      handleSwipe("left");
    }
  };

  const handleSuperLikeClick = async () => {
    if (activeCardRef.current && currentIndex >= 0) {
      await activeCardRef.current.swipe("up");
    } else if (currentIndex >= 0) {
      handleSwipe("up");
    }
  };

  const handleRewindClick = () => {
    if (swipedCards.length === 0) {
      toast({ title: "Nothing to rewind!" });
      return;
    }
    if (!selectedUserPet) return;
    const profileId = selectedUserPet._id;

    const lastSwiped = swipedCards[swipedCards.length - 1];
    setSwipedCards((prev) => prev.slice(0, -1));

    // Remove from localStorage
    if (lastSwiped.direction === "right" || lastSwiped.direction === "up") {
      const filtered = likedIds.filter((id) => id !== lastSwiped.pet._id);
      setLikedIds(filtered);
      localStorage.setItem(`oscpets_likes_${profileId}`, JSON.stringify(filtered));
    } else {
      const filtered = dislikedIds.filter((id) => id !== lastSwiped.pet._id);
      setDislikedIds(filtered);
      localStorage.setItem(`oscpets_dislikes_${profileId}`, JSON.stringify(filtered));
    }

    setCurrentIndex((prev) => prev + 1);
    toast({ title: "Rewound last swipe" });
  };

  const handleBoostClick = () => {
    toast({
      title: "⚡ Boost Activated!",
      description: "Your pet profile is boosted for 30 minutes! Matching rates increased.",
    });
  };

  // Like back from Likes Received list
  const handleLikeBack = (pet: any) => {
    // Remove from likesReceived list
    setLikesReceived((prev) => prev.filter((p) => p._id !== pet._id));
    triggerMatch(pet);
  };

  // Fast Match Auto-Matcher
  const handleFastMatch = (pet: any) => {
    // Instantly simulate match and open chat
    persistSwipe(pet._id, "right");
    triggerMatch(pet);
    setActiveChatPet(pet);
  };

  // Live Chat Simulator with localStorage persistence
  const saveChatMessage = (petId: string, msg: any) => {
    if (!selectedUserPet) return;
    const profileId = selectedUserPet._id;

    const currentPetChats = chatMessages[petId] || [];
    const updatedChats = {
      ...chatMessages,
      [petId]: [...currentPetChats, msg]
    };

    setChatMessages(updatedChats);
    localStorage.setItem(`oscpets_chats_${profileId}`, JSON.stringify(updatedChats));
  };

  const handleSendMessage = () => {
    if (!chatInput.trim() || !activeChatPet) return;

    const userMsg = {
      _id: `msg-${Date.now()}`,
      text: chatInput,
      sender: "user",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };

    saveChatMessage(activeChatPet._id, userMsg);
    setChatInput("");

    // Simulate Reply
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      
      const responsePool = [
        `Hi! Thanks for matching! ${activeChatPet.name} is a healthy ${activeChatPet.breed}. Where are you guys located?`,
        `Aww, ${selectedUserPet?.name || "your pet"} looks so cute! Mating date sounds like a plan. When are you free for a meet?`,
        `${activeChatPet.name} is fully vaccinated and dewormed. Let's arrange a friendly playdate first to see if they get along!`,
        `Hello! Yes, we're definitely interested. Is your pet pedigree certified?`,
      ];
      
      const prevMsgsCount = (chatMessages[activeChatPet._id] || []).filter(m => m.sender === "other").length;
      const botResponseText = responsePool[Math.min(prevMsgsCount, responsePool.length - 1)];

      const botMsg = {
        _id: `msg-bot-${Date.now()}`,
        text: botResponseText,
        sender: "other",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      };

      saveChatMessage(activeChatPet._id, botMsg);
    }, 1800);
  };

  // Schedule Playdate Handler
  const handleProposePlaydate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!playdateDate || !playdateLocation || !activeChatPet) return;

    const dateFormatted = new Date(playdateDate).toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });

    const proposalMsg = {
      _id: `msg-prop-${Date.now()}`,
      text: `📅 Proposed Breeding Playdate:\n📍 Location: ${playdateLocation}\n⏰ Date: ${dateFormatted}`,
      sender: "user",
      isProposal: true,
      proposalStatus: "pending",
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };

    saveChatMessage(activeChatPet._id, proposalMsg);
    setShowPlaydateModal(false);
    setPlaydateDate("");
    setPlaydateLocation("");

    // Simulate approval reply
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      
      const botMsg = {
        _id: `msg-bot-${Date.now()}`,
        text: `That works perfectly for us! Looking forward to meeting you and ${selectedUserPet?.name}! We should check in at a clinic first. 🐾`,
        sender: "other",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      };

      saveChatMessage(activeChatPet._id, botMsg);
      
      // Update proposal status to accepted in localStorage
      const profileId = selectedUserPet._id;
      const currentChats = JSON.parse(localStorage.getItem(`oscpets_chats_${profileId}`) || "{}");
      const petChats = currentChats[activeChatPet._id] || [];
      const updatedChatsList = petChats.map((m: any) => {
        if (m.isProposal) {
          return { ...m, proposalStatus: "accepted" };
        }
        return m;
      });

      const updatedAllChats = {
        ...chatMessages,
        [activeChatPet._id]: updatedChatsList
      };
      setChatMessages(updatedAllChats);
      localStorage.setItem(`oscpets_chats_${profileId}`, JSON.stringify(updatedAllChats));

    }, 2000);
  };

  // Get top 3 compatible pets for the Fast Match view
  const getTopPicks = () => {
    if (!selectedUserPet) return [];

    const otherPets = allPets
      .filter((p: any) => p.ownerId !== userObj._id && p.postedForBreeding === true)
      .map((p: any) => ({
        ...p,
        photo: p.photo
          ? (p.photo.startsWith("http") || p.photo.startsWith("data:")
              ? p.photo
              : `${API}/${p.photo}`)
          : "https://placehold.co/400x500?text=Pet",
        ownerName: p.ownerName || "Pet Parent"
      }));

    const mockPets = MOCK_PETS_POOL.map(p => ({ ...p, postedForBreeding: true }));
    const combinedPool = [...otherPets, ...mockPets];
    const uniquePool = combinedPool.filter(
      (pet, index, self) => self.findIndex((p) => p._id === pet._id) === index
    );

    return uniquePool
      .filter((p) => p._id !== selectedUserPet._id && !likedIds.includes(p._id) && !dislikedIds.includes(p._id))
      .map((p) => ({
        ...p,
        compScore: calculateCompatibility(selectedUserPet, p)
      }))
      .filter((p) => p.compScore >= 45) // only reasonable matches
      .sort((a, b) => b.compScore - a.compScore) // highest score first
      .slice(0, 3);
  };

  const topPicksList = getTopPicks();

  return (
    <div className="min-h-screen bg-gradient-to-tr from-sky-50 via-white to-blue-50/50 text-slate-800 flex flex-col font-sans">
      <Helmet>
        <title>Pet Breeding Matchmaking | Tinder of Pets | ILovePets</title>
      </Helmet>
      <Header />

      <main className="flex-grow pt-28 pb-16 px-4 md:px-8 max-w-7xl mx-auto w-full flex flex-col gap-6">
        
        {/* Top bar header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-sky-100 pb-4">
          <div>
            <h1 className="text-3xl font-extrabold font-sora text-slate-900 flex items-center gap-2">
              🐾 Pet Matchmaking <span className="text-xs bg-rose-100 text-rose-600 font-bold py-1 px-2.5 rounded-full flex items-center gap-1"><Heart className="fill-rose-500 text-rose-500" size={10} /> Pet Tinder</span>
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              Find the perfect breeding and mating matches for your pets with professional swiping & compatibility scores.
            </p>
          </div>

          <div className="flex gap-2">
            <Button
              onClick={() => {
                setShowFilters(!showFilters);
                setShowForm(false);
              }}
              variant="outline"
              className={`border-sky-200 rounded-full font-bold shadow-sm flex items-center gap-2 ${showFilters ? "bg-sky-50 text-sky-600" : "text-slate-600 hover:bg-sky-50"}`}
            >
              <SlidersHorizontal size={16} /> Filters
            </Button>

            <Button
              onClick={() => {
                setShowForm(!showForm);
                setShowFilters(false);
              }}
              className="bg-sky-500 hover:bg-sky-600 text-white font-bold rounded-full shadow-md shadow-sky-500/10 flex items-center gap-2"
            >
              <Plus size={16} /> {showForm ? "Close Form" : "Register a Pet"}
            </Button>
          </div>
        </div>

        {/* Collapsible registration form */}
        {showForm && (
          <div className="w-full max-w-2xl mx-auto animate-fade-in">
            <AddPetForMating />
          </div>
        )}

        {/* Collapsible search filters panel */}
        {showFilters && (
          <Card className="w-full max-w-3xl mx-auto animate-fade-in border border-sky-100 shadow-xl rounded-3xl bg-white/95 backdrop-blur-md p-6">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
              <h3 className="font-extrabold text-slate-800 flex items-center gap-2 text-sm font-sora">
                <SlidersHorizontal size={16} className="text-sky-500" /> Search Matchmaking Filters
              </h3>
              <Button variant="ghost" className="text-xs text-sky-500 font-bold hover:bg-sky-50" onClick={() => {
                setFilters({
                  species: selectedUserPet?.type || "Dog",
                  breed: "All",
                  gender: selectedUserPet?.gender === "Male" ? "Female" : "Male",
                  location: "",
                  minComp: 45,
                  onlyVaccinated: false
                });
              }}>Reset</Button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Species</label>
                <select
                  value={filters.species}
                  onChange={(e) => setFilters({ ...filters, species: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-sky-100 bg-white text-xs text-slate-700 outline-none focus:ring-1 focus:ring-sky-400"
                >
                  <option value="All">All Species</option>
                  <option value="Dog">Dog Only</option>
                  <option value="Cat">Cat Only</option>
                  <option value="Bird">Bird Only</option>
                  <option value="Rabbit">Rabbit Only</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Breed Match</label>
                <select
                  value={filters.breed}
                  onChange={(e) => setFilters({ ...filters, breed: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-sky-100 bg-white text-xs text-slate-700 outline-none focus:ring-1 focus:ring-sky-400"
                >
                  <option value="All">All Breeds</option>
                  {selectedUserPet && <option value={selectedUserPet.breed}>Same Breed ({selectedUserPet.breed})</option>}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Gender Preference</label>
                <select
                  value={filters.gender}
                  onChange={(e) => setFilters({ ...filters, gender: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-sky-100 bg-white text-xs text-slate-700 outline-none focus:ring-1 focus:ring-sky-400"
                >
                  <option value="All">Any Gender</option>
                  <option value="Male">Male Companion</option>
                  <option value="Female">Female Companion</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Location / City Search</label>
                <div className="relative">
                  <Input
                    placeholder="Enter city..."
                    value={filters.location}
                    onChange={(e) => setFilters({ ...filters, location: e.target.value })}
                    className="h-8.5 text-xs pl-8 border-sky-100"
                  />
                  <Search className="absolute left-2.5 top-2.5 text-slate-400" size={13} />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Min Compatibility ({filters.minComp}%)</label>
                <input
                  type="range"
                  min="30"
                  max="90"
                  value={filters.minComp}
                  onChange={(e) => setFilters({ ...filters, minComp: Number(e.target.value) })}
                  className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-sky-500 mt-2.5"
                />
              </div>

              <div className="flex items-center gap-2 mt-4 select-none">
                <input
                  type="checkbox"
                  id="filterVaccinated"
                  checked={filters.onlyVaccinated}
                  onChange={(e) => setFilters({ ...filters, onlyVaccinated: e.target.checked })}
                  className="rounded border-gray-300 text-sky-500 focus:ring-sky-500 h-4 w-4"
                />
                <label htmlFor="filterVaccinated" className="text-xs font-bold text-slate-600 cursor-pointer">
                  Show Vaccinated Only
                </label>
              </div>
            </div>
          </Card>
        )}

        {/* Triple Column Layout */}
        {!selectedUserPet ? (
          <div className="w-full max-w-2xl mx-auto py-8 px-4 text-center space-y-6">
            <Card className="rounded-xl border border-sky-100 shadow-xl bg-white/95 backdrop-blur-md p-8 md:p-12 space-y-5">
              <div className="w-20 h-20 rounded-full bg-rose-50 flex items-center justify-center text-rose-500 mx-auto animate-pulse">
                <Heart size={40} className="fill-rose-100" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-black font-sora text-slate-900">No Pet Profiles Found</h2>
                <p className="text-slate-500 text-sm max-w-md mx-auto leading-relaxed">
                  In order to find breeding partners, you must use a pet profile created by you. Please register your pet first!
                </p>
              </div>
              <div className="pt-4 flex flex-col sm:flex-row gap-3 justify-center">
                <Button
                  onClick={() => {
                    setShowForm(!showForm);
                    setShowFilters(false);
                  }}
                  className="bg-sky-500 hover:bg-sky-600 text-white font-extrabold px-6 py-3 rounded-xl shadow-md transition duration-200"
                >
                  {showForm ? "Hide Register Form" : "Register a Pet Profile"}
                </Button>
                <Link
                  to="/createpetprofile"
                  className="px-6 py-2.5 border border-sky-200 text-sky-600 hover:bg-sky-50 font-bold rounded-xl flex items-center justify-center gap-1.5 transition shadow-sm"
                >
                  Go to Profile Creator
                </Link>
              </div>
            </Card>
            
            {showForm && (
              <div className="w-full max-w-2xl mx-auto animate-fade-in pt-4">
                <AddPetForMating />
              </div>
            )}
          </div>
        ) : (
          <div className="flex-grow grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT COLUMN: Pet selector & Matches List (col-span-3) */}
          <aside className="lg:col-span-3 space-y-6">
            
            {/* Active profile selector */}
            <Card className="rounded-xl border border-sky-100/80 shadow-md bg-white/80 backdrop-blur-md overflow-hidden">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center gap-2 border-b pb-2.5 border-slate-100">
                  <div className="p-1.5 bg-sky-50 rounded-lg text-sky-500">
                    <User size={16} />
                  </div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Swiping As</h4>
                </div>

                <div className="flex items-center gap-3">
                  <img
                    src={selectedUserPet?.photo || "https://placehold.co/100"}
                    alt={selectedUserPet?.name}
                    className="w-12 h-12 rounded-full object-cover border-2 border-sky-200 shadow-sm"
                  />
                  <div className="flex-grow min-w-0">
                    <div className="font-bold text-slate-800 text-sm truncate">{selectedUserPet?.name}</div>
                    <div className="text-xs text-slate-500 truncate">{selectedUserPet?.breed} • {selectedUserPet?.gender}</div>
                  </div>
                </div>

                {/* Breeding Availability Toggle Box */}
                <div className="pt-2.5 border-t border-slate-100 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Mating Listing</span>
                    <Badge className={cn("text-[9px] py-0 px-2 border-none font-bold", 
                      selectedUserPet?.postedForBreeding ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                    )}>
                      {selectedUserPet?.postedForBreeding ? "Listed" : "Paused"}
                    </Badge>
                  </div>
                  <Button
                    onClick={handleToggleBreedingStatus}
                    size="sm"
                    variant="outline"
                    className={cn("w-full h-7 text-[10px] font-extrabold rounded-lg border shadow-sm transition", 
                      selectedUserPet?.postedForBreeding 
                        ? "border-rose-100 text-rose-600 hover:bg-rose-50/50 hover:text-rose-700" 
                        : "border-emerald-100 text-emerald-600 hover:bg-emerald-50/50 hover:text-emerald-700"
                    )}
                  >
                    {selectedUserPet?.postedForBreeding ? "Pause Matchmaking" : "List for Breeding"}
                  </Button>
                </div>

                {userPets.length > 1 && (
                  <div className="pt-2">
                    <label className="block text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-1">Switch Pet Profile</label>
                    <select
                      value={selectedUserPet?._id}
                      onChange={(e) => {
                        const found = userPets.find(p => p._id === e.target.value);
                        if (found) setSelectedUserPet(found);
                      }}
                      className="w-full px-3 py-1.5 rounded-lg border border-sky-100 bg-white text-xs outline-none focus:ring-1 focus:ring-sky-400 text-slate-700 font-semibold"
                    >
                      {userPets.map(p => (
                        <option key={p._id} value={p._id}>{p.name} ({p.breed})</option>
                      ))}
                    </select>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Matches Sidebar */}
            <Card className="rounded-xl border border-sky-100/80 shadow-md bg-white/80 backdrop-blur-md overflow-hidden flex flex-col h-[380px]">
              <CardContent className="p-4 flex flex-col h-full overflow-hidden">
                <div className="flex items-center justify-between border-b pb-2.5 border-slate-100 mb-3 shrink-0">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-rose-50 rounded-lg text-rose-500">
                      <HeartHandshake size={16} />
                    </div>
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Matches ({matches.length})</h4>
                  </div>
                </div>

                {/* Match Lists */}
                <div className="flex-grow overflow-y-auto space-y-3 pr-1 no-scrollbar">
                  {matches.map((pet) => (
                    <div
                      key={pet._id}
                      onClick={() => setActiveChatPet(pet)}
                      className={`flex items-center gap-3 p-2 rounded-xl border transition-all cursor-pointer ${
                        activeChatPet?._id === pet._id
                          ? "bg-sky-50/80 border-sky-200 shadow-sm"
                          : "border-transparent hover:bg-slate-50"
                      }`}
                    >
                      <img
                        src={pet.photo}
                        alt={pet.name}
                        className="w-10 h-10 rounded-full object-cover border border-slate-100 shadow-sm shrink-0"
                      />
                      <div className="flex-grow min-w-0">
                        <div className="flex justify-between items-baseline">
                          <div className="font-bold text-slate-800 text-xs truncate">{pet.name}</div>
                          <span className="text-[8px] text-gray-400 font-bold">Match</span>
                        </div>
                        <div className="text-[10px] text-slate-500 truncate mt-0.5">
                          {chatMessages[pet._id]?.slice(-1)[0]?.text || `Matched with ${pet.name}! Send a message.`}
                        </div>
                      </div>
                      <ChevronRight size={14} className="text-gray-400 shrink-0" />
                    </div>
                  ))}

                  {matches.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center p-4 text-slate-400">
                      <Heart className="w-8 h-8 text-rose-300 animate-pulse mb-2" />
                      <div className="text-xs font-bold">No Matches yet</div>
                      <p className="text-[10px] mt-0.5 text-slate-500 leading-normal">
                        Swipe right or use Fast Match to start breeding connections!
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Likes Received */}
            {likesReceived.length > 0 && (
              <Card className="rounded-xl border border-sky-100/80 shadow-md bg-white/80 backdrop-blur-md overflow-hidden">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center gap-2 border-b pb-2.5 border-slate-100">
                    <Sparkles className="text-amber-500" size={16} />
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Likes Received ({likesReceived.length})</h4>
                  </div>

                  <div className="space-y-2.5">
                    {likesReceived.map((pet) => (
                      <div key={pet._id} className="flex items-center justify-between p-2 bg-slate-50/50 border border-slate-100 rounded-xl">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={pet.photo}
                            alt={pet.name}
                            className="w-8 h-8 rounded-full object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-slate-800 text-xs truncate">{pet.name}</div>
                            <div className="text-[10px] text-slate-500 truncate">{pet.breed}</div>
                          </div>
                        </div>
                        <button
                          onClick={() => handleLikeBack(pet)}
                          className="p-1.5 bg-rose-500 hover:bg-rose-600 text-white rounded-full transition shadow-sm"
                          title="Like Back"
                        >
                          <Check size={11} />
                        </button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </aside>

          {/* MIDDLE COLUMN: View Switcher & Core Swiper / Fast Match Engine (col-span-5) */}
          <section className="lg:col-span-5 flex flex-col items-center gap-5 min-h-[580px]">
            
            {/* View Selection tabs */}
            <div className="w-[300px] border border-sky-100 rounded-full bg-white/90 p-1 flex justify-between shadow-sm">
              <button
                onClick={() => setActiveTab("swipe")}
                className={`flex-grow py-1.5 text-xs font-extrabold rounded-full flex items-center justify-center gap-1.5 transition-all ${
                  activeTab === "swipe" ? "bg-sky-500 text-white shadow-md shadow-sky-500/10" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Flame size={13} /> Swipe Matcher
              </button>
              
              <button
                onClick={() => setActiveTab("fast")}
                className={`flex-grow py-1.5 text-xs font-extrabold rounded-full flex items-center justify-center gap-1.5 transition-all ${
                  activeTab === "fast" ? "bg-sky-500 text-white shadow-md shadow-sky-500/10" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <Zap size={13} /> Fast Matcher
              </button>
            </div>

            {!selectedUserPet?.postedForBreeding ? (
              <Card className="w-full max-w-[380px] rounded-xl border border-sky-100 shadow-xl flex flex-col items-center justify-center p-8 text-center space-y-5 bg-white/95 backdrop-blur-md min-h-[440px]">
                <div className="w-16 h-16 rounded-full bg-amber-50 flex items-center justify-center text-amber-500">
                  <Flame className="w-8 h-8 text-amber-500 animate-pulse" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-lg font-bold font-sora text-slate-800">Matchmaking is Paused</h3>
                  <p className="text-xs text-slate-500 px-3 leading-relaxed">
                    {selectedUserPet?.name} is not currently listed for breeding. List your pet profile to start swiping and finding partners!
                  </p>
                </div>
                <Button
                  onClick={handleToggleBreedingStatus}
                  className="bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold px-6 py-2.5 rounded-xl shadow-md transition duration-200"
                >
                  Activate Mating Listing
                </Button>
              </Card>
            ) : activeTab === "swipe" ? (
              // Tinder Swipe View
              <div className="w-full flex flex-col items-center gap-4">
                <div className="relative w-full h-[520px] max-w-[380px] flex items-center justify-center">
                  <AnimatePresence>
                    {currentIndex >= 0 ? (
                      petsPool.map((pet, idx) => {
                        if (idx < currentIndex - 1 || idx > currentIndex) return null;
                        return (
                          <TinderCard
                            key={pet._id}
                            ref={idx === currentIndex ? activeCardRef : null}
                            pet={pet}
                            onSwipe={handleSwipe}
                            active={idx === currentIndex}
                            compScore={pet.compScore || 50}
                          />
                        );
                      })
                    ) : (
                      // EMPTY STATE
                      <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="w-full h-[500px] rounded-xl bg-white border border-sky-100 shadow-xl flex flex-col items-center justify-center p-6 text-center space-y-4 shadow-sky-100/20"
                      >
                        <div className="w-16 h-16 rounded-full bg-sky-50 flex items-center justify-center text-sky-500">
                          <Sparkles size={32} />
                        </div>
                        <div className="space-y-1">
                          <h3 className="text-lg font-bold font-sora text-slate-800">No More Profiles Around You</h3>
                          <p className="text-xs text-slate-500 px-4 leading-normal">
                            You've swiped through all compatible pets with the current filters. Adjust your filters or check back later!
                          </p>
                        </div>
                        <Button
                          onClick={loadDatabasePets}
                          variant="outline"
                          className="border-sky-200 text-sky-600 hover:bg-sky-50 rounded-full font-bold shadow-sm"
                        >
                          <RotateCcw size={14} className="mr-1.5" /> Reload Stack
                        </Button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Swiping deck controls */}
                <div className="flex items-center gap-4.5 justify-center select-none">
                  <button
                    onClick={handleRewindClick}
                    className="w-11 h-11 bg-white hover:bg-slate-50 text-amber-500 rounded-full flex items-center justify-center shadow-lg border border-slate-100 hover:scale-105 active:scale-95 transition-all"
                    title="Rewind Last Swipe"
                  >
                    <RotateCcw size={16} />
                  </button>

                  <button
                    onClick={handleNopeClick}
                    disabled={currentIndex < 0}
                    className="w-14 h-14 bg-white hover:bg-rose-50 text-rose-500 rounded-full flex items-center justify-center shadow-lg border border-slate-100 hover:scale-105 active:scale-95 disabled:opacity-40 disabled:pointer-events-none transition-all"
                    title="Swipe Nope"
                  >
                    <X size={24} />
                  </button>

                  <button
                    onClick={handleSuperLikeClick}
                    disabled={currentIndex < 0}
                    className="w-11 h-11 bg-white hover:bg-sky-50 text-sky-500 rounded-full flex items-center justify-center shadow-lg border border-slate-100 hover:scale-105 active:scale-95 disabled:opacity-40 disabled:pointer-events-none transition-all"
                    title="Super Like"
                  >
                    <Star size={16} />
                  </button>

                  <button
                    onClick={handleLikeClick}
                    disabled={currentIndex < 0}
                    className="w-14 h-14 bg-white hover:bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center shadow-lg border border-slate-100 hover:scale-105 active:scale-95 disabled:opacity-40 disabled:pointer-events-none transition-all"
                    title="Swipe Like"
                  >
                    <Heart size={24} className="fill-emerald-100/50" />
                  </button>

                  <button
                    onClick={handleBoostClick}
                    className="w-11 h-11 bg-white hover:bg-violet-50 text-violet-500 rounded-full flex items-center justify-center shadow-lg border border-slate-100 hover:scale-105 active:scale-95 transition-all"
                    title="Boost Availability"
                  >
                    <Zap size={16} />
                  </button>
                </div>
              </div>
            ) : (
              // Fast Match List View (Top Picks)
              <div className="w-full max-w-[390px] space-y-4">
                <div className="text-center pb-2 bg-gradient-to-r from-sky-500/10 via-sky-500/5 to-transparent p-4 rounded-2xl border border-sky-100/30">
                  <span className="text-xs bg-sky-100 text-sky-600 px-2.5 py-1 rounded-full font-black inline-flex items-center gap-1 mb-2">
                    <Zap size={10} className="fill-sky-500 text-sky-500" /> AI Matchmaker Recommended
                  </span>
                  <h3 className="font-extrabold text-slate-800 text-sm font-sora">Top Premium Picks for {selectedUserPet?.name}</h3>
                  <p className="text-[10px] text-slate-500 mt-0.5 leading-relaxed">
                    Instantly browse and match with the closest genetic and breed matches in the neighborhood.
                  </p>
                </div>

                <div className="space-y-3.5">
                  {topPicksList.length > 0 ? (
                    topPicksList.map((pet) => (
                      <Card key={pet._id} className="rounded-2xl border border-sky-100 overflow-hidden shadow-md bg-white hover:shadow-lg transition duration-200">
                        <div className="flex">
                          <img
                            src={pet.photo}
                            alt={pet.name}
                            className="w-24 h-28 object-cover shrink-0"
                          />
                          <div className="p-3.5 flex-grow min-w-0 flex flex-col justify-between">
                            <div>
                              <div className="flex justify-between items-start gap-1">
                                <h4 className="font-extrabold text-slate-800 text-sm truncate font-sora">{pet.name}</h4>
                                <span className="shrink-0 text-[10px] font-black text-rose-500 bg-rose-50 px-2 py-0.5 rounded-full flex items-center gap-0.5">
                                  <Flame size={10} className="fill-rose-500" /> {pet.compScore}% Match
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-500 font-bold truncate mt-0.5">{pet.breed} • {pet.age}</p>
                              <div className="flex gap-1.5 mt-1.5 flex-wrap">
                                <Badge className="text-[8px] py-0 px-1.5 bg-sky-50 text-sky-600 border-sky-100 font-bold">{pet.location}</Badge>
                                {pet.vaccinated && <Badge className="text-[8px] py-0 px-1.5 bg-emerald-50 text-emerald-600 border-emerald-100 font-bold">Vaccinated</Badge>}
                              </div>
                            </div>
                            
                            <Button
                              onClick={() => handleFastMatch(pet)}
                              size="sm"
                              className="w-full mt-2 h-7 bg-sky-500 hover:bg-sky-600 text-[10px] font-bold text-white rounded-lg flex items-center justify-center gap-1 shadow-sm"
                            >
                              <HeartHandshake size={11} /> Fast Match Instantly
                            </Button>
                          </div>
                        </div>
                      </Card>
                    ))
                  ) : (
                    <div className="p-8 text-center bg-white border rounded-2xl text-slate-400 space-y-2">
                      <Zap size={24} className="mx-auto text-amber-400 animate-pulse" />
                      <div className="text-xs font-bold text-slate-700">No Top Picks Available</div>
                      <p className="text-[10px] text-slate-500 px-4 leading-normal">
                        No matches met the compatibility threshold. Try relaxing your filters above!
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* RIGHT COLUMN: Active Chat Panel (col-span-4) */}
          <aside className="lg:col-span-4 h-[580px]">
            <Card className="rounded-xl border border-sky-100/80 shadow-md bg-white/80 backdrop-blur-md overflow-hidden h-full flex flex-col">
              {activeChatPet ? (
                // ACTIVE CHAT SCREEN
                <div className="flex flex-col h-full overflow-hidden">
                  {/* Chat Header */}
                  <div className="p-4 border-b border-sky-50 flex items-center justify-between bg-sky-50/10 shrink-0">
                    <div className="flex items-center gap-3">
                      <img
                        src={activeChatPet.photo}
                        alt={activeChatPet.name}
                        className="w-10 h-10 rounded-full object-cover border shadow-sm"
                      />
                      <div>
                        <div className="font-extrabold text-slate-800 text-sm flex items-center gap-1">
                          {activeChatPet.name}
                          <span className="text-[9px] bg-sky-50 text-sky-600 px-1.5 py-0.5 rounded-full font-bold">
                            {calculateCompatibility(selectedUserPet, activeChatPet)}% Match
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500 font-semibold">{activeChatPet.breed} • Owner</div>
                      </div>
                    </div>
                    <button
                      onClick={() => setActiveChatPet(null)}
                      className="text-slate-400 hover:text-slate-700 text-xs font-bold"
                    >
                      Close
                    </button>
                  </div>

                  {/* Messages list */}
                  <div className="flex-grow overflow-y-auto p-4 space-y-3.5 bg-slate-50/20 no-scrollbar">
                    {/* Welcome notice */}
                    <div className="text-center p-4 border border-dashed rounded-2xl bg-white/50 border-sky-100 text-[10px] text-slate-400 space-y-1 mb-2">
                      <div className="font-bold text-sky-600 flex items-center justify-center gap-1">
                        <Sparkles size={11} /> Matched with {activeChatPet.name}!
                      </div>
                      <p>You can now coordinate breeding dates, check clinical vaccination cards, or schedule a playdate.</p>
                      
                      <div className="flex gap-2 justify-center pt-2">
                        {/* Vet consultation shortcut */}
                        <Link
                          to="/vets"
                          className="px-2.5 py-1 bg-white hover:bg-slate-50 border border-sky-100 rounded-full text-[9px] font-black text-sky-600 flex items-center gap-1 transition shadow-sm"
                        >
                          <Stethoscope size={10} /> Pre-Breeding Vet Check
                        </Link>
                        
                        <button
                          onClick={() => setShowPlaydateModal(true)}
                          className="px-2.5 py-1 bg-sky-500 hover:bg-sky-600 text-white rounded-full text-[9px] font-black flex items-center gap-1 transition shadow-sm"
                        >
                          <CalendarDays size={10} /> Propose Playdate
                        </button>
                      </div>
                    </div>

                    {(chatMessages[activeChatPet._id] || []).map((msg) => (
                      <div
                        key={msg._id}
                        className={`flex flex-col max-w-[85%] ${
                          msg.sender === "user" ? "ml-auto items-end" : "items-start"
                        }`}
                      >
                        {msg.isProposal ? (
                          <div className="border border-sky-100 bg-white rounded-2xl p-3 shadow-md space-y-2 text-xs w-full max-w-[260px] text-left">
                            <div className="flex items-center gap-1.5 font-extrabold text-sky-600 border-b pb-1">
                              <CalendarDays size={14} /> Playdate Proposed
                            </div>
                            <div className="space-y-1 text-[11px] text-slate-600">
                              <p className="whitespace-pre-wrap">{msg.text}</p>
                            </div>
                            <div className="pt-1 flex items-center justify-between">
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                msg.proposalStatus === "accepted" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700 animate-pulse"
                              }`}>
                                {msg.proposalStatus === "accepted" ? "✓ Accepted" : "Pending Approval"}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div
                            className={`px-3.5 py-2 rounded-lg text-xs shadow-sm leading-relaxed whitespace-pre-wrap ${
                              msg.sender === "user"
                                ? "bg-sky-500 text-white rounded-tr-none"
                                : "bg-white text-slate-700 border border-sky-100/60 rounded-tl-none"
                            }`}
                          >
                            {msg.text}
                          </div>
                        )}
                        <span className="text-[8px] text-slate-400 mt-1 px-1">{msg.timestamp}</span>
                      </div>
                    ))}

                    {/* Typing bubble */}
                    {isTyping && (
                      <div className="flex items-center gap-1 bg-white border border-sky-100/60 px-3.5 py-2.5 rounded-full w-fit">
                        <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce" />
                        <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                        <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-bounce [animation-delay:0.4s]" />
                      </div>
                    )}
                    
                    <div ref={chatEndRef} />
                  </div>

                  {/* Message Input bar */}
                  <div className="p-3 border-t border-sky-50 bg-sky-50/20 flex gap-2 shrink-0">
                    <input
                      type="text"
                      placeholder={`Message ${activeChatPet.name}'s owner...`}
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                      className="flex-grow px-4 py-2.5 rounded-full bg-white border border-sky-200/80 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-200 transition"
                    />
                    <button
                      onClick={handleSendMessage}
                      className="p-2.5 bg-sky-500 hover:bg-sky-600 text-white rounded-full transition shadow-md shadow-sky-500/10 flex items-center justify-center shrink-0"
                    >
                      <Send size={13} />
                    </button>
                  </div>
                </div>
              ) : (
                // INACTIVE CHAT / PLACEHOLDER SCREEN
                <div className="h-full flex flex-col items-center justify-center p-6 text-center text-slate-400 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-sky-50 flex items-center justify-center text-sky-500">
                    <MessageCircle size={24} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-700">Chat Messenger</h4>
                    <p className="text-xs text-slate-500 px-4 leading-normal mt-0.5">
                      Select one of your breeding matches from the sidebar to chat live with their owners.
                    </p>
                  </div>
                </div>
              )}
            </Card>
          </aside>

        </div>
        )}
      </main>

      {/* PROPOSE PLAYDATE MODAL */}
      {showPlaydateModal && activeChatPet && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <Card className="bg-white rounded-3xl p-6 w-full max-w-sm mx-4 border border-sky-100 shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b pb-2">
              <h3 className="font-extrabold text-slate-800 font-sora text-sm flex items-center gap-1.5">
                <CalendarDays className="text-sky-500" size={16} /> Schedule Breeding Playdate
              </h3>
              <button onClick={() => setShowPlaydateModal(false)} className="text-slate-400 hover:text-slate-600 text-xs font-bold">✕</button>
            </div>
            
            <form onSubmit={handleProposePlaydate} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Date & Time</label>
                <input
                  type="datetime-local"
                  required
                  value={playdateDate}
                  onChange={(e) => setPlaydateDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-sky-100 outline-none focus:ring-1 focus:ring-sky-400 font-semibold text-slate-700"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Meeting Location</label>
                <Input
                  placeholder="e.g. Magnuson Dog Park, Seattle WA"
                  required
                  value={playdateLocation}
                  onChange={(e) => setPlaydateLocation(e.target.value)}
                />
              </div>

              <div className="flex gap-3 pt-2">
                <Button type="button" variant="ghost" className="flex-1 text-slate-500 font-bold" onClick={() => setShowPlaydateModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="flex-1 bg-sky-500 hover:bg-sky-600 text-white font-extrabold shadow-md shadow-sky-500/10">
                  Send Proposal
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* FULL SCREEN MATCH OVERLAY DIALOG */}
      {showMatchOverlay && matchedPet && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/75 backdrop-blur-md animate-fade-in">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            className="bg-gradient-to-br from-rose-500/90 via-pink-600/95 to-orange-500/90 rounded-xl p-8 w-full max-w-lg mx-4 text-center text-white shadow-2xl relative overflow-hidden flex flex-col items-center"
          >
            {/* Sparkle background elements */}
            <div className="absolute top-[-10%] left-[-15%] w-[20rem] h-[20rem] rounded-full bg-white/10 blur-3xl pointer-events-none" />
            <div className="absolute bottom-[-10%] right-[-15%] w-[20rem] h-[20rem] rounded-full bg-yellow-500/20 blur-3xl pointer-events-none" />

            <div className="text-3xl font-extrabold uppercase tracking-widest font-mono animate-bounce mb-2">
              🎉 IT'S A MATCH! 🎉
            </div>
            
            <p className="text-sm opacity-90 mb-8 max-w-xs">
              You and {matchedPet.name} have liked each other's profiles!
            </p>

            {/* Side-by-Side Avatars */}
            <div className="flex items-center justify-center gap-6 mb-8 relative">
              <div className="absolute z-10 w-12 h-12 rounded-full bg-white flex items-center justify-center text-rose-500 shadow-md">
                <Heart size={24} className="fill-rose-500 animate-pulse" />
              </div>

              {/* User Pet */}
              <div className="space-y-1.5 flex flex-col items-center">
                <img
                  src={selectedUserPet?.photo || "https://placehold.co/150"}
                  alt={selectedUserPet?.name}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover border-4 border-white shadow-lg"
                />
                <span className="text-xs font-bold">{selectedUserPet?.name}</span>
              </div>

              {/* Matched Pet */}
              <div className="space-y-1.5 flex flex-col items-center">
                <img
                  src={matchedPet.photo}
                  alt={matchedPet.name}
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover border-4 border-white shadow-lg"
                />
                <span className="text-xs font-bold">{matchedPet.name}</span>
              </div>
            </div>

            {/* Match CTA buttons */}
            <div className="w-full space-y-3 max-w-xs relative z-10">
              <Button
                onClick={() => {
                  setActiveChatPet(matchedPet);
                  setShowMatchOverlay(false);
                }}
                className="w-full py-3.5 bg-white hover:bg-slate-100 text-rose-600 text-xs font-extrabold rounded-xl shadow-lg transition-transform hover:scale-[1.02] flex items-center justify-center gap-2"
              >
                <MessageCircle size={14} /> Send Message
              </Button>
              
              <Button
                onClick={() => setShowMatchOverlay(false)}
                className="w-full py-3.5 bg-white/20 hover:bg-white/30 text-white text-xs font-extrabold rounded-xl border border-white/20 transition-all hover:scale-[1.02]"
              >
                Keep Swiping
              </Button>
            </div>
          </motion.div>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default PetMatchmaking;
