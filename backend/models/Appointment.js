const { createSupabaseModel } = require("../lib/supabaseModel");

module.exports = createSupabaseModel("Appointment", "appointments", {
  columns: {
    user_id: "userId",
    vet_id: "vetId",
    status: "status",
    date: "date",
  },
  refs: {
    userId: "User",
    vetId: "Vet",
  },
});
