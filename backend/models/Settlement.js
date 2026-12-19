const { createSupabaseModel } = require("../lib/supabaseModel");

module.exports = createSupabaseModel("Settlement", "settlements", {
  columns: {
    provider_id: "providerId",
    status: "status",
    currency: "currency",
    amount: (d) => Number(d.amount || 0),
  },
  defaults: { currency: "USD" },
});
