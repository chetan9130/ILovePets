const { createSupabaseModel } = require("../lib/supabaseModel");

module.exports = createSupabaseModel("Vet", "vets", {
  columns: {
    email: "email",
    name: "name",
    status: "status",
  },
});
