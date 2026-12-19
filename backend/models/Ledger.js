const { createSupabaseModel } = require("../lib/supabaseModel");

module.exports = createSupabaseModel("Ledger", "ledgers", {
  columns: {
    provider_id: "providerId",
    entry_type: "entryType",
  },
});
