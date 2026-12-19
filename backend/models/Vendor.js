const { createSupabaseModel } = require("../lib/supabaseModel");

module.exports = createSupabaseModel("Vendor", "vendors", {
  columns: {
    email: "email",
    name: "name",
    shop_name: "shopName",
    status: "status",
  },
  defaults: { currency: "USD" },
});
