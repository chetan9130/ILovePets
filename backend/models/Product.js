const { createSupabaseModel } = require("../lib/supabaseModel");

module.exports = createSupabaseModel("Product", "products", {
  columns: {
    vendor_id: "vendorId",
    name: "name",
    category: "category",
    price: (d) => Number(d.price || 0),
    stock: (d) => Number(d.stock || 0),
    is_active: (d) => d.isActive !== false,
    image_url: "imageUrl",
  },
  defaults: {
    isActive: true,
    reviews: [],
    images: [],
    imageUrl: "",
  },
  refs: { vendorId: "Vendor" },
  beforeSave(doc) {
    if (Array.isArray(doc.images) && doc.images.length > 0 && doc.images[0]?.url) {
      doc.imageUrl = doc.images[0].url;
    } else if (!doc.imageUrl) {
      doc.imageUrl = "";
    }
  },
});
