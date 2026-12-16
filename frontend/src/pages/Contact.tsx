import { useState } from "react";
import { Helmet } from "react-helmet-async";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  Send,
  MessageSquare,
  HelpCircle,
  CheckCircle2,
  ChevronDown
} from "lucide-react";

const FAQ_ITEMS = [
  {
    question: "How does the ILovePets AI Matchmaker work?",
    answer: "Our AI Matchmaker evaluates pet profiles using specific biological parameters. It cross-references species, opposite genders, identical breeds, vaccination records, and proximity to compute an accurate compatibility score (e.g. 98% Match). You can browse the top picks in the Fast Match dashboard or swipe manually in the swiper."
  },
  {
    question: "Are the veterinarians listed on your platform certified?",
    answer: "Yes, absolutely. Every veterinarian and veterinary clinic undergoes a strict validation process before listing services on ILovePets. We verify medical licenses, registration credentials, and clinic certifications to ensure premium care for your pets."
  },
  {
    question: "How do I adopt a pet from the Marketplace?",
    answer: "Browse our Adoption Marketplace, filter by your preferred breed and location, and review the pet profiles. Once you find a pet, you can click 'Adopt Pet' to submit an application. The owner will receive your details, and you can chat to coordinate a meeting and complete adoption agreements."
  },
  {
    question: "What geographical areas do you deliver pet products to?",
    answer: "We currently deliver pet products and food supplies across major cities in India, with express delivery options in Pune, Mumbai, Bangalore, and Delhi NCR. Delivery status can be tracked directly from the 'Orders' tab in your profile dashboard."
  }
];

const Contact = () => {
  const { toast } = useToast();
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "Support & Help",
    message: ""
  });
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const toggleFaq = (index: number) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Simulate API request
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSuccess(true);
      
      // Store submission log in localStorage for simulation
      const inquiries = JSON.parse(localStorage.getItem("oscpets_inquiries") || "[]");
      inquiries.push({
        id: `inq-${Date.now()}`,
        ...form,
        date: new Date().toLocaleString()
      });
      localStorage.setItem("oscpets_inquiries", JSON.stringify(inquiries));

      toast({
        title: "Message Sent!",
        description: "Thank you for contacting ILovePets. We will get back to you shortly.",
      });
    }, 1500);
  };

  const handleResetForm = () => {
    setForm({
      name: "",
      email: "",
      subject: "Support & Help",
      message: ""
    });
    setIsSuccess(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-tr from-sky-50 via-white to-blue-50/50 text-slate-800 flex flex-col font-sans">
      <Helmet>
        <title>Contact Us | Support & Help | ILovePets</title>
      </Helmet>
      <Header />

      <main className="flex-grow pt-28 pb-16 px-4 md:px-8 max-w-7xl mx-auto w-full flex flex-col gap-10">
        
        {/* Hero Section */}
        <section className="text-center space-y-4 max-w-3xl mx-auto relative py-6">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-sky-200/30 rounded-full blur-3xl pointer-events-none" />
          
          <Badge className="bg-sky-100 hover:bg-sky-100 text-sky-600 border-none font-bold py-1 px-3.5 rounded-full inline-flex items-center gap-1">
            <MessageSquare size={12} className="fill-sky-100" /> Help & Support Center
          </Badge>
          
          <h1 className="text-3xl md:text-4xl lg:text-5xl font-black font-sora text-slate-900 tracking-tight leading-tight">
            We'd Love to <span className="text-sky-500">Hear From You</span>
          </h1>
          
          <p className="text-slate-500 text-sm md:text-base leading-relaxed">
            Have questions about product orders, pet breeding, or veterinary bookings? Get in touch with the ILovePets support team. We're here to help you.
          </p>
        </section>

        {/* Contact Info Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Card 1: Support Email */}
          <Card className="rounded-xl border border-sky-100/80 shadow-md bg-white/90 backdrop-blur-md overflow-hidden hover:translate-y-[-4px] hover:shadow-lg transition-all duration-300">
            <CardContent className="p-6 flex flex-col items-center text-center space-y-3.5">
              <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-500 flex items-center justify-center shadow-sm">
                <Mail size={22} />
              </div>
              <div className="space-y-1">
                <h3 className="font-extrabold text-slate-800 text-sm font-sora">Email Support</h3>
                <p className="text-xs text-slate-400 font-semibold">Available 24/7</p>
              </div>
              <a href="mailto:hello@ilovepets.com" className="text-xs font-bold text-sky-500 hover:text-sky-600 transition">
                hello@ilovepets.com
              </a>
            </CardContent>
          </Card>

          {/* Card 2: Contact Number */}
          <Card className="rounded-xl border border-sky-100/80 shadow-md bg-white/90 backdrop-blur-md overflow-hidden hover:translate-y-[-4px] hover:shadow-lg transition-all duration-300">
            <CardContent className="p-6 flex flex-col items-center text-center space-y-3.5">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-500 flex items-center justify-center shadow-sm">
                <Phone size={22} />
              </div>
              <div className="space-y-1">
                <h3 className="font-extrabold text-slate-800 text-sm font-sora">Call / WhatsApp</h3>
                <p className="text-xs text-slate-400 font-semibold">Mon - Sat, 9 AM - 6 PM</p>
              </div>
              <a href="tel:+919876543210" className="text-xs font-bold text-slate-700 hover:text-sky-500 transition">
                +91 98765 43210
              </a>
            </CardContent>
          </Card>

          {/* Card 3: Location */}
          <Card className="rounded-xl border border-sky-100/80 shadow-md bg-white/90 backdrop-blur-md overflow-hidden hover:translate-y-[-4px] hover:shadow-lg transition-all duration-300">
            <CardContent className="p-6 flex flex-col items-center text-center space-y-3.5">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center shadow-sm">
                <MapPin size={22} />
              </div>
              <div className="space-y-1">
                <h3 className="font-extrabold text-slate-800 text-sm font-sora">Pune Headquarters</h3>
                <p className="text-xs text-slate-400 font-semibold">Baner Road, Pune</p>
              </div>
              <span className="text-[11px] font-bold text-slate-500 leading-normal">
                Maharashtra, India
              </span>
            </CardContent>
          </Card>

          {/* Card 4: Working Hours */}
          <Card className="rounded-xl border border-sky-100/80 shadow-md bg-white/90 backdrop-blur-md overflow-hidden hover:translate-y-[-4px] hover:shadow-lg transition-all duration-300">
            <CardContent className="p-6 flex flex-col items-center text-center space-y-3.5">
              <div className="w-12 h-12 rounded-2xl bg-violet-50 text-violet-500 flex items-center justify-center shadow-sm">
                <Clock size={22} />
              </div>
              <div className="space-y-1">
                <h3 className="font-extrabold text-slate-800 text-sm font-sora">Business Hours</h3>
                <p className="text-xs text-slate-400 font-semibold">Support operations</p>
              </div>
              <span className="text-xs font-bold text-slate-700">
                9:00 AM - 6:00 PM IST
              </span>
            </CardContent>
          </Card>
        </section>

        {/* Form and Map/FAQ grid */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT COLUMN: Contact Form (col-span-7) */}
          <div className="lg:col-span-7">
            <Card className="rounded-xl border border-sky-100 shadow-xl overflow-hidden bg-white/90 backdrop-blur-md">
              <CardContent className="p-8">
                {!isSuccess ? (
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="space-y-1">
                      <h2 className="text-xl font-extrabold text-slate-800 font-sora">Send Us a Message</h2>
                      <p className="text-xs text-slate-400 font-semibold">We will respond within 12-24 business hours.</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Your Name</label>
                        <Input
                          name="name"
                          placeholder="Chetan..."
                          value={form.name}
                          onChange={handleChange}
                          required
                          className="border-sky-100"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Your Email</label>
                        <Input
                          type="email"
                          name="email"
                          placeholder="chetan@example.com..."
                          value={form.email}
                          onChange={handleChange}
                          required
                          className="border-sky-100"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Subject Inquiry</label>
                      <select
                        name="subject"
                        value={form.subject}
                        onChange={handleChange}
                        className="flex h-10 w-full rounded-md border border-sky-100 bg-background px-3 py-2 text-sm ring-offset-background outline-none text-slate-700 focus-visible:ring-1 focus-visible:ring-sky-400"
                      >
                        <option value="Support & Help">Support & Helpdesk</option>
                        <option value="Order Tracking">Pet Store Orders & Tracking</option>
                        <option value="Matchmaking">Pet Breeding Matchmaking</option>
                        <option value="Vet Consultations">Veterinary Consultation Support</option>
                        <option value="Partner Opportunities">Vendor / Seller Partnerships</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Message</label>
                      <Textarea
                        name="message"
                        placeholder="Write your questions, order IDs, or pet inquiries here..."
                        className="h-32 border-sky-100"
                        value={form.message}
                        onChange={handleChange}
                        required
                      />
                    </div>

                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-xs uppercase tracking-widest py-3 rounded-xl shadow-lg shadow-sky-500/10 transition flex items-center justify-center gap-2"
                    >
                      <Send size={13} /> {isSubmitting ? "Sending Inquiry..." : "Submit Message"}
                    </Button>
                  </form>
                ) : (
                  // Success State
                  <div className="py-12 flex flex-col items-center justify-center text-center space-y-4 animate-fade-in">
                    <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center shadow-md">
                      <CheckCircle2 size={36} className="animate-pulse" />
                    </div>
                    <div className="space-y-2">
                      <h3 className="text-xl font-extrabold text-slate-800 font-sora">Message Sent Successfully!</h3>
                      <p className="text-xs text-slate-500 max-w-sm leading-relaxed">
                        Hi {form.name}, your inquiry regarding <strong>{form.subject}</strong> has been logged. Our pet assistant team will contact you at <strong>{form.email}</strong> shortly.
                      </p>
                    </div>
                    <Button
                      onClick={handleResetForm}
                      variant="outline"
                      className="border-sky-200 text-sky-600 hover:bg-sky-50 rounded-full font-bold px-6 py-2 shadow-sm text-xs mt-4"
                    >
                      Send Another Message
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* RIGHT COLUMN: Location Map & FAQs (col-span-5) */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Headquarters map card */}
            <Card className="rounded-xl border border-sky-100 shadow-md bg-white/90 backdrop-blur-md overflow-hidden">
              <div className="relative h-44 bg-sky-50 flex items-center justify-center text-sky-500">
                {/* Decorative map elements */}
                <div className="absolute inset-0 bg-[radial-gradient(#ED0027_1px,transparent_1px)] [background-size:16px_16px] opacity-25" />
                <div className="absolute w-24 h-24 rounded-full bg-sky-500/10 blur-xl animate-pulse" />
                
                <div className="relative text-center flex flex-col items-center space-y-2">
                  <div className="p-3 bg-white rounded-full text-sky-500 shadow-md">
                    <MapPin size={24} className="fill-sky-100" />
                  </div>
                  <span className="text-xs font-black text-[#141414] uppercase tracking-widest font-mono">Pune, MH, India</span>
                </div>
              </div>
              <CardContent className="p-5 space-y-2 text-xs">
                <div className="font-extrabold text-slate-800">ILovePets India Private Limited</div>
                <p className="text-slate-500 leading-relaxed font-semibold">
                  Unit 402, Supreme Headquarters, Baner Road, Baner, Pune, Maharashtra 411045
                </p>
                <div className="pt-1.5 flex justify-between items-center text-[10px] text-sky-600 font-bold">
                  <span>Corporate Identity No: U74999PN2026PTC212345</span>
                  <a href="https://maps.google.com" target="_blank" rel="noopener noreferrer" className="hover:underline">
                    Get Directions &gt;
                  </a>
                </div>
              </CardContent>
            </Card>

            {/* FAQs Accordion */}
            <Card className="rounded-xl border border-sky-100 shadow-md bg-white/90 backdrop-blur-md p-6">
              <div className="flex items-center gap-2 mb-4 pb-2 border-b border-slate-100">
                <HelpCircle className="text-sky-500" size={16} />
                <h3 className="font-extrabold text-slate-800 text-sm font-sora">Frequently Asked Questions</h3>
              </div>

              <div className="space-y-3">
                {FAQ_ITEMS.map((item, idx) => {
                  const isOpen = openFaqIndex === idx;
                  return (
                    <div key={idx} className="border-b border-slate-100 pb-2.5 last:border-none last:pb-0">
                      <button
                        onClick={() => toggleFaq(idx)}
                        className="w-full flex justify-between items-center text-left text-xs font-extrabold text-slate-750 hover:text-sky-500 transition py-1"
                      >
                        <span className="pr-4">{item.question}</span>
                        <ChevronDown size={14} className={`text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                      </button>
                      
                      {isOpen && (
                        <p className="text-[11px] leading-relaxed text-slate-500 font-semibold pt-1.5 animate-fade-in whitespace-pre-wrap">
                          {item.answer}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>

          </div>
        </section>

      </main>

      <Footer />
    </div>
  );
};

export default Contact;
