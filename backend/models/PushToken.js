const { createSupabaseModel } = require("../lib/supabaseModel");

module.exports = createSupabaseModel("PushToken", "push_tokens", {
  columns: {
    user_id: "userId",
    token: "token",
  },
});
