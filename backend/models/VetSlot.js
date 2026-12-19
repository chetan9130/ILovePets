const { createSupabaseModel } = require("../lib/supabaseModel");

module.exports = createSupabaseModel("VetSlot", "vet_slots", {
  columns: {
    vet_id: "vetId",
    date: "date",
  },
  refs: { vetId: "Vet" },
});
