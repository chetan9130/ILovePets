import { Bot, Heart, ShoppingBag, Stethoscope, Scissors, Shield, GraduationCap, Users, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const Features = () => {
  const services = [
    {
      icon: <Bot className="w-6 h-6 text-blue-600" />,
      iconBg: "bg-blue-50",
      title: "AI Pet Assistant",
      description: "Get instant answers, breed recommendations & pet advice.",
      link: "/chat"
    },
    {
      icon: <Heart className="w-6 h-6 text-rose-500" />,
      iconBg: "bg-rose-50",
      title: "Pet Adoption & Marketplace",
      description: "Adopt or buy pets from verified breeders and shelters.",
      link: "/adoption-marketplace"
    },
    {
      icon: <ShoppingBag className="w-6 h-6 text-green-600" />,
      iconBg: "bg-green-50",
      title: "Pet Products Store",
      description: "Shop premium food, toys, accessories & health essentials.",
      link: "/store"
    },
    {
      icon: <Stethoscope className="w-6 h-6 text-purple-600" />,
      iconBg: "bg-purple-50",
      title: "Veterinary Appointments",
      description: "Book online consultations with certified vets.",
      link: "/vets"
    },
    {
      icon: <Scissors className="w-6 h-6 text-amber-500" />,
      iconBg: "bg-amber-50",
      title: "Grooming Services",
      description: "Professional grooming & hygiene care for all breeds.",
      link: "/grooming-vet"
    },
    {
      icon: <Shield className="w-6 h-6 text-sky-500" />,
      iconBg: "bg-sky-50",
      title: "Vaccination & Health Records",
      description: "Keep digital health records & get timely reminders.",
      link: "/userprofile"
    },
    {
      icon: <GraduationCap className="w-6 h-6 text-orange-500" />,
      iconBg: "bg-orange-50",
      title: "Pet Training",
      description: "Connect with expert trainers for behavior & skill development.",
      link: "#"
    },
    {
      icon: <Users className="w-6 h-6 text-pink-500" />,
      iconBg: "bg-pink-50",
      title: "Pet Community",
      description: "Join a loving community of pet parents & share experiences.",
      link: "https://chat.whatsapp.com/invite-link"
    }
  ];

  return (
    <section id="features" className="py-20 bg-[#FAFBFD]">
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        
        {/* Section Label, Title & Subtitle */}
        <div className="text-center mb-16 space-y-4">
          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-xs font-bold text-[#ED0027] shadow-sm">
            <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 14c-1.8 0-3.3 1.1-3.8 2.6-.4 1.1.2 2.3 1.2 2.8.8.4 1.7.6 2.6.6s1.8-.2 2.6-.6c1-.5 1.6-1.7 1.2-2.8-.5-1.5-2-2.6-3.8-2.6z" />
              <circle cx="7.5" cy="11.5" r="2" />
              <circle cx="10.5" cy="8.5" r="2" />
              <circle cx="13.5" cy="8.5" r="2" />
              <circle cx="16.5" cy="11.5" r="2" />
            </svg>
            <span>Our Services</span>
          </div>
          
          <h2 className="text-3xl md:text-4xl font-extrabold text-[#141414] tracking-tight">
            Everything Your Pet Needs, <span className="text-[#ED0027]">All in One Place</span>
          </h2>
          
          <p className="text-[#475569] text-base font-semibold max-w-2xl mx-auto leading-relaxed">
            Discover intelligent pet care services designed to simplify every step of your pet parenting journey.
          </p>
        </div>

        {/* Services Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {services.map((service, index) => {
            const isExternal = service.link.startsWith("http") || service.link === "#";
            const CardWrapper = isExternal ? 'a' : Link;
            const linkProps = isExternal 
              ? { href: service.link, target: service.link.startsWith("http") ? "_blank" : undefined, rel: "noopener noreferrer" } 
              : { to: service.link };

            return (
              <CardWrapper
                key={index}
                {...(linkProps as any)}
                className="group bg-white rounded-3xl border border-gray-100 p-6 flex flex-col justify-between h-[210px] shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 cursor-pointer relative"
              >
                <div>
                  {/* Icon Circle */}
                  <div className={`w-12 h-12 rounded-full ${service.iconBg} flex items-center justify-center mb-4 shrink-0`}>
                    {service.icon}
                  </div>
                  
                  {/* Title & Description */}
                  <h3 className="text-[17px] font-black text-[#141414] group-hover:text-[#ED0027] transition-colors mb-2 leading-snug">
                    {service.title}
                  </h3>
                  <p className="text-[#64748B] text-[13px] leading-relaxed font-bold font-sans">
                    {service.description}
                  </p>
                </div>

                {/* Arrow Icon at bottom right */}
                <div className="absolute bottom-5 right-5 text-gray-300 group-hover:text-[#ED0027] group-hover:translate-x-0.5 transition-all">
                  <ArrowRight size={18} />
                </div>
              </CardWrapper>
            );
          })}
        </div>

      </div>
    </section>
  );
};

export default Features;
