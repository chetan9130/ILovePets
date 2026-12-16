import { useState } from "react";
import { Helmet } from "react-helmet-async";
import axios from "../../lib/axios";

const AdminAddVet = () => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    mobile: "",
    experience: "",
  });

  const handleChange = (e: any) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const addVet = async () => {
    if (!form.name || !form.email || !form.mobile || !form.experience) {
      alert("Please fill in all fields.");
      return;
    }

    try {
      const data = new FormData();
      data.append("name", form.name);
      data.append("email", form.email);
      data.append("mobile", form.mobile);
      data.append("experience", form.experience);
      data.append("status", "active"); // auto-active as added by admin

      // Post vet details to MongoDB
      await axios.post("/vets", data);

      alert("✅ Vet added to MongoDB successfully!");
      setForm({ name: "", email: "", mobile: "", experience: "" });
    } catch (err: any) {
      console.error(err);
      alert("❌ Failed to add Vet: " + (err.response?.data?.error || err.message));
    }
  };

  return (
    <div className="p-6 max-w-xl mx-auto bg-white shadow rounded-xl">
      <Helmet>
        <title>Add Veterinarian | Admin Tools | ILovePets</title>
      </Helmet>
      <h2 className="text-2xl font-bold mb-4">Add Vet</h2>

      <div className="space-y-3 mb-4">
        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-1">Full Name</label>
          <input
            name="name"
            placeholder="e.g. John Doe"
            value={form.name}
            onChange={handleChange}
            className="w-full p-2 border rounded"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-1">Email</label>
          <input
            name="email"
            type="email"
            placeholder="vet@example.com"
            value={form.email}
            onChange={handleChange}
            className="w-full p-2 border rounded"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-1">Mobile</label>
          <input
            name="mobile"
            placeholder="e.g. 9876543210"
            value={form.mobile}
            onChange={handleChange}
            className="w-full p-2 border rounded"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-1">Experience (Years)</label>
          <input
            name="experience"
            type="number"
            placeholder="e.g. 5"
            value={form.experience}
            onChange={handleChange}
            className="w-full p-2 border rounded"
          />
        </div>
      </div>

      <button
        onClick={addVet}
        className="w-full bg-blue-600 text-white py-2 rounded font-bold hover:bg-blue-700 transition"
      >
        Add Vet to MongoDB
      </button>
    </div>
  );
};

export default AdminAddVet;
