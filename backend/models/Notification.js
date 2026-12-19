const { createSupabaseModel } = require("../lib/supabaseModel");

module.exports = createSupabaseModel("Notification", "notifications", {
  columns: {
    recipient_id: "recipientId",
    recipient_role: "recipientRole",
    is_read: (d) => Boolean(d.isRead),
  },
  defaults: { isRead: false },
});
