import { useState } from 'react';
import axios from '../../lib/axios';
import { Helmet } from 'react-helmet-async';
import { toast } from 'sonner';

const AddSeller = () => {
  const [seller, setSeller] = useState({ name: "", email: "", mobile: "", password: "", storeName: "" });
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!seller.name || !seller.email) {
      toast.error("Please fill in required fields.");
      return;
    }

    try {
      setLoading(true);
      await axios.post('/api/admin/add-seller', seller);
      toast.success("Seller / Vendor added successfully!");
      setSeller({ name: "", email: "", mobile: "", password: "", storeName: "" });
    } catch (err: any) {
      toast.error(err.response?.data?.error || err.message || "Failed to add seller");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-xl mx-auto bg-white dark:bg-gray-800 shadow-md rounded-2xl border border-gray-100 dark:border-gray-700 my-10">
      <Helmet>
        <title>Add Seller / Vendor | Admin Tools | ILovePets</title>
      </Helmet>
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Add Vendor / Seller</h2>
      
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1">Full Name *</label>
          <input
            required
            placeholder="John Doe"
            value={seller.name}
            onChange={(e) => setSeller({ ...seller, name: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1">Email Address *</label>
          <input
            required
            type="email"
            placeholder="vendor@example.com"
            value={seller.email}
            onChange={(e) => setSeller({ ...seller, email: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1">Mobile Number</label>
          <input
            placeholder="+91 9876543210"
            value={seller.mobile}
            onChange={(e) => setSeller({ ...seller, mobile: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1">Store / Business Name</label>
          <input
            placeholder="Paws & Care Store"
            value={seller.storeName}
            onChange={(e) => setSeller({ ...seller, storeName: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-600 dark:text-gray-300 mb-1">Password</label>
          <input
            type="password"
            placeholder="••••••••"
            value={seller.password}
            onChange={(e) => setSeller({ ...seller, password: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full mt-4 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all disabled:opacity-50"
        >
          {loading ? "Adding..." : "Add Vendor"}
        </button>
      </form>
    </div>
  );
};

export default AddSeller;
