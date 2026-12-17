import { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { useNavigate } from "react-router-dom";
import axios from "../../lib/axios";
import { API_URL } from "@/lib/utils";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const VetsOnly = () => {
  const [vets, setVets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    setLoading(true);
    axios
      .get("/vets")
      .then((res) => {
        // Map MongoDB fields to display fields
        const list = res.data.map((vet: any) => ({
          id: vet._id,
          name: vet.name,
          specialization: vet.specialties?.[0] || "General Veterinary Care",
          location: "In-Clinic / Telehealth",
          fee: vet.fee || 500, // standard consultation fee
          image: vet.photo ? `${API_URL}/${vet.photo}` : "/placeholder.svg",
        }));
        setVets(list);
      })
      .catch((err) => {
        console.error("Failed to load vets", err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col font-sans">
      <Helmet>
        <title>Find a Vet | Veterinary Doctors | ILovePets</title>
      </Helmet>
      <Header />
      
      <main className="flex-grow pt-24 sm:pt-28 pb-12 sm:pb-16 px-3 sm:px-6 max-w-7xl mx-auto w-full">
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-center mb-6 sm:mb-8 text-blue-700 dark:text-blue-400 font-sora">
          Book Veterinary Doctor
        </h1>

        {loading && (
          <p className="text-center text-gray-500 py-12">Loading veterinarians...</p>
        )}

        {!loading && vets.length === 0 && (
          <p className="text-center text-gray-500 py-12">No active veterinarians found.</p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {vets.map((vet) => (
            <div
              key={vet.id}
              className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-sm hover:shadow-xl transition-all p-4 sm:p-5 flex flex-col justify-between"
            >
              <div>
                <img
                  src={vet.image}
                  alt={vet.name}
                  className="w-full h-44 sm:h-48 object-cover rounded-xl border border-gray-100 dark:border-gray-800"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "/placeholder.svg";
                  }}
                />

                <h2 className="text-lg sm:text-xl font-bold mt-4 font-sora text-gray-900 dark:text-white">Dr. {vet.name.replace(/^Dr\.?\s*/i, "")}</h2>
                <p className="text-xs sm:text-sm text-blue-600 dark:text-blue-400 font-semibold uppercase tracking-wider mt-1">
                  {vet.specialization}
                </p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                  {vet.location}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
                <span className="text-green-600 dark:text-green-400 font-bold text-base sm:text-lg">
                  ${vet.fee}
                </span>

                <button
                  onClick={() => navigate(`/book/${vet.id}`)}
                  className="bg-blue-600 text-white px-3.5 sm:px-4 py-2 rounded-xl hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-700 font-bold transition text-xs shadow-sm shadow-blue-500/20 cursor-pointer"
                >
                  Book Appointment
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default VetsOnly;
