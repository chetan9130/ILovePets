const { createSupabaseModel } = require("../lib/supabaseModel");

module.exports = createSupabaseModel("Admin", "admins", {
  columns: { email: "email" },
});
