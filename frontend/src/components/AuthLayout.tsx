import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Heart, Truck, BadgeCheck } from "lucide-react";

/* Branded split layout for sign-in / sign-up screens.
   Large screens: brand panel on the left (copy on cream, photo shown clearly below), form on the right.
   Small screens: form only (the form card shows the logo itself). */
const AuthLayout = ({ children }: { children: ReactNode }) => (
  <div className="flex min-h-screen bg-canvas font-sans">
    <aside className="sticky top-0 hidden h-screen w-[42%] max-w-[720px] flex-col bg-cream lg:flex">
      <div className="px-10 pt-9 xl:px-14 xl:pt-12">
        <Link to="/" className="block w-[210px] xl:w-[240px]" aria-label="I Love Pets home">
          <img src="/brand/logo.webp" alt="I Love Pets" className="h-auto w-full object-contain" />
        </Link>
        <h2 className="ilp-display mt-8 font-sans text-[44px] text-ink xl:text-[56px]">
          Shop Everything
          <br />
          <span className="text-brand-600">Pets Love ♡</span>
        </h2>
        <p className="mt-3 text-lg font-semibold">Adopt your new best friend. Shop everything they need.</p>
        <ul className="mt-5 space-y-2.5 text-[15px] font-semibold">
          {[
            { Icon: Truck, t: "Fast delivery to your doorstep" },
            { Icon: BadgeCheck, t: "Trusted brands & verified vets" },
            { Icon: Heart, t: "A brighter tomorrow through adoption" },
          ].map(({ Icon, t }) => (
            <li key={t} className="flex items-center gap-2.5">
              <Icon className="h-6 w-6 shrink-0 text-brand-600" strokeWidth={2.4} /> {t}
            </li>
          ))}
        </ul>
      </div>

      {/* Photo: shown un-washed; only a soft cream fade at its top edge blends it into the panel */}
      <div className="relative mt-6 min-h-0 flex-1 overflow-hidden">
        <img
          src="/brand/hero.webp"
          alt="Golden retriever and kitten relaxing on a sofa"
          className="absolute inset-0 h-full w-full object-cover object-[58%_40%]"
        />
        <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-cream to-transparent" />
        <p className="absolute bottom-5 left-10 rounded-full bg-white/85 px-4 py-1.5 font-serif text-base italic text-ink backdrop-blur-sm xl:left-14">
          For the love of pets <span className="text-brand-600">♡</span>
        </p>
      </div>
    </aside>

    <main className="relative flex flex-1 flex-col items-center justify-center px-4 pb-8 pt-16">
      <Link to="/" className="absolute left-4 top-4 flex items-center gap-1.5 text-sm font-semibold text-[#515151] hover:text-brand-600 lg:left-8 lg:top-6">
        <ArrowLeft size={16} /> Back to shop
      </Link>
      {children}
    </main>
  </div>
);

export default AuthLayout;
