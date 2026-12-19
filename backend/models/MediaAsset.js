const { createSupabaseModel } = require("../lib/supabaseModel");

module.exports = createSupabaseModel("MediaAsset", "media_assets", {
  columns: {
    sha256: "sha256",
    original_url: "originalUrl",
    cloudinary_url: "cloudinaryUrl",
    cloudinary_public_id: "cloudinaryPublicId",
    wp_media_id: (d) => (d.wpMediaId ? Number(d.wpMediaId) : null),
  },
  defaults: {
    aliasUrls: [],
    alt: "",
    caption: "",
    mime: "image/jpeg",
    bytes: 0,
  },
});
