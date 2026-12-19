const { createSupabaseModel } = require("../lib/supabaseModel");

module.exports = createSupabaseModel("Seller", "sellers", {
  columns: { email: "email" },
});
