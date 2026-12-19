import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { CloudUpload, Heart, Loader2, Trophy, X, CheckCircle2, Lock, Clock, Award } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import apiClient from "@/lib/axios";
import { useToast } from "@/hooks/use-toast";
import { isRoleSessionActive } from "@/lib/session";
import { compressImageForUpload } from "@/lib/compressImage";

interface ContestEntry {
  _id: string;
  ownerName: string;
  petName: string;
  cityState: string;
  story: string;
  photoUrl: string;
  votes: number;
  status?: "approved" | "winner" | "hidden" | string;
  createdAt: string;
}

const PetContest = () => {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLDivElement | null>(null);

  const [entries, setEntries] = useState<ContestEntry[]>([]);
  const [myEntries, setMyEntries] = useState<ContestEntry[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(true);
  const [loggedInUser, setLoggedInUser] = useState<{ firstName?: string; lastName?: string; email?: string } | null>(null);
  const [votedIds, setVotedIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("ilp_contest_votes") || "[]");
    } catch {
      return [];
    }
  });

  // Form state
  const [ownerName, setOwnerName] = useState("");
  const [email, setEmail] = useState("");
  const [petName, setPetName] = useState("");
  const [cityState, setCityState] = useState("");
  const [story, setStory] = useState("");
  const [agreedToRules, setAgreedToRules] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedPetName, setSubmittedPetName] = useState<string | null>(null);
  const [showRulesModal, setShowRulesModal] = useState(false);

  const loadEntries = () => {
    setLoadingEntries(true);
    apiClient
      .get("/pet-contest/entries")
      .then((res) => {
        if (Array.isArray(res.data?.entries)) {
          setEntries(res.data.entries);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingEntries(false));
  };

  const loadMyEntries = () => {
    if (!isRoleSessionActive("user")) {
      setMyEntries([]);
      return;
    }
    apiClient
      .get("/pet-contest/my-entries")
      .then((res) => {
        if (Array.isArray(res.data?.entries)) {
          setMyEntries(res.data.entries);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadEntries();
    if (isRoleSessionActive("user")) {
      try {
        const raw = localStorage.getItem("osc_user") || localStorage.getItem("user");
        if (raw && raw !== "undefined") {
          const parsed = JSON.parse(raw);
          setLoggedInUser(parsed);
          const fullName = [parsed.firstName, parsed.lastName].filter(Boolean).join(" ");
          if (fullName) setOwnerName((prev) => prev || fullName);
          if (parsed.email) setEmail((prev) => prev || parsed.email);
        }
      } catch {}
      loadMyEntries();
    } else {
      setLoggedInUser(null);
    }
  }, []);

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid file type",
        description: "Please choose a JPG, PNG, or WebP photo of your pet.",
        variant: "destructive",
      });
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      toast({
        title: "Photo too large",
        description: "Please upload an image smaller than 25 MB.",
        variant: "destructive",
      });
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const clearPhoto = () => {
    setPhotoFile(null);
    setPhotoPreview("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!photoFile) {
      toast({
        title: "Photo required",
        description: "Please upload your pet's cutest photo before submitting.",
        variant: "destructive",
      });
      return;
    }
    if (!agreedToRules) {
      toast({
        title: "Contest Rules Required",
        description: "Please agree to the Official Contest Rules and photo permissions.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    try {
      const optimizedPhoto = await compressImageForUpload(photoFile);
      const formData = new FormData();
      formData.append("ownerName", ownerName.trim());
      formData.append("email", email.trim());
      formData.append("petName", petName.trim());
      formData.append("cityState", cityState.trim());
      formData.append("story", story.trim());
      formData.append("agreedToRules", "true");
      formData.append("photo", optimizedPhoto);

      const res = await apiClient.post("/pet-contest/entries", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        timeout: 60000,
      });

      const created: ContestEntry | undefined = res.data?.entry;
      if (created) {
        setEntries((prev) => [created, ...prev]);
        setMyEntries((prev) => [created, ...prev]);
      } else {
        loadEntries();
        loadMyEntries();
      }

      setSubmittedPetName(petName.trim());
      toast({
        title: "Entry Submitted! 🏆",
        description: `${petName.trim()} is officially entered into America's Cutest Pet Contest!`,
      });

      // Reset pet fields while keeping logged-in user details
      setPetName("");
      setCityState("");
      setStory("");
      setAgreedToRules(false);
      clearPhoto();
    } catch (err: any) {
      const status = err?.response?.status;
      const msg =
        err?.response?.data?.message ||
        (status === 413
          ? "Photo is still too large for the server. Please try a slightly smaller image."
          : status === 401
          ? "Please sign in to your account to submit your pet."
          : "Please check your details and try again.");
      toast({
        title: "Submission failed",
        description: msg,
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (entryId: string) => {
    if (votedIds.includes(entryId)) {
      toast({ title: "Already voted!", description: "You've already cheered for this cutie." });
      return;
    }
    try {
      const res = await apiClient.post(`/pet-contest/entries/${entryId}/vote`);
      const updated = res.data?.entry;
      setEntries((prev) =>
        prev.map((item) => (item._id === entryId ? { ...item, votes: updated?.votes ?? item.votes + 1 } : item))
      );
      const nextVotes = [...votedIds, entryId];
      setVotedIds(nextVotes);
      localStorage.setItem("ilp_contest_votes", JSON.stringify(nextVotes));
      toast({ title: "Vote counted! ♡" });
    } catch {
      toast({ title: "Could not record vote", variant: "destructive" });
    }
  };

  const scrollToForm = () => {
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <SEOHead
        title="America's Cutest Pet Contest & Giveaway | ILovePets"
        description="Enter your pet into America's Cutest Pet Contest on ILovePets! Upload your pet's cutest photo, share their story, and join our community giveaway."
        canonicalPath="/pet-contest"
        keywords={["pet contest", "cutest pet contest", "pet giveaway", "ilovepets contest", "enter your pet"]}
        ogImage="/brand/pet-contest-hero.jpg"
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "Pet Contest", path: "/pet-contest" },
        ]}
      />

      <Header />

      <main className="mx-auto w-full max-w-[1680px] flex-grow bg-white pt-[84px] md:pt-[88px]">
        {/* ================= HERO BANNER ================= */}
        <section
          className="relative overflow-hidden border-b border-[#f3e4e6] bg-[#fdf4f5] bg-cover bg-right bg-no-repeat"
          style={{ backgroundImage: "url(/brand/pet-contest-hero.jpg)" }}
        >
          {/* Soft left readability wash */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#fff8f9] via-[#fff8f9eb] to-transparent md:via-[#fff8f9b8]" />

          {/* Decorative hearts matching mockup */}
          <span aria-hidden className="pointer-events-none absolute left-[38%] top-8 hidden select-none font-serif text-4xl text-[#c81d25]/80 md:block">
            ♡
          </span>
          <span aria-hidden className="pointer-events-none absolute bottom-10 right-[4%] hidden select-none font-serif text-4xl text-[#c81d25]/80 md:block">
            ♡
          </span>

          <div className="relative mx-auto flex min-h-[290px] max-w-5xl items-center px-5 py-10 md:min-h-[360px] md:px-8">
            <div className="max-w-md">
              <h1 className="font-sans text-[40px] font-extrabold leading-[1.03] tracking-[-0.03em] text-[#141414] sm:text-[50px] md:text-[56px]">
                America&apos;s
                <br />
                Cutest Pet
                <br />
                <span className="inline-flex items-center gap-2 text-[#D91E2A]">
                  Contest <span role="img" aria-label="trophy">🏆</span>
                </span>
              </h1>
              <p className="mt-3 text-[17px] font-bold text-[#222] md:text-[19px]">
                Is your pet the cutest? Show us why!
              </p>
              <button
                type="button"
                onClick={scrollToForm}
                className="mt-5 inline-flex items-center justify-center rounded-lg bg-[#D91E2A] px-8 py-3 text-[18px] font-bold text-white shadow-sm transition hover:bg-[#b81722]"
              >
                Enter Your Pet
              </button>
            </div>
          </div>
        </section>

        {/* ================= ENTER YOUR PET + COMMUNITY ================= */}
        <section ref={formRef} id="enter-your-pet" className="mx-auto max-w-5xl px-4 py-10 md:px-8">
          <div className="grid items-start gap-6 lg:grid-cols-[1.45fr_1fr]">
            {/* Left Column: Entry Form Card (Logged-in users only) */}
            <div className="rounded-2xl border border-[#e6e6e6] bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] sm:p-7">
              <h2 className="font-sans text-[26px] font-extrabold tracking-tight text-[#141414]">
                Enter Your Pet
              </h2>

              {!loggedInUser ? (
                <div className="mt-5 rounded-xl border border-[#f2dfe2] bg-[#fdf7f8] p-7 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#D91E2A]/10 text-[#D91E2A]">
                    <Lock className="h-7 w-7" />
                  </div>
                  <h3 className="mt-4 font-sans text-xl font-extrabold text-[#141414]">
                    Sign In to Enter Your Pet
                  </h3>
                  <p className="mx-auto mt-2 max-w-sm text-sm text-[#555]">
                    Only logged-in ILovePets members can submit a pet to America&apos;s Cutest Pet Contest and track their live contest status &amp; votes.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <Link
                      to="/login?redirect=/pet-contest"
                      className="inline-flex items-center justify-center rounded-lg bg-[#D91E2A] px-7 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#b81722]"
                    >
                      Sign In to Enter
                    </Link>
                    <Link
                      to="/register"
                      className="inline-flex items-center justify-center rounded-lg border border-[#D91E2A] bg-white px-6 py-3 text-sm font-bold text-[#D91E2A] transition hover:bg-[#fdf2f3]"
                    >
                      Create Free Account
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  {submittedPetName && (
                    <div className="mt-4 flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />
                      <div>
                        <p className="font-bold">Thank you! {submittedPetName} is entered in the contest!</p>
                        <p className="mt-0.5 text-xs">You can track {submittedPetName}&apos;s live contest status &amp; votes below.</p>
                      </div>
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                {/* Upload Photo Dropzone */}
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="cursor-pointer rounded-xl border-2 border-dashed border-[#cfcfcf] bg-[#fafafa] px-4 py-6 text-center transition hover:border-[#D91E2A] hover:bg-[#fff9fa]"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />

                  {photoPreview ? (
                    <div className="relative mx-auto w-fit">
                      <img
                        src={photoPreview}
                        alt="Pet preview"
                        className="mx-auto max-h-48 rounded-lg object-cover shadow-sm"
                      />
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          clearPhoto();
                        }}
                        aria-label="Remove photo"
                        className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-[#141414] text-white shadow hover:bg-[#D91E2A]"
                      >
                        <X size={15} />
                      </button>
                      <p className="mt-2 text-xs font-semibold text-[#555]">Click to change photo</p>
                    </div>
                  ) : (
                    <>
                      <CloudUpload className="mx-auto h-10 w-10 text-[#666]" strokeWidth={1.6} />
                      <p className="mt-2 text-[15px] font-bold text-[#222]">
                        Upload your pet&apos;s cutest photo
                      </p>
                      <span className="mt-3 inline-block rounded-md border border-[#b64a52] bg-white px-5 py-1.5 text-sm font-semibold text-[#6b1a20] transition hover:bg-[#fdf2f3]">
                        Choose photo
                      </span>
                    </>
                  )}
                </div>

                {/* Your Name */}
                <div>
                  <label className="mb-1 block text-sm font-bold text-[#222]">
                    Your Name <span className="text-[#D91E2A]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full rounded-md border border-[#d6d6d6] bg-[#fafafa] px-3.5 py-2.5 text-sm text-[#141414] outline-none transition focus:border-[#D91E2A] focus:bg-white"
                  />
                </div>

                {/* Email Address */}
                <div>
                  <label className="mb-1 block text-sm font-bold text-[#222]">
                    Email Address <span className="text-[#D91E2A]">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email address"
                    className="w-full rounded-md border border-[#d6d6d6] bg-[#fafafa] px-3.5 py-2.5 text-sm text-[#141414] outline-none transition focus:border-[#D91E2A] focus:bg-white"
                  />
                </div>

                {/* Pet's Name */}
                <div>
                  <label className="mb-1 block text-sm font-bold text-[#222]">
                    Pet&apos;s Name <span className="text-[#D91E2A]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={petName}
                    onChange={(e) => setPetName(e.target.value)}
                    placeholder="Enter your pet's name"
                    className="w-full rounded-md border border-[#d6d6d6] bg-[#fafafa] px-3.5 py-2.5 text-sm text-[#141414] outline-none transition focus:border-[#D91E2A] focus:bg-white"
                  />
                </div>

                {/* City & State */}
                <div>
                  <label className="mb-1 block text-sm font-bold text-[#222]">
                    City &amp; State <span className="text-[#D91E2A]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={cityState}
                    onChange={(e) => setCityState(e.target.value)}
                    placeholder="e.g., Austin, TX"
                    className="w-full rounded-md border border-[#d6d6d6] bg-[#fafafa] px-3.5 py-2.5 text-sm text-[#141414] outline-none transition focus:border-[#D91E2A] focus:bg-white"
                  />
                </div>

                {/* Story */}
                <div>
                  <label className="mb-1 block text-sm font-bold text-[#222]">
                    Why is your pet the cutest and why do they deserve to win?{" "}
                    <span className="text-[#D91E2A]">*</span>
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={story}
                    onChange={(e) => setStory(e.target.value)}
                    placeholder="Tell us about your pet..."
                    className="w-full rounded-md border border-[#d6d6d6] bg-[#fafafa] px-3.5 py-2.5 text-sm text-[#141414] outline-none transition focus:border-[#D91E2A] focus:bg-white"
                  />
                </div>

                {/* Contest Rules Checkbox */}
                <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[#333]">
                  <input
                    type="checkbox"
                    checked={agreedToRules}
                    onChange={(e) => setAgreedToRules(e.target.checked)}
                    className="h-4 w-4 rounded border-[#ccc] accent-[#D91E2A]"
                  />
                  <span>
                    I agree to the{" "}
                    <button
                      type="button"
                      onClick={() => setShowRulesModal(true)}
                      className="font-semibold text-[#D91E2A] underline hover:text-[#a9141e]"
                    >
                      Official Contest Rules
                    </button>{" "}
                    and photo permissions.
                  </span>
                </label>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#D91E2A] py-3.5 text-[16px] font-extrabold uppercase tracking-wide text-white shadow-sm transition hover:bg-[#b81722] disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" /> Submitting...
                    </>
                  ) : (
                    "SUBMIT MY PET"
                  )}
                </button>
              </form>
                </>
              )}
            </div>

            {/* Right Column: Join the ILovePets Community Card */}
            <aside className="rounded-2xl border border-[#f2dfe2] bg-[#fdf3f4] p-6 sm:p-7">
              <h2 className="font-sans text-[26px] font-extrabold leading-tight tracking-tight text-[#141414]">
                Join the ILovePets Community
              </h2>
              <p className="mt-2 text-[15px] text-[#333]">
                Follow us on your favorite platforms for contest updates!
              </p>

              <div className="mt-5 space-y-3">
                <a
                  href="https://www.facebook.com/ilovepetscom/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-3 rounded-lg bg-[#1877F2] px-5 py-3 text-[16px] font-bold text-white shadow-sm transition hover:brightness-95"
                >
                  <svg className="h-6 w-6 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                  </svg>
                  Follow on Facebook
                </a>

                <a
                  href="https://www.instagram.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-3 rounded-lg bg-gradient-to-r from-[#F58529] via-[#DD2A7B] to-[#8134AF] px-5 py-3 text-[16px] font-bold text-white shadow-sm transition hover:brightness-95"
                >
                  <svg className="h-6 w-6 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                  </svg>
                  Follow on Instagram
                </a>

                <a
                  href="https://www.tiktok.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-3 rounded-lg bg-[#000000] px-5 py-3 text-[16px] font-bold text-white shadow-sm transition hover:bg-[#1e1e1e]"
                >
                  <svg className="h-5 w-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
                  </svg>
                  Follow on TikTok
                </a>
              </div>

              <div className="mt-7 border-t border-[#ebd6d9] pt-5">
                <h3 className="font-sans text-[18px] font-extrabold leading-snug text-[#141414]">
                  Like and share our contest post to spread the love!
                </h3>
                <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#3a3a3a]">
                  Show off your pet under an ILovePets Instagram post, where photo comments are available, or tag us in your own pet photo.
                </p>
                <p className="mt-3 text-xs italic text-[#555]">
                  Social sharing is optional.
                </p>
              </div>
            </aside>
          </div>
        </section>

        {/* ================= MY CONTEST STATUS (LOGGED-IN USERS) ================= */}
        {loggedInUser && (
          <section className="mx-auto max-w-5xl px-4 pb-8 md:px-8">
            <div className="rounded-2xl border border-[#f2dfe2] bg-[#fff9fa] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f0dce0] pb-3">
                <h2 className="flex items-center gap-2 font-sans text-xl font-extrabold text-[#141414]">
                  <Award className="h-5 w-5 text-[#D91E2A]" /> My Contest Status
                </h2>
                <span className="text-xs font-bold text-[#666]">
                  {myEntries.length} {myEntries.length === 1 ? "entry" : "entries"} submitted
                </span>
              </div>

              {myEntries.length === 0 ? (
                <p className="mt-4 text-sm text-[#555]">
                  You haven&apos;t entered a pet yet. Submit your pet&apos;s photo above to see your live contest status and vote count here!
                </p>
              ) : (
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {myEntries.map((item) => (
                    <div
                      key={item._id}
                      className="flex items-start gap-4 rounded-xl border border-[#ececec] bg-white p-4 shadow-xs"
                    >
                      <img
                        src={item.photoUrl}
                        alt={item.petName}
                        className="h-20 w-20 shrink-0 rounded-lg object-cover border border-[#eee]"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-sans text-lg font-extrabold text-[#141414] truncate">
                            {item.petName}
                          </h3>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase ${
                              item.status === "winner"
                                ? "bg-amber-100 text-amber-800"
                                : item.status === "hidden"
                                  ? "bg-slate-100 text-slate-600"
                                  : "bg-green-100 text-green-700"
                            }`}
                          >
                            {item.status === "winner"
                              ? "🏆 Winner!"
                              : item.status === "hidden"
                                ? "Under Review"
                                : "Approved & Live"}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-[#666]">{item.cityState}</p>
                        <p className="mt-1 line-clamp-2 text-xs text-[#444]">{item.story}</p>
                        <div className="mt-2 flex items-center gap-4 text-xs font-bold text-[#555]">
                          <span className="inline-flex items-center gap-1 text-[#D91E2A]">
                            <Heart size={13} className="fill-[#D91E2A]" /> {item.votes || 0} votes
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#777]">
                            <Clock size={12} />{" "}
                            {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : "Just now"}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* ================= MEET THE CUTIES ================= */}
        <section className="mx-auto max-w-5xl px-4 pb-14 pt-2 md:px-8">
          <div className="mb-7 flex items-center gap-4">
            <div className="h-[2px] flex-1 bg-[#D91E2A]" />
            <h2 className="font-sans text-[28px] font-extrabold tracking-tight text-[#141414] sm:text-[32px]">
              Meet the Cuties
            </h2>
            <div className="h-[2px] flex-1 bg-[#D91E2A]" />
          </div>

          {loadingEntries ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="aspect-[4/3] rounded-xl bg-canvas" />
                  <div className="mx-auto mt-3 h-5 w-24 rounded bg-canvas" />
                </div>
              ))}
            </div>
          ) : entries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#ddd] bg-[#fafafa] px-6 py-12 text-center">
              <Trophy className="mx-auto h-10 w-10 text-[#D91E2A]" />
              <h3 className="mt-3 font-sans text-xl font-bold text-[#141414]">
                Be the First Cutie Entered!
              </h3>
              <p className="mx-auto mt-1 max-w-md text-sm text-[#555]">
                No entries yet for this giveaway round. Upload your pet&apos;s cutest photo above and claim the first spot in our gallery!
              </p>
              <button
                type="button"
                onClick={scrollToForm}
                className="mt-4 rounded-lg bg-[#D91E2A] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#b81722]"
              >
                Enter Your Pet Now
              </button>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {entries.map((entry) => {
                const hasVoted = votedIds.includes(entry._id);
                return (
                  <article key={entry._id} className="group flex flex-col">
                    <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-[#e6e6e6] bg-canvas shadow-sm">
                      <img
                        src={entry.photoUrl}
                        alt={entry.petName}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                      <button
                        type="button"
                        onClick={() => handleVote(entry._id)}
                        className={`absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold shadow transition ${
                          hasVoted
                            ? "bg-[#D91E2A] text-white"
                            : "bg-white/95 text-[#141414] hover:bg-[#D91E2A] hover:text-white"
                        }`}
                      >
                        <Heart size={13} className={hasVoted ? "fill-white" : ""} />
                        {entry.votes || 0}
                      </button>
                    </div>
                    <h3 className="mt-2.5 text-center font-sans text-[22px] font-extrabold text-[#141414]">
                      {entry.petName}
                    </h3>
                    <p className="text-center text-xs font-semibold text-[#666]">
                      {entry.cityState}
                    </p>
                    <p className="mt-1 line-clamp-2 text-center text-xs text-[#555]">
                      {entry.story}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* ================= RED CELEBRATION BANNER ================= */}
        <section className="bg-[#D91E2A] px-4 py-5 text-center text-white">
          <p className="font-sans text-[20px] font-extrabold tracking-tight sm:text-[23px]">
            Every pet deserves to be celebrated.
          </p>
          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-white/90">
            <button type="button" onClick={() => setShowRulesModal(true)} className="underline hover:text-white">
              Official Contest Rules
            </button>
            <span>|</span>
            <Link to="/privacy" className="underline hover:text-white">
              Privacy Policy
            </Link>
            <span>|</span>
            <Link to="/contact" className="underline hover:text-white">
              Contact Us
            </Link>
          </div>
        </section>
      </main>

      {/* Official Contest Rules Modal */}
      {showRulesModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setShowRulesModal(false)}
        >
          <div
            className="max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h3 className="font-sans text-xl font-extrabold text-[#141414]">
                Official Contest Rules
              </h3>
              <button
                type="button"
                onClick={() => setShowRulesModal(false)}
                className="rounded-md p-1 text-[#555] hover:bg-canvas"
              >
                <X size={18} />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm leading-relaxed text-[#444]">
              <p><strong>No purchase necessary to enter or win.</strong> Open to pet parents aged 18 and older.</p>
              <p><strong>Photo Permissions:</strong> By submitting your pet&apos;s photo, you confirm you own the rights to the image and grant ILovePets permission to showcase your pet on our website and social media channels.</p>
              <p><strong>Winner Selection:</strong> Winners are chosen based on community votes and ILovePets editorial review of cutest photo &amp; story. Winners will be notified via the email address provided.</p>
              <p><strong>Privacy:</strong> Your email address is never displayed publicly on the contest gallery and is used solely for contest updates and winner notification.</p>
            </div>
            <button
              type="button"
              onClick={() => setShowRulesModal(false)}
              className="mt-5 w-full rounded-lg bg-[#D91E2A] py-2.5 text-sm font-bold text-white hover:bg-[#b81722]"
            >
              Got It
            </button>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default PetContest;
