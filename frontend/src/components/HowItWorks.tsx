import { Sparkles, MessageSquare, Star, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const HowItWorks = () => {
  return (
    <section id="how-it-works" className="py-20 bg-white relative">
      <div className="max-w-7xl mx-auto px-4 md:px-8">

        {/* Section Header */}
        <div className="text-center mb-20 space-y-4">
          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FFF1F2] border border-blue-100 text-xs font-bold text-[#ED0027] shadow-sm">
            <span className="text-[#ED0027]">⚡</span>
            <span>How It Works</span>
          </div>

          <h2 className="text-3xl md:text-4xl font-extrabold text-[#141414] tracking-tight leading-tight">
            From Discovery to Adoption, <br />
            We've <span className="text-[#ED0027]">Simplified Everything.</span>
          </h2>

          <p className="text-[#64748B] text-base font-semibold max-w-3xl mx-auto leading-relaxed">
            Finding your perfect companion should be exciting—not complicated. ILovePets combines AI, verified breeders, veterinarians, and trusted services into one seamless experience.
          </p>
        </div>

        {/* Steps Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 relative mb-24">

          {/* CURVED DOTED LINES WITH ARROWS BETWEEN CARDS (Desktop only) */}
          <div className="hidden lg:block absolute inset-x-[12%] top-[225px] h-[80px] pointer-events-none z-0">
            {/* SVG Connecting Dotted Paths */}
            <svg className="w-full h-full" viewBox="0 0 1100 80" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M 120 40 Q 240 5, 360 40" stroke="#FFC5CB" strokeWidth="2.5" strokeDasharray="6 6" strokeLinecap="round" />
              <path d="M 480 40 Q 600 75, 720 40" stroke="#FFC5CB" strokeWidth="2.5" strokeDasharray="6 6" strokeLinecap="round" />
              <path d="M 840 40 Q 960 5, 1080 40" stroke="#FFC5CB" strokeWidth="2.5" strokeDasharray="6 6" strokeLinecap="round" />

              {/* Circle & Arrow 1 (Midpoint of first curve: x=240, y=22.5) */}
              <circle cx="240" cy="22.5" r="14" fill="white" stroke="#FFC5CB" strokeWidth="1" />
              <path d="M 238 17.5 L 243 22.5 L 238 27.5" stroke="#ED0027" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />

              {/* Circle & Arrow 2 (Midpoint of second curve: x=600, y=57.5) */}
              <circle cx="600" cy="57.5" r="14" fill="white" stroke="#FFC5CB" strokeWidth="1" />
              <path d="M 598 52.5 L 603 57.5 L 598 62.5" stroke="#ED0027" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />

              {/* Circle & Arrow 3 (Midpoint of third curve: x=960, y=22.5) */}
              <circle cx="960" cy="22.5" r="14" fill="white" stroke="#FFC5CB" strokeWidth="1" />
              <path d="M 958 17.5 L 963 22.5 L 958 27.5" stroke="#ED0027" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </svg>
          </div>

          {/* STEP 1 */}
          <div className="flex flex-col items-center relative group z-10">
            {/* Step Number Circle */}
            <div className="absolute -top-4 -left-2 w-9 h-9 rounded-full bg-[#ED0027] text-white flex items-center justify-center text-sm font-black shadow-md z-20">
              1
            </div>

            {/* Step Title & Details */}
            <div className="space-y-2 text-center mb-6 max-w-[240px]">
              <h3 className="text-[17px] font-black text-[#141414]">Chat with AI</h3>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FFF1F2] text-[#ED0027] text-[10px] font-extrabold uppercase tracking-wider">
                AI Powered
              </span>
              <p className="text-[#64748B] text-xs leading-relaxed font-bold mt-1">
                Describe your lifestyle and preferences. Our AI recommends the perfect pet for your family.
              </p>
            </div>

            {/* Mockup Card */}
            <div className="w-full max-w-[240px] h-[190px] bg-white rounded-3xl border border-gray-100 p-4 shadow-sm hover:shadow-md transition-shadow relative flex flex-col justify-between overflow-hidden">
              <div className="space-y-3">
                {/* AI Chat Header */}
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-[#FFF1F2] flex items-center justify-center text-xs font-black text-[#ED0027]">
                    AI
                  </div>
                  <div className="space-y-1">
                    <div className="h-2 w-16 bg-[#E2E8F0] rounded-full" />
                    <div className="h-1.5 w-10 bg-[#E2E8F0] rounded-full" />
                  </div>
                </div>
                {/* Chat Lines Mockup */}
                <div className="bg-[#F8FAFC] rounded-2xl p-2.5 space-y-2 border border-gray-50 max-w-[85%]">
                  <div className="h-2 w-full bg-[#E2E8F0] rounded-full" />
                  <div className="h-2 w-4/5 bg-[#E2E8F0] rounded-full" />
                  <div className="h-2 w-3/5 bg-[#E2E8F0] rounded-full" />
                </div>
              </div>

              {/* Bottom Paw Icon Button */}
              <div className="flex items-center justify-between border-t border-gray-50 pt-2 mt-2">
                <div className="h-2.5 w-20 bg-slate-100 rounded-full" />
                <div className="w-8 h-8 rounded-full bg-[#ED0027] flex items-center justify-center text-white shadow-sm shrink-0">
                  <svg className="w-4.5 h-4.5 fill-current" viewBox="0 0 24 24">
                    <path d="M12 14c-1.8 0-3.3 1.1-3.8 2.6-.4 1.1.2 2.3 1.2 2.8.8.4 1.7.6 2.6.6s1.8-.2 2.6-.6c1-.5 1.6-1.7 1.2-2.8-.5-1.5-2-2.6-3.8-2.6z" />
                    <circle cx="7.5" cy="11.5" r="1.5" />
                    <circle cx="10.5" cy="8.5" r="1.5" />
                    <circle cx="13.5" cy="8.5" r="1.5" />
                    <circle cx="16.5" cy="11.5" r="1.5" />
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* STEP 2 */}
          <div className="flex flex-col items-center relative group z-10">
            {/* Step Number Circle */}
            <div className="absolute -top-4 -left-2 w-9 h-9 rounded-full bg-[#ED0027] text-white flex items-center justify-center text-sm font-black shadow-md z-20">
              2
            </div>

            {/* Step Title & Details */}
            <div className="space-y-2 text-center mb-6 max-w-[240px]">
              <h3 className="text-[17px] font-black text-[#141414]">Discover Pets</h3>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FFF1F2] text-rose-500 text-[10px] font-extrabold uppercase tracking-wider">
                Verified Sellers
              </span>
              <p className="text-[#64748B] text-xs leading-relaxed font-bold mt-1">
                Browse healthy pets from certified breeders and trusted shelters with complete health information.
              </p>
            </div>

            {/* Mockup Card */}
            <div className="w-full max-w-[240px] h-[190px] bg-white rounded-3xl border border-gray-100 p-4 shadow-sm hover:shadow-md transition-shadow relative flex flex-col justify-between overflow-hidden">
              {/* Search Bar Input Representation */}
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search pets..."
                  disabled
                  className="w-full pl-3 pr-8 py-2 rounded-xl border border-gray-250 bg-white text-[10px] font-bold outline-none cursor-default"
                />
                <button className="absolute right-1 top-1 bottom-1 w-6 bg-[#ED0027] text-white rounded-lg flex items-center justify-center text-[9px] hover:opacity-95 shadow-sm">
                  🔍
                </button>
              </div>

              {/* Grid of Pet columns */}
              <div className="grid grid-cols-3 gap-2.5 pt-2">
                <div className="text-center relative">
                  <div className="relative inline-block">
                    <img src="/lovable-uploads/Dog.png" className="w-9 h-9 rounded-full object-cover border border-gray-150 shadow-sm" alt="Dog" />
                    <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-green-500 text-white flex items-center justify-center text-[7px] font-bold shrink-0 border border-white">✓</span>
                  </div>
                  <span className="text-[8px] font-extrabold text-[#141414] mt-1 block">Bruno</span>
                </div>

                <div className="text-center relative">
                  <div className="relative inline-block">
                    <img src="/lovable-uploads/Cat.jpg" className="w-9 h-9 rounded-full object-cover border border-gray-150 shadow-sm" alt="Cat" />
                    <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-green-500 text-white flex items-center justify-center text-[7px] font-bold shrink-0 border border-white">✓</span>
                  </div>
                  <span className="text-[8px] font-extrabold text-[#141414] mt-1 block">Luna</span>
                </div>

                <div className="text-center relative">
                  <div className="relative inline-block">
                    <div className="w-9 h-9 rounded-full bg-blue-50 flex items-center justify-center border border-gray-150 text-[10px] shadow-sm">🐰</div>
                    <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-green-500 text-white flex items-center justify-center text-[7px] font-bold shrink-0 border border-white">✓</span>
                  </div>
                  <span className="text-[8px] font-extrabold text-[#141414] mt-1 block">Coco</span>
                </div>
              </div>

              <div className="h-2 w-2/3 bg-slate-50 rounded-full mt-2" />
            </div>
          </div>

          {/* STEP 3 */}
          <div className="flex flex-col items-center relative group z-10">
            {/* Step Number Circle */}
            <div className="absolute -top-4 -left-2 w-9 h-9 rounded-full bg-[#ED0027] text-white flex items-center justify-center text-sm font-black shadow-md z-20">
              3
            </div>

            {/* Step Title & Details */}
            <div className="space-y-2 text-center mb-6 max-w-[240px]">
              <h3 className="text-[17px] font-black text-[#141414]">Meet & Connect</h3>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-green-50 text-green-600 text-[10px] font-extrabold uppercase tracking-wider">
                Book Instantly
              </span>
              <p className="text-[#64748B] text-xs leading-relaxed font-bold mt-1">
                Schedule appointments, talk to breeders, consult veterinarians and ask questions before adopting.
              </p>
            </div>

            {/* Mockup Card */}
            <div className="w-full max-w-[240px] h-[190px] bg-white rounded-3xl border border-gray-100 p-4 shadow-sm hover:shadow-md transition-shadow relative flex flex-col justify-between overflow-hidden">

              {/* Calendar Days Sheet */}
              <div className="space-y-1.5">
                <div className="grid grid-cols-7 gap-1 text-[8px] font-extrabold text-gray-400 text-center border-b border-gray-100 pb-1">
                  <span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span>
                </div>
                <div className="grid grid-cols-7 gap-1 text-[8px] font-black text-gray-700 text-center">
                  <span>1</span><span>2</span><span>3</span><span className="bg-[#ED0027] text-white rounded-full p-0.5 flex items-center justify-center shrink-0">4</span><span>5</span><span>6</span><span>7</span>
                </div>
              </div>

              {/* Overlapping doctor profile card */}
              <div className="bg-white rounded-2xl border border-gray-100 p-2 flex items-center gap-2 mt-2 shadow-sm relative">
                <div className="relative shrink-0">
                  <img
                    className="w-8 h-8 rounded-full object-cover"
                    src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=100"
                    alt="Doctor Khanna"
                  />
                  <div className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-green-500 border border-white" />
                </div>

                <div className="min-w-0 flex-grow text-left">
                  <p className="text-[10px] font-black text-[#141414] leading-none">Dr. Khanna</p>
                  <p className="text-[9px] text-[#ED0027] font-extrabold mt-0.5">Vet Consultant</p>
                </div>

                <div className="w-6 h-6 rounded-full bg-green-50 flex items-center justify-center text-green-500 hover:bg-green-100 transition-colors">
                  💬
                </div>
              </div>
            </div>
          </div>

          {/* STEP 4 */}
          <div className="flex flex-col items-center relative group z-10">
            {/* Step Number Circle */}
            <div className="absolute -top-4 -left-2 w-9 h-9 rounded-full bg-[#ED0027] text-white flex items-center justify-center text-sm font-black shadow-md z-20">
              4
            </div>

            {/* Step Title & Details */}
            <div className="space-y-2 text-center mb-6 max-w-[240px]">
              <h3 className="text-[17px] font-black text-[#141414]">Welcome Home</h3>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-600 text-[10px] font-extrabold uppercase tracking-wider">
                Lifetime Support
              </span>
              <p className="text-[#64748B] text-xs leading-relaxed font-bold mt-1">
                Complete adoption securely and continue caring for your pet with training, grooming, healthcare and AI assistance.
              </p>
            </div>

            {/* Mockup Card */}
            <div className="w-full max-w-[240px] h-[190px] bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-md transition-shadow relative">

              {/* Confetti watermarks */}
              <div className="absolute inset-0 pointer-events-none z-10">
                <span className="absolute top-2 left-3 text-xs">🎉</span>
                <span className="absolute top-4 right-3 text-xs">💖</span>
                <span className="absolute bottom-3 left-4 text-xs">✨</span>
              </div>

              <img
                src="https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&q=80&w=400"
                alt="Family hugging dog"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

        </div>

        {/* BOTTOM CALL TO ACTION BANNER */}
        <div className="relative rounded-xl bg-gradient-to-r from-[#FF5F70] via-[#F72D43] to-[#ED0027] text-white p-8 md:p-12 overflow-hidden shadow-xl shadow-blue-500/10 flex flex-col md:flex-row items-center justify-between gap-8 mt-12">

          {/* Peaking puppy dog from bottom-left */}
          <div className="absolute bottom-[-10px] left-8 w-[150px] md:w-[170px] shrink-0 hidden md:block">
            <img
              src="/lovable-uploads/doggy.png"
              alt="Peeking puppy"
              className="w-full h-auto object-contain transform translate-y-2 dark:brightness-110"
            />
          </div>

          {/* Spacer to shift text right on desktop */}
          <div className="w-[140px] shrink-0 hidden md:block" />

          {/* Banner Text Content */}
          <div className="flex-grow space-y-4 text-center md:text-left max-w-xl">
            <h3 className="text-2xl md:text-3xl font-black leading-tight">
              Ready to Meet Your Perfect Companion?
            </h3>
            <p className="text-white/90 text-sm font-bold">
              Join thousands of happy pet parents using India's smartest AI-powered pet ecosystem.
            </p>

            {/* Banner Buttons */}
            <div className="flex flex-wrap justify-center md:justify-start gap-4 pt-2">
              <Link
                to="/store"
                className="bg-white hover:bg-slate-50 text-[#ED0027] font-extrabold text-sm px-6 py-3.5 rounded-full shadow-sm hover:shadow transition-colors flex items-center gap-1.5"
              >
                <svg className="w-4.5 h-4.5 fill-current" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 14c-1.8 0-3.3 1.1-3.8 2.6-.4 1.1.2 2.3 1.2 2.8.8.4 1.7.6 2.6.6s1.8-.2 2.6-.6c1-.5 1.6-1.7 1.2-2.8-.5-1.5-2-2.6-3.8-2.6z" />
                  <circle cx="7.5" cy="11.5" r="1.5" />
                  <circle cx="10.5" cy="8.5" r="1.5" />
                  <circle cx="13.5" cy="8.5" r="1.5" />
                  <circle cx="16.5" cy="11.5" r="1.5" />
                </svg>
                Find Your Perfect Pet
              </Link>
              <Link
                to="/chat"
                className="border-2 border-white hover:bg-white/10 text-white font-extrabold text-sm px-6 py-3.5 rounded-full transition-all flex items-center gap-2"
              >
                <MessageSquare size={16} /> Talk to AI Assistant
              </Link>
            </div>
          </div>

          {/* Banner Social Proof */}
          <div className="shrink-0 flex flex-col items-center md:items-end gap-2 border-t md:border-t-0 md:border-l border-white/25 pt-6 md:pt-0 md:pl-8">
            <div className="flex -space-x-2">
              <img
                className="w-8 h-8 rounded-full border-2 border-[#F72D43] object-cover"
                src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=100"
                alt="User P"
              />
              <img
                className="w-8 h-8 rounded-full border-2 border-[#F72D43] object-cover"
                src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=100"
                alt="User Q"
              />
              <img
                className="w-8 h-8 rounded-full border-2 border-[#F72D43] object-cover"
                src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=100"
                alt="User R"
              />
            </div>

            <div className="flex items-center gap-1 text-yellow-350">
              <Star size={13} className="fill-current" />
              <Star size={13} className="fill-current" />
              <Star size={13} className="fill-current" />
              <Star size={13} className="fill-current" />
              <Star size={13} className="fill-current" />
            </div>
            <p className="text-[11px] text-white/80 font-bold tracking-wide text-center md:text-right">
              4.9/5 Rating <br />
              10,000+ Happy Families
            </p>
          </div>

        </div>

      </div>
    </section>
  );
};

export default HowItWorks;
