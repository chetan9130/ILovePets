const { createSupabaseModel } = require("../lib/supabaseModel");

module.exports = createSupabaseModel("CommissionConfig", "commission_configs", {
  columns: { service_type: "serviceType" },
});
