import { lazy, Suspense, useEffect, useState } from 'react';
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { PortalEntryRedirect, RoleSessionGuard } from "./components/routes/RoleSessionGuard";
import Index from "./pages/Index";

/* Route-level code splitting: each page loads only when visited. */
const NotFound = lazy(() => import("./pages/NotFound"));
const InfoPage = lazy(() => import("./pages/InfoPage"));
const ChatbotPage = lazy(() => import("./pages/ChatbotPage"));
const GroomingVet = lazy(() => import("./pages/vet/GroomingVet"));
const PetStore = lazy(() => import("./pages/PetStore"));
const AdoptionMarketplace = lazy(() => import("./pages/AdoptionMarketplace"));
const BreedingMatch = lazy(() => import("./pages/BreedingMatch"));
const Vets = lazy(() => import("./pages/vet/Vets"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const VerifyEmail = lazy(() => import("./pages/VerifyEmail"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const VerifyResetOTP = lazy(() => import("./pages/VerifyResetOTP"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Unauthorized = lazy(() => import("./pages/Unauthorized"));
const AdminLogin = lazy(() => import("./pages/AdminLogin"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const AdminAddVet = lazy(() => import("./pages/vet/AdminAddVet"));
const AddSeller = lazy(() => import("./pages/vendor/AddSeller"));
const AddAgent = lazy(() => import("./pages/agent/AddAgent"));
const AddDelivery = lazy(() => import("./pages/delivery/AddDelivery"));
const Cart = lazy(() => import("./pages/Cart"));
const Checkout = lazy(() => import("./pages/Checkout"));
const MyOrders = lazy(() => import("./pages/MyOrders"));
const ProductDetails = lazy(() => import("./pages/ProductDetails"));
const UserProfile = lazy(() => import("./pages/UserProfile"));
const CreatePetProfile = lazy(() => import("./pages/CreatePetProfile"));
const MyAppointments = lazy(() => import("./pages/MyAppointments"));
const AgentDashboard = lazy(() => import("./pages/agent/AgentDashboard"));
const DeliveryDashboard = lazy(() => import("./pages/delivery/DeliveryDashboard"));
const VendorDashboard = lazy(() => import("./pages/vendor/VendorDashboard"));
const VetDashboard = lazy(() => import("./pages/vet/VetDashboard"));
const VetBooking = lazy(() => import("./pages/vet/VetBooking"));
const VideoConsultation = lazy(() => import("./pages/vet/VideoConsultation"));
const Contact = lazy(() => import("./pages/Contact"));
const NotificationsPage = lazy(() => import("./pages/NotificationsPage"));
const ContentHub = lazy(() => import("./pages/ContentHub"));
const ArticleDetail = lazy(() => import("./pages/ArticleDetail"));
const PetContest = lazy(() => import("./pages/PetContest"));

/* Reset scroll on page change (keeps #anchor jumps working). */
const ScrollToTop = () => {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname, hash]);
  return null;
};

/* Branded loader shown while a page chunk downloads. */
const PageLoader = () => (
  <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-canvas" role="status" aria-live="polite">
    <img src="/favicon.svg" alt="" className="h-14 w-14 animate-pulse" />
    <span className="text-sm font-semibold text-[#515151]">Fetching good things…</span>
  </div>
);

const App = () => {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <div className="flex min-h-screen w-full flex-col overflow-x-hidden bg-canvas text-ink">
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <ScrollToTop />
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  {/* Public & Customer Routes */}
                  <Route path="/" element={<Index />} />
                  <Route path="/chat" element={<ChatbotPage />} />
                  <Route path="/grooming-vet" element={<GroomingVet />} />
                  <Route path="/store" element={<PetStore />} />
                  <Route path="/adoption-marketplace" element={<AdoptionMarketplace />} />
                  <Route path="/breeding-match" element={<BreedingMatch />} />
                  <Route path="/vets" element={<Vets />} />
                  <Route path="/book/:vetId" element={<Vets />} />
                  <Route path="/vetbooking/:vetId" element={<VetBooking />} />
                  <Route path="/product/:id" element={<ProductDetails />} />
                  <Route path="/cart" element={<Cart />} />
                  <Route path="/checkout" element={<Checkout />} />
                  <Route path="/myorders" element={<MyOrders />} />
                  <Route path="/my-appointments" element={<MyAppointments />} />
                  <Route path="/createpetprofile" element={<CreatePetProfile />} />
                  <Route path="/userprofile" element={<UserProfile />} />
                  <Route path="/notifications" element={<NotificationsPage />} />
                  <Route path="/contact" element={<Contact />} />
                  <Route path="/video-consultation/:appointmentId" element={<VideoConsultation />} />

                  {/* Company & policy pages */}
                  <Route path="/about" element={<InfoPage page="about" />} />
                  <Route path="/privacy" element={<InfoPage page="privacy" />} />
                  <Route path="/terms" element={<InfoPage page="terms" />} />

                  {/* Migrated Breeds, Guides, Articles & Policies (SEO-ready) */}
                  <Route path="/pet-contest" element={<PetContest />} />
                  <Route path="/pet-contests" element={<PetContest />} />
                  <Route path="/blogs" element={<ContentHub />} />
                  <Route path="/guides" element={<ContentHub />} />
                  <Route path="/articles" element={<ContentHub />} />
                  <Route path="/breeds/dogs" element={<ContentHub presetCategory="dog-breeds" />} />
                  <Route path="/breeds/cats" element={<ContentHub presetCategory="cat-breeds" />} />
                  <Route path="/category/:categorySlug" element={<ContentHub />} />
                  <Route path="/breeds/:species/:slug" element={<ArticleDetail />} />
                  <Route path="/articles/:slug" element={<ArticleDetail />} />
                  <Route path="/policies/:slug" element={<ArticleDetail />} />
                  <Route path="/dmca" element={<ArticleDetail forcedSlug="dmca-policy" />} />
                  <Route path="/scholarship" element={<ArticleDetail forcedSlug="scholarship" />} />

                  {/* Auth & Verification Routes (Dedicated Separate Login Page Per Role) */}
                  <Route path="/login" element={<Login role="user" />} />
                  <Route path="/vet/login" element={<Login role="vet" />} />
                  <Route path="/vetlogin" element={<Login role="vet" />} />
                  <Route path="/vendor/login" element={<Login role="vendor" />} />
                  <Route path="/vendorlogin" element={<Login role="vendor" />} />
                  <Route path="/agent/login" element={<Login role="agent" />} />
                  <Route path="/agentlogin" element={<Login role="agent" />} />
                  <Route path="/delivery/login" element={<Login role="delivery" />} />
                  <Route path="/deliverylogin" element={<Login role="delivery" />} />
                  <Route path="/admin/login" element={<AdminLogin />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/verify-email" element={<VerifyEmail />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/verify-reset-otp" element={<VerifyResetOTP />} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route path="/unauthorized" element={<Unauthorized />} />

                  {/* Portal Root Entry Routes (auto-open dashboard if session active, else dedicated login) */}
                  <Route path="/admin" element={<PortalEntryRedirect role="admin" />} />
                  <Route path="/vet" element={<PortalEntryRedirect role="vet" />} />
                  <Route path="/vendor" element={<PortalEntryRedirect role="vendor" />} />
                  <Route path="/agent" element={<PortalEntryRedirect role="agent" />} />
                  <Route path="/delivery" element={<PortalEntryRedirect role="delivery" />} />

                  {/* Portals & Dashboards (Session-Protected with Auto-Logout on Expiry) */}
                  <Route path="/adminlogin" element={<AdminLogin />} />
                  <Route
                    path="/admindashboard"
                    element={
                      <RoleSessionGuard role="admin">
                        <AdminDashboard />
                      </RoleSessionGuard>
                    }
                  />
                  <Route
                    path="/admin/dashboard"
                    element={
                      <RoleSessionGuard role="admin">
                        <AdminDashboard />
                      </RoleSessionGuard>
                    }
                  />
                  <Route
                    path="/agent/dashboard"
                    element={
                      <RoleSessionGuard role="agent">
                        <AgentDashboard />
                      </RoleSessionGuard>
                    }
                  />
                  <Route
                    path="/delivery/dashboard"
                    element={
                      <RoleSessionGuard role="delivery">
                        <DeliveryDashboard />
                      </RoleSessionGuard>
                    }
                  />
                  <Route
                    path="/vendor/dashboard"
                    element={
                      <RoleSessionGuard role="vendor">
                        <VendorDashboard />
                      </RoleSessionGuard>
                    }
                  />
                  <Route
                    path="/vet/dashboard"
                    element={
                      <RoleSessionGuard role="vet">
                        <VetDashboard />
                      </RoleSessionGuard>
                    }
                  />

                  {/* Administrative Onboarding Tools (Admin Session Protected) */}
                  <Route path="/addagent" element={<RoleSessionGuard role="admin"><AddAgent /></RoleSessionGuard>} />
                  <Route path="/adddelivery" element={<RoleSessionGuard role="admin"><AddDelivery /></RoleSessionGuard>} />
                  <Route path="/addvet" element={<RoleSessionGuard role="admin"><AdminAddVet /></RoleSessionGuard>} />
                  <Route path="/admin/add-vet" element={<RoleSessionGuard role="admin"><AdminAddVet /></RoleSessionGuard>} />
                  <Route path="/addseller" element={<RoleSessionGuard role="admin"><AddSeller /></RoleSessionGuard>} />
                  <Route path="/addvendor" element={<RoleSessionGuard role="admin"><AddSeller /></RoleSessionGuard>} />
                  <Route path="/admin/add-vendor" element={<RoleSessionGuard role="admin"><AddSeller /></RoleSessionGuard>} />

                  {/* Legacy WordPress root-slug fallback (preserves SEO backlinks; renders NotFound if slug doesn't exist) */}
                  <Route path="/:slug" element={<ArticleDetail />} />

                  {/* 404 Catch-All */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </div>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
