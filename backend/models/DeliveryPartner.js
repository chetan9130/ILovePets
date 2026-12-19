const { createSupabaseModel } = require("../lib/supabaseModel");

module.exports = createSupabaseModel("DeliveryPartner", "delivery_partners", {
  columns: { email: "email" },
});
