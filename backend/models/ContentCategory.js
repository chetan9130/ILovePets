const { createSupabaseModel } = require("../lib/supabaseModel");

module.exports = createSupabaseModel("ContentCategory", "content_categories", {
  columns: {
    slug: "slug",
    name: "name",
    species: "species",
    content_type: "contentType",
    display_order: (d) => Number(d.displayOrder || 0),
    article_count: (d) => Number(d.articleCount || 0),
    cover_image: "coverImage",
  },
  defaults: {
    species: "general",
    contentType: "article",
    displayOrder: 0,
    articleCount: 0,
    coverImage: "",
  },
});
