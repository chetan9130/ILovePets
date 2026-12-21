import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { ArrowRight, Heart, ShoppingBag, Stethoscope, PawPrint } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

type PageKey = "about" | "privacy" | "terms";

const LAST_UPDATED = "December 2026";

const POLICIES: Record<Exclude<PageKey, "about">, { title: string; intro: string; sections: { h: string; p: string }[] }> = {
  privacy: {
    title: "Privacy Policy",
    intro: "Your trust matters to us. This policy explains what information ILovePets collects, why we collect it, and the choices you have.",
    sections: [
      { h: "Information we collect", p: "Account details you provide (name, email, phone number), pet profiles you create, order and appointment history, and the delivery address you enter at checkout. We also collect basic technical data such as device and browser type to keep the service secure and reliable." },
      { h: "How we use it", p: "To create and manage your account, process orders and payments, schedule vet consultations, show adoption and breeding listings, send order and appointment updates, and improve our services. We never sell your personal information." },
      { h: "Sharing", p: "We share only what is needed with the partners who fulfil your request — sellers, delivery partners, veterinarians and our payment processor (Razorpay). Payment card details are handled by the payment processor and are never stored on our servers." },
      { h: "Notifications", p: "With your permission we send push notifications and emails about orders, appointments and account activity. You can turn these off at any time in your browser or account settings." },
      { h: "Your choices", p: "You can view and update your profile at any time, and you can ask us to delete your account and associated data by contacting support." },
      { h: "Contact", p: "Questions about this policy? Reach our team at amishbuiltbuildings@gmail.com, call +1 (812) 595-4033 (Mon – Fri: 8:00 AM – 6:00 PM EST), or use the Contact page." },
    ],
  },
  terms: {
    title: "Terms of Service",
    intro: "These terms govern your use of ILovePets. By creating an account or placing an order you agree to them.",
    sections: [
      { h: "Your account", p: "You are responsible for keeping your login details secure and for activity on your account. Information you provide must be accurate and up to date." },
      { h: "Orders & payments", p: "Prices are shown in US Dollars ($) and include applicable taxes unless stated otherwise. An order is confirmed once payment succeeds. Product availability depends on seller stock." },
      { h: "Returns & refunds", p: "Eligible items can be returned from My Orders within the return window shown on the order. Refunds are issued to the original payment method once the return is approved." },
      { h: "Adoption & breeding listings", p: "Listings are created by pet owners and sellers. Please meet pets and verify health and vaccination records before completing any adoption or breeding arrangement. ILovePets is not party to agreements between users." },
      { h: "Veterinary consultations", p: "Online consultations offer professional guidance but are not a substitute for in-person emergency care. In an emergency, contact your nearest veterinary clinic immediately." },
      { h: "Acceptable use", p: "Do not misuse the platform, post misleading listings, or attempt to access other users' data. We may suspend accounts that break these terms." },
      { h: "Contact", p: "For questions about these terms, contact amishbuiltbuildings@gmail.com or call +1 (812) 595-4033." },
    ],
  },
};

const About = () => (
  <>
    <section
      className="relative flex min-h-[300px] items-center bg-cream bg-cover px-[5%] py-10"
      style={{ backgroundImage: "url(/brand/promo-3.webp)", backgroundPosition: "80% 50%" }}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-[#fff9eff2] via-[#fff9efcc] to-transparent" />
      <div className="relative max-w-xl">
        <span className="ilp-badge">ABOUT ILOVEPETS</span>
        <h1 className="ilp-display mt-3 text-[44px] text-ink md:text-[64px]">
          A kinder world <span className="text-brand-600">for pets.</span>
        </h1>
        <p className="mt-3 text-lg font-semibold">
          We bring everyday pet supplies, adoption, breeding matches and trusted vets together in one place.
        </p>
      </div>
    </section>

    <section className="mx-auto grid max-w-6xl gap-4 px-4 py-12 md:grid-cols-3">
      {[
        { Icon: ShoppingBag, t: "Shop", d: "Food, toys, grooming and health essentials from trusted brands, delivered to your door." },
        { Icon: Heart, t: "Adopt", d: "Real pets, real second chances. Meet loving companions listed by owners and shelters near you." },
        { Icon: Stethoscope, t: "Care", d: "Book clinic visits or video consultations with verified veterinarians, plus grooming services." },
      ].map(({ Icon, t, d }) => (
        <div key={t} className="ilp-panel p-6">
          <Icon className="h-9 w-9 text-brand-600" strokeWidth={2.2} />
          <h2 className="mt-3 font-display text-2xl font-bold">{t}</h2>
          <p className="mt-1.5 text-[15px] text-[#515151]">{d}</p>
        </div>
      ))}
    </section>

    <section className="mx-auto mb-14 max-w-6xl px-4">
      <div className="ilp-panel flex flex-col items-start justify-between gap-4 bg-brand-50 p-8 md:flex-row md:items-center">
        <div>
          <h2 className="font-display text-3xl font-bold">Pets make life better. We make it easier.</h2>
          <p className="mt-1 text-[#515151]">Start shopping or meet the pets waiting for a home.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/store" className="ilp-btn">Shop All Products <ArrowRight size={18} /></Link>
          <Link to="/adoption-marketplace" className="ilp-btn-outline">Meet the Pets <PawPrint size={18} className="text-brand-600" /></Link>
        </div>
      </div>
    </section>
  </>
);

const Policy = ({ page }: { page: Exclude<PageKey, "about"> }) => {
  const doc = POLICIES[page];
  return (
    <article className="mx-auto max-w-3xl px-4 pb-16 pt-6">
      <nav className="text-sm text-[#666]" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-brand-600">Home</Link> / <span>{doc.title}</span>
      </nav>
      <h1 className="ilp-display mt-4 text-[40px] text-ink md:text-[52px]">{doc.title}</h1>
      <p className="mt-1 text-sm text-[#666]">Last updated: {LAST_UPDATED}</p>
      <p className="mt-5 text-[17px] leading-relaxed">{doc.intro}</p>
      <div className="mt-8 space-y-6">
        {doc.sections.map((s) => (
          <section key={s.h} className="ilp-panel p-6">
            <h2 className="font-display text-2xl font-bold">{s.h}</h2>
            <p className="mt-2 leading-relaxed text-[#454545]">{s.p}</p>
          </section>
        ))}
      </div>
    </article>
  );
};

const InfoPage = ({ page }: { page: PageKey }) => {
  const title = page === "about" ? "About Us" : POLICIES[page].title;
  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Helmet>
        <title>{title} | ILovePets</title>
      </Helmet>
      <Header />
      <main className="mx-auto w-full max-w-[1680px] flex-grow bg-white pt-[84px] md:pt-[88px]">
        {page === "about" ? <About /> : <Policy page={page} />}
      </main>
      <Footer />
    </div>
  );
};

export default InfoPage;
