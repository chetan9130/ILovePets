const { createSupabaseModel } = require("../lib/supabaseModel");

module.exports = createSupabaseModel("Order", "orders", {
  columns: {
    user_id: "userId",
    vendor_id: "vendorId",
    agent_id: "agentId",
    delivery_partner_id: "deliveryPartnerId",
    status: "status",
    payment_status: "paymentStatus",
    total_amount: (d) => Number(d.totalAmount || 0),
    tracking_number: "trackingNumber",
  },
  refs: {
    userId: "User",
    vendorId: "Vendor",
    agentId: "Agent",
    deliveryPartnerId: "DeliveryPartner",
  },
});
