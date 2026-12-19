const { createSupabaseModel } = require("../lib/supabaseModel");

module.exports = createSupabaseModel("ProviderPaymentAccount", "provider_payment_accounts", {
  columns: { provider_id: "providerId" },
});
