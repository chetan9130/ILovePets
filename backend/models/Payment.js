const { createSupabaseModel } = require("../lib/supabaseModel");

module.exports = createSupabaseModel("Payment", "payments", {
  columns: {
    user_id: "userId",
    order_id: "orderId",
    status: "status",
    currency: "currency",
    amount: (d) => Number(d.amount || 0),
  },
  defaults: { currency: "USD" },
  refs: { userId: "User", orderId: "Order" },
});
