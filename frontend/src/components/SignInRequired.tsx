import { Link } from "react-router-dom";
import { Lock } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

/* Branded full-page prompt for screens that need a signed-in user. */
const SignInRequired = ({ title, message }: { title: string; message: string }) => (
  <div className="flex min-h-screen flex-col bg-canvas">
    <Header />
    <main className="flex flex-grow items-center justify-center px-4 pb-16 pt-28">
      <div className="ilp-panel w-full max-w-md p-8 text-center">
        <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <Lock size={26} />
        </span>
        <h1 className="font-display text-3xl font-bold text-ink">{title}</h1>
        <p className="mt-2 text-[15px] text-[#515151]">{message}</p>
        <div className="mt-6 flex flex-col gap-2">
          <Link to="/login" className="ilp-btn w-full">Sign In</Link>
          <Link to="/register" className="ilp-btn-outline w-full">Create an Account</Link>
        </div>
      </div>
    </main>
    <Footer />
  </div>
);

export default SignInRequired;
