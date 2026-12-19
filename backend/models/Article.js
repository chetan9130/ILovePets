const { createSupabaseModel } = require("../lib/supabaseModel");

module.exports = createSupabaseModel("Article", "articles", {
  columns: {
    slug: "slug",
    title: "title",
    category_slug: "categorySlug",
    category_name: "categoryName",
    species: "species",
    content_type: "contentType",
    status: "status",
    featured: (d) => Boolean(d.featured),
    is_hub_page: (d) => Boolean(d.isHubPage),
    views: (d) => Number(d.views || 0),
    published_at: "publishedAt",
  },
  defaults: {
    status: "published",
    featured: false,
    isHubPage: false,
    views: 0,
    tags: [],
    secondaryCategories: [],
    galleryImages: [],
    tableOfContents: [],
    authorName: "ILovePets Editorial Team",
  },
});
