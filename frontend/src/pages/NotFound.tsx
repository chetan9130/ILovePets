import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { ArrowRight, PawPrint } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Helmet>
        <title>404 - Page Not Found | ILovePets</title>
      </Helmet>
      <Header />
      <main className="flex flex-grow items-center justify-center px-4 pb-16 pt-28">
        <div className="ilp-panel grid max-w-4xl overflow-hidden md:grid-cols-2">
          <img src="/brand/promo-2.webp" alt="Puppy peeking out of a box" className="h-56 w-full object-cover object-right md:h-full" />
          <div className="flex flex-col justify-center p-8">
            <span className="ilp-badge w-fit">ERROR 404</span>
            <h1 className="ilp-display mt-3 text-5xl text-ink">
              Ruh-roh! <span className="text-brand-600">Lost the scent.</span>
            </h1>
            <p className="mt-3 text-[16px] text-[#515151]">
              We sniffed everywhere but couldn't find <b className="break-all text-ink">{location.pathname}</b>. Let's get you back on the trail.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/" className="ilp-btn">
                Back to Home <ArrowRight size={18} />
              </Link>
              <Link to="/store" className="ilp-btn-outline">
                Shop the Store <PawPrint size={18} className="text-brand-600" />
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default NotFound;
