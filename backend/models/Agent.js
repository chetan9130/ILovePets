const { createSupabaseModel } = require("../lib/supabaseModel");

module.exports = createSupabaseModel("Agent", "agents", {
  columns: { email: "email" },
});
