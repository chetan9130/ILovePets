const { createSupabaseModel } = require("../lib/supabaseModel");

module.exports = createSupabaseModel("Return", "returns", {
  columns: {
    order_id: "orderId",
    user_id: "userId",
    vendor_id: "vendorId",
    status: "status",
  },
  refs: {
    orderId: "Order",
    userId: "User",
    vendorId: "Vendor",
    "pickup.deliveryPartner": "DeliveryPartner",
  },
});
