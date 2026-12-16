import { Sparkles, Check, Calendar, MessageSquare, Star } from "lucide-react";
import { Link } from "react-router-dom";

const IndiaFlag = () => (
  <svg className="w-5 h-3.5 rounded-[1px] shadow-sm border border-gray-100 shrink-0" viewBox="0 0 900 600" xmlns="http://www.w3.org/2000/svg">
    <rect width="900" height="200" fill="#FF9933" />
    <rect y="200" width="900" height="200" fill="#FFFFFF" />
    <rect y="400" width="900" height="200" fill="#128807" />
    <circle cx="450" cy="300" r="70" fill="#000080" />
    <circle cx="450" cy="300" r="50" fill="#FFFFFF" />
    <circle cx="450" cy="300" r="15" fill="#000080" />
  </svg>
);

const Hero = () => {
  return (
    <div className="relative bg-gradient-to-b from-[#FFF1F2] to-[#FFE8EA] pt-28 pb-16 overflow-hidden">
      
      {/* Dashed line curves in background */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none -z-10 opacity-60" viewBox="0 0 1440 800" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M 150 180 Q 450 60, 750 200 T 1150 400" stroke="#F3E3E5" strokeWidth="2.5" strokeDasharray="8 8" />
        <path d="M 800 200 C 950 250, 1050 150, 1250 250" stroke="#F3E3E5" strokeWidth="2" strokeDasharray="6 6" />
      </svg>

      {/* Decorative background paw prints */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-15">
        {/* Paw Print 1 */}
        <svg className="absolute top-[12%] left-[4%] w-16 h-16 text-[#ED0027] fill-current animate-paw-1" viewBox="0 0 24 24">
          <path d="M12 14c-1.8 0-3.3 1.1-3.8 2.6-.4 1.1.2 2.3 1.2 2.8.8.4 1.7.6 2.6.6s1.8-.2 2.6-.6c1-.5 1.6-1.7 1.2-2.8-.5-1.5-2-2.6-3.8-2.6z" />
          <circle cx="7.5" cy="11.5" r="2" />
          <circle cx="10.5" cy="8.5" r="2" />
          <circle cx="13.5" cy="8.5" r="2" />
          <circle cx="16.5" cy="11.5" r="2" />
        </svg>
        {/* Paw Print 2 */}
        <svg className="absolute top-[48%] left-[45%] w-12 h-12 text-[#ED0027] fill-current animate-paw-2" viewBox="0 0 24 24">
          <path d="M12 14c-1.8 0-3.3 1.1-3.8 2.6-.4 1.1.2 2.3 1.2 2.8.8.4 1.7.6 2.6.6s1.8-.2 2.6-.6c1-.5 1.6-1.7 1.2-2.8-.5-1.5-2-2.6-3.8-2.6z" />
          <circle cx="7.5" cy="11.5" r="2" />
          <circle cx="10.5" cy="8.5" r="2" />
          <circle cx="13.5" cy="8.5" r="2" />
          <circle cx="16.5" cy="11.5" r="2" />
        </svg>
        {/* Paw Print 3 */}
        <svg className="absolute top-[25%] right-[22%] w-14 h-14 text-[#ED0027] fill-current animate-paw-3" viewBox="0 0 24 24">
          <path d="M12 14c-1.8 0-3.3 1.1-3.8 2.6-.4 1.1.2 2.3 1.2 2.8.8.4 1.7.6 2.6.6s1.8-.2 2.6-.6c1-.5 1.6-1.7 1.2-2.8-.5-1.5-2-2.6-3.8-2.6z" />
          <circle cx="7.5" cy="11.5" r="2" />
          <circle cx="10.5" cy="8.5" r="2" />
          <circle cx="13.5" cy="8.5" r="2" />
          <circle cx="16.5" cy="11.5" r="2" />
        </svg>
        {/* Paw Print 4 */}
        <svg className="absolute top-[68%] left-[8%] w-14 h-14 text-[#ED0027] fill-current animate-paw-2" viewBox="0 0 24 24">
          <path d="M12 14c-1.8 0-3.3 1.1-3.8 2.6-.4 1.1.2 2.3 1.2 2.8.8.4 1.7.6 2.6.6s1.8-.2 2.6-.6c1-.5 1.6-1.7 1.2-2.8-.5-1.5-2-2.6-3.8-2.6z" />
          <circle cx="7.5" cy="11.5" r="2" />
          <circle cx="10.5" cy="8.5" r="2" />
          <circle cx="13.5" cy="8.5" r="2" />
          <circle cx="16.5" cy="11.5" r="2" />
        </svg>
        {/* Paw Print 5 */}
        <svg className="absolute top-[75%] right-[6%] w-12 h-12 text-[#ED0027] fill-current animate-paw-3" viewBox="0 0 24 24">
          <path d="M12 14c-1.8 0-3.3 1.1-3.8 2.6-.4 1.1.2 2.3 1.2 2.8.8.4 1.7.6 2.6.6s1.8-.2 2.6-.6c1-.5 1.6-1.7 1.2-2.8-.5-1.5-2-2.6-3.8-2.6z" />
          <circle cx="7.5" cy="11.5" r="2" />
          <circle cx="10.5" cy="8.5" r="2" />
          <circle cx="13.5" cy="8.5" r="2" />
          <circle cx="16.5" cy="11.5" r="2" />
        </svg>
        {/* Paw Print 6 */}
        <svg className="absolute top-[18%] right-[40%] w-10 h-10 text-[#ED0027] fill-current animate-paw-1" viewBox="0 0 24 24">
          <path d="M12 14c-1.8 0-3.3 1.1-3.8 2.6-.4 1.1.2 2.3 1.2 2.8.8.4 1.7.6 2.6.6s1.8-.2 2.6-.6c1-.5 1.6-1.7 1.2-2.8-.5-1.5-2-2.6-3.8-2.6z" />
          <circle cx="7.5" cy="11.5" r="2" />
          <circle cx="10.5" cy="8.5" r="2" />
          <circle cx="13.5" cy="8.5" r="2" />
          <circle cx="16.5" cy="11.5" r="2" />
        </svg>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* LEFT COLUMN: Text and Actions */}
          <div className="lg:col-span-7 space-y-6 md:space-y-7 order-2 lg:order-1">
            
            {/* Sparkle Badge */}
            {/* <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FFE8EA] border border-[#FFC5CB]/60 text-xs font-black text-[#ED0027] shadow-sm animate-fade-in">
              <Sparkles size={14} className="text-[#ED0027]" />
              <span>India's First AI-Powered Pet Ecosystem</span>
            </div> */}

            {/* Headline */}
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-[#141414] leading-[1.1] tracking-tight relative">
              Every Pet Deserves <br />
              the <span className="text-[#ED0027]">Perfect Home.</span>
              
              {/* Little paw watermark next to Home */}
              <svg className="inline-block w-8 h-8 text-[#FFC5CB]/70 fill-current ml-2 align-bottom" viewBox="0 0 24 24">
                <path d="M12 14c-1.8 0-3.3 1.1-3.8 2.6-.4 1.1.2 2.3 1.2 2.8.8.4 1.7.6 2.6.6s1.8-.2 2.6-.6c1-.5 1.6-1.7 1.2-2.8-.5-1.5-2-2.6-3.8-2.6z" />
                <circle cx="7.5" cy="11.5" r="1.5" />
                <circle cx="10.5" cy="8.5" r="1.5" />
                <circle cx="13.5" cy="8.5" r="1.5" />
                <circle cx="16.5" cy="11.5" r="1.5" />
              </svg>
            </h1>

            {/* Subtitle */}
            <p className="text-[#475569] text-base sm:text-[17px] font-semibold max-w-xl leading-relaxed">
              AI helps you discover the right companion, connect with trusted professionals, and care for your pet with confidence.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap gap-4 pt-2">
              <Link
                to="/store"
                className="bg-[#ED0027] hover:bg-[#C8001F] text-white font-extrabold px-8 py-4 rounded-full shadow-lg shadow-blue-500/10 flex items-center gap-2 transition-all transform hover:scale-[1.01]"
              >
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 14c-1.8 0-3.3 1.1-3.8 2.6-.4 1.1.2 2.3 1.2 2.8.8.4 1.7.6 2.6.6s1.8-.2 2.6-.6c1-.5 1.6-1.7 1.2-2.8-.5-1.5-2-2.6-3.8-2.6z" />
                  <circle cx="7.5" cy="11.5" r="2" />
                  <circle cx="10.5" cy="8.5" r="2" />
                  <circle cx="13.5" cy="8.5" r="2" />
                  <circle cx="16.5" cy="11.5" r="2" />
                </svg>
                Find Your Perfect Pet
              </Link>

              <Link
                to="/chat"
                className="bg-white border-2 border-gray-150 hover:border-blue-200 text-[#ED0027] font-extrabold px-8 py-4 rounded-full shadow-sm hover:shadow-md flex items-center gap-2 transition-all transform hover:scale-[1.01]"
              >
                <MessageSquare size={18} className="text-[#FF5F70]" />
                Try AI Pet Assistant
              </Link>
            </div>

            {/* Horizontal Trust Tags Container */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-md p-4 sm:p-5 flex flex-wrap items-center justify-between gap-y-3 gap-x-2 max-w-2xl text-[13px] font-bold text-[#64748B]">
              <div className="flex items-center gap-1.5">
                <Sparkles size={14} className="text-[#ED0027]" />
                <span>AI Powered</span>
              </div>
              <div className="h-4 w-px bg-gray-100 hidden sm:inline" />
              <div className="flex items-center gap-1.5">
                <Check size={14} className="text-green-500 stroke-[3px]" />
                <span>Verified Sellers</span>
              </div>
              <div className="h-4 w-px bg-gray-100 hidden sm:inline" />
              <div className="flex items-center gap-1.5">
                <span className="text-blue-500 font-extrabold">🏆</span>
                <span>Certified Vets</span>
              </div>
              <div className="h-4 w-px bg-gray-100 hidden sm:inline" />
              <div className="flex items-center gap-1.5">
                <span className="text-blue-500">🔒</span>
                <span>Secure Marketplace</span>
              </div>
              <div className="h-4 w-px bg-gray-100 hidden sm:inline" />
              <div className="flex items-center gap-1.5">
                <Star size={14} className="text-yellow-500 fill-current" />
                <span>4.9/5 Rating</span>
              </div>
              <div className="h-4 w-px bg-gray-100 hidden sm:inline" />
              <div className="flex items-center gap-1.5">
                <IndiaFlag />
                <span>Built for India</span>
              </div>
            </div>

            {/* Social Proof Row */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <div className="flex -space-x-3">
                {/* <img
                  className="w-10 h-10 rounded-full border-2 border-white object-cover shadow-sm"
                  src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=100"
                  alt="User 1"
                />
                <img
                  className="w-10 h-10 rounded-full border-2 border-white object-cover shadow-sm"
                  src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=100"
                  alt="User 2"
                />
                <img
                  className="w-10 h-10 rounded-full border-2 border-white object-cover shadow-sm"
                  src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=100"
                  alt="User 3"
                />
                <img
                  className="w-10 h-10 rounded-full border-2 border-white object-cover shadow-sm"
                  src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=100"
                  alt="User 4"
                /> */}
              </div>
              {/* <div className="space-y-0.5 text-sm">
                <p className="font-extrabold text-[#141414]">10K+ Happy Pet Parents</p>
                <div className="flex items-center gap-2">
                  <div className="flex text-yellow-500 fill-current">
                    <Star size={14} className="fill-current" />
                    <Star size={14} className="fill-current" />
                    <Star size={14} className="fill-current" />
                    <Star size={14} className="fill-current" />
                    <Star size={14} className="fill-current" />
                  </div>
                  <span className="text-[#475569] font-bold text-xs">4.9/5 (2K+ Reviews)</span>
                </div>
              </div> */}
            </div>

          </div>

          {/* RIGHT COLUMN: Studio Image & Floating Badges */}
          <div className="lg:col-span-5 relative flex justify-center lg:justify-end mt-10 lg:mt-0 order-1 lg:order-2">
            
            <div className="relative z-10 w-full max-w-[420px] flex items-end">
              
              {/* Image Container with radial vignette mask to blend the corners away */}
              <div 
                className="w-full h-auto"
                style={{ 
                  // maskImage: 'radial-gradient(circle at center, black 65%, transparent 95%)',
                 // WebkitMaskImage: 'radial-gradient(circle at center, black 65%, transparent 95%)' 
                }}
              >
                <img
                  src="/lovable-uploads/heroimg.png"
                  alt="Woman with Golden Retriever, Rabbit, Cat, and Parrot"
                  className="w-full h-auto object-contain z-10"
                />
              </div>

              {/* Floating Badge 1: Verified Seller (Left side) */}
              {/* <div className="absolute top-[40%] -left-[10%] bg-white rounded-2xl border border-gray-150 shadow-md p-3 flex flex-col gap-1 z-20 w-[150px] animate-float">
                <div className="flex items-center gap-1">
                  <span className="text-yellow-500 text-xs">★</span>
                  <span className="text-[9px] text-gray-400 font-extrabold uppercase tracking-wider">Verified Seller</span>
                </div>
                 <div className="flex items-center gap-1">
                  <span className="text-xs font-black text-[#141414]">Trusted Breeder</span>
                  <span className="w-3.5 h-3.5 rounded-full bg-green-500 text-white flex items-center justify-center text-[7px] font-bold shrink-0">✓</span>
                </div> 
              </div> */}

              {/* Floating Badge 2: AI Match Score (Top right) */}
              {/* <div className="absolute top-[8%] -right-[8%] bg-white rounded-2xl border border-gray-100 shadow-md p-3.5 flex items-center gap-3 z-20 w-[150px] animate-float" style={{ animationDelay: '1.5s' }}>
                <div className="flex-grow min-w-0">
                  <div className="flex items-center gap-1 mb-1">
                    <Sparkles size={10} className="text-[#ED0027]" />
                    <span className="text-[9px] text-[#ED0027] font-black uppercase tracking-wider">AI Match Score</span>
                  </div>
                  <div className="text-2xl font-black text-[#141414] leading-none">96%</div>
                  <span className="text-[9px] text-green-500 font-bold block mt-1">Great Match!</span>
                </div>
                <div className="relative w-9 h-9 shrink-0 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="16" fill="none" stroke="#E2E8F0" strokeWidth="3" />
                    <circle cx="18" cy="18" r="16" fill="none" stroke="#ED0027" strokeWidth="3" strokeDasharray="100" strokeDashoffset="4" strokeLinecap="round" />
                  </svg>
                </div>
              </div>

              {/* Floating Badge 3: Health Status (Mid right) */}
              {/* <div className="absolute top-[35%] -right-[12%] bg-white rounded-2xl border border-gray-100 shadow-md p-4 space-y-2 z-20 w-[150px] animate-float" style={{ animationDelay: '0.8s' }}>
                <div className="flex items-center gap-1.5 border-b border-gray-50 pb-1.5 mb-1">
                  <span className="text-[#ED0027] text-xs">🩺</span>
                  <span className="text-[9px] text-gray-400 font-extrabold uppercase tracking-wider">Health Status</span>
                </div>
                <div className="space-y-1.5 text-xs font-bold text-[#141414]">
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full bg-green-50 text-green-500 flex items-center justify-center text-[9px] font-bold">✓</span>
                    <span>Vaccinated</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full bg-green-50 text-green-500 flex items-center justify-center text-[9px] font-bold">✓</span>
                    <span>Healthy</span>
                  </div>
                </div>
              </div> */}

              {/* Floating Badge 4: Vet Appointment (Bottom right) */}
              {/* <div className="absolute bottom-[10%] -right-[6%] bg-white rounded-2xl border border-gray-100 shadow-md p-3.5 flex items-center gap-3 z-20 w-[190px] animate-float" style={{ animationDelay: '2.2s' }}>
                <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center text-[#ED0027] shrink-0">
                  <Calendar size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-[12px] text-[#141414] font-black leading-tight">Vet Appointment</p>
                  <p className="text-[10px] text-gray-400 font-bold mt-0.5">Book in 2 mins</p>
                </div>
                <span className="text-gray-400 text-sm ml-auto font-bold">&gt;</span>
              </div> */}

            </div>

          </div>

        </div>
      </div>
    </div>
  );
};

export default Hero;
