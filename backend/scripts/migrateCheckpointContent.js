const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });

const mongoose = require("mongoose");
const ContentCategory = require("../models/ContentCategory");
const Article = require("../models/Article");
const MediaAsset = require("../models/MediaAsset");

const CHECKPOINT_DIR = path.resolve(__dirname, "../../ILovePets-Media-Checkpoint");
const RAW_DIR = path.join(CHECKPOINT_DIR, "raw");
const EXPORTS_DIR = path.join(CHECKPOINT_DIR, "exports");
const MONGO_URI = process.env.MONGO_URI || process.env.ATLAS_URI || "mongodb://127.0.0.1:27017/oscpets";

// WordPress utility / empty / test pages to exclude from editorial content
const EXCLUDED_PAGE_SLUGS = new Set([
  "this-is-a-test",
  "the-bomb",
  "store",
  "contact-us",
  "frontend-submission",
  "top-10",
  "hot",
  "trending",
  "popular",
]);

const DOG_BREED_SLUGS = new Set([
  "bernese-mountain-dog",
  "bulldog",
  "labradoodle",
  "great-dane",
  "border-collie",
  "beagle",
  "cane-corso",
  "boston-terrier",
  "shiba-inu",
  "pembroke-welsh-corgi",
  "shih-tzu",
  "pomsky",
  "dachshund",
  "dogo-argentino",
  "pug",
  "tibetan-mastiff",
  "rottweiler",
  "chihuahua",
  "pomeranian-dog",
  "golden-retriever",
  "american-pit-bull-terrier",
  "australian-shepherd",
  "french-bulldog",
  "german-shepherd-dog",
  "dog-breeds",
]);

const CAT_BREED_SLUGS = new Set([
  "persian-cats",
  "siamese-cat",
  "munchkin-cat",
  "cat-breeds",
]);

const DOG_ARTICLE_PAGE_SLUGS = new Set([
  "20-little-known-facts-about-pomeranians",
  "20-little-known-facts-about-german-shepherds",
]);

const CAT_ARTICLE_PAGE_SLUGS = new Set([
  "cat-names",
]);

const POLICY_PAGE_SLUGS = new Set([
  "scholarship",
  "dmca-policy",
  "privacy-policy",
  "terms-of-service",
]);

const CATEGORIES = [
  {
    slug: "dog-breeds",
    name: "Dog Breeds",
    description:
      "In-depth dog breed guides covering temperament, size, lifespan, grooming, training, and health tips to help you choose the right canine companion.",
    species: "dog",
    contentType: "breed-guide",
    icon: "dog",
    displayOrder: 1,
    seo: {
      title: "Dog Breeds Guide – Profiles, Temperament & Care | ILovePets",
      description:
        "Explore complete dog breed guides on ILovePets. Compare temperament, size, grooming, exercise needs, and health care for 24+ popular dog breeds.",
      keywords: ["dog breeds", "popular dog breeds", "dog breed guide", "puppy care", "dog temperament"],
      canonicalPath: "/breeds/dogs",
    },
  },
  {
    slug: "cat-breeds",
    name: "Cat Breeds",
    description:
      "Comprehensive cat breed profiles covering personality, coat grooming, health, and care tips for the world's most beloved feline breeds.",
    species: "cat",
    contentType: "breed-guide",
    icon: "cat",
    displayOrder: 2,
    seo: {
      title: "Cat Breeds Guide – Personalities, Grooming & Care | ILovePets",
      description:
        "Discover popular cat breeds with detailed guides on personality, coat care, lifespan, and family compatibility on ILovePets.",
      keywords: ["cat breeds", "best cat breeds", "cat breed guide", "persian cat", "siamese cat", "munchkin cat"],
      canonicalPath: "/breeds/cats",
    },
  },
  {
    slug: "dogs",
    name: "Dogs",
    description:
      "Inspiring dog rescue stories, surprising canine facts, adorable photo collections, and everyday care tips for dog lovers.",
    species: "dog",
    contentType: "article",
    icon: "heart",
    displayOrder: 3,
    wpCategoryId: 192,
    seo: {
      title: "Dog Stories, Facts & Care Articles | ILovePets",
      description:
        "Read heartwarming dog rescue stories, fun canine facts, and helpful dog care guides curated for dog parents on ILovePets.",
      keywords: ["dog stories", "dog facts", "dog rescue", "dog care", "dogs"],
      canonicalPath: "/category/dogs",
    },
  },
  {
    slug: "cats",
    name: "Cats",
    description:
      "Fun feline facts, cat behavior explainers, top cat names, and heartwarming adoption stories for cat lovers.",
    species: "cat",
    contentType: "article",
    icon: "sparkles",
    displayOrder: 4,
    wpCategoryId: 175,
    seo: {
      title: "Cat Stories, Facts, Names & Behavior Guides | ILovePets",
      description:
        "Explore entertaining cat facts, popular cat names, feline behavior insights, and touching shelter cat stories on ILovePets.",
      keywords: ["cat stories", "cat facts", "cat names", "cat behavior", "catnip", "cats"],
      canonicalPath: "/category/cats",
    },
  },
  {
    slug: "pet-rescue",
    name: "Pet Rescue & Stories",
    description:
      "True stories of courage, compassion, and second chances for dogs and cats rescued from hardship around the world.",
    species: "both",
    contentType: "article",
    icon: "shield-heart",
    displayOrder: 5,
    seo: {
      title: "Inspiring Pet Rescue Stories & Animal Heroes | ILovePets",
      description:
        "Read real-life pet rescue stories celebrating animal heroes, shelter adoptions, and communities coming together to save dogs and cats.",
      keywords: ["pet rescue stories", "animal rescue", "dog rescue", "cat rescue", "shelter pets"],
      canonicalPath: "/category/pet-rescue",
    },
  },
  {
    slug: "policies",
    name: "Community & Policies",
    description:
      "ILovePets scholarship information, DMCA copyright policy, privacy policy, and terms of service.",
    species: "general",
    contentType: "page",
    icon: "file-text",
    displayOrder: 6,
    seo: {
      title: "Community Programs & Legal Policies | ILovePets",
      description:
        "Learn about the ILovePets Scholarship program and review our Privacy Policy, Terms of Service, and DMCA Policy.",
      keywords: ["ilovepets scholarship", "dmca policy", "privacy policy", "terms of service"],
      canonicalPath: "/category/policies",
    },
  },
];

function decodeHtmlEntities(str) {
  if (!str) return "";
  return str
    .replace(/&#8217;|&#x2019;|&rsquo;/g, "'")
    .replace(/&#8216;|&#x2018;|&lsquo;/g, "'")
    .replace(/&#8220;|&#x201C;|&ldquo;/g, '"')
    .replace(/&#8221;|&#x201D;|&rdquo;/g, '"')
    .replace(/&#8211;|&#x2013;|&ndash;/g, "–")
    .replace(/&#8212;|&#x2014;|&mdash;/g, "—")
    .replace(/&#038;|&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

function stripTags(html) {
  return decodeHtmlEntities((html || "").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function slugifyHeading(text) {
  return (text || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 64);
}

function truncateClean(text, maxLen) {
  const clean = (text || "").replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > maxLen * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:\-\s]+$/, "") + "…";
}

function normalizeUrlKey(url) {
  if (!url) return "";
  return url
    .trim()
    .replace(/^http:\/\//i, "https://")
    .replace(/^https:\/\/ilovepets\.com/i, "https://www.ilovepets.com")
    .split("?")[0];
}

function stripWpSizeSuffix(url) {
  return normalizeUrlKey(url)
    .replace(/-\d+x\d+(\.[a-zA-Z0-9]+)$/, "$1")
    .replace(/-scaled(\.[a-zA-Z0-9]+)$/, "$1");
}

function classifyItem(item, wpType) {
  const slug = item.slug.toLowerCase();

  if (wpType === "page") {
    if (DOG_BREED_SLUGS.has(slug)) {
      return {
        categorySlug: "dog-breeds",
        categoryName: "Dog Breeds",
        secondaryCategories: ["dogs"],
        species: "dog",
        contentType: "breed-guide",
        isHubPage: slug === "dog-breeds",
        canonicalPath: `/breeds/dogs/${slug}`,
        schemaType: slug === "dog-breeds" ? "CollectionPage" : "Article",
      };
    }
    if (CAT_BREED_SLUGS.has(slug)) {
      return {
        categorySlug: "cat-breeds",
        categoryName: "Cat Breeds",
        secondaryCategories: ["cats"],
        species: "cat",
        contentType: "breed-guide",
        isHubPage: slug === "cat-breeds",
        canonicalPath: `/breeds/cats/${slug}`,
        schemaType: slug === "cat-breeds" ? "CollectionPage" : "Article",
      };
    }
    if (DOG_ARTICLE_PAGE_SLUGS.has(slug)) {
      return {
        categorySlug: "dogs",
        categoryName: "Dogs",
        secondaryCategories: ["dog-breeds"],
        species: "dog",
        contentType: "article",
        isHubPage: false,
        canonicalPath: `/articles/${slug}`,
        schemaType: "Article",
      };
    }
    if (CAT_ARTICLE_PAGE_SLUGS.has(slug)) {
      return {
        categorySlug: "cats",
        categoryName: "Cats",
        secondaryCategories: ["cat-breeds"],
        species: "cat",
        contentType: "article",
        isHubPage: false,
        canonicalPath: `/articles/${slug}`,
        schemaType: "Article",
      };
    }
    if (POLICY_PAGE_SLUGS.has(slug)) {
      return {
        categorySlug: "policies",
        categoryName: "Community & Policies",
        secondaryCategories: [],
        species: "general",
        contentType: "page",
        isHubPage: false,
        canonicalPath: `/policies/${slug}`,
        schemaType: "WebPage",
      };
    }
  }

  // WordPress Posts
  const wpCats = item.categories || [];
  const hasCat = wpCats.includes(175);
  const hasDog = wpCats.includes(192);
  const titleLower = decodeHtmlEntities(item.title?.rendered || "").toLowerCase();
  const isRescue =
    /rescue|abandon|shelter|starv|ukraine|reunit|paralyzed|hero|saved/.test(titleLower) ||
    /rescue|abandon|shelter|ukraine/.test(slug);

  if (hasCat && hasDog) {
    return {
      categorySlug: "pet-rescue",
      categoryName: "Pet Rescue & Stories",
      secondaryCategories: ["dogs", "cats"],
      species: "both",
      contentType: "article",
      isHubPage: false,
      canonicalPath: `/articles/${slug}`,
      schemaType: "BlogPosting",
    };
  }
  if (hasCat) {
    return {
      categorySlug: "cats",
      categoryName: "Cats",
      secondaryCategories: isRescue ? ["pet-rescue"] : [],
      species: "cat",
      contentType: "article",
      isHubPage: false,
      canonicalPath: `/articles/${slug}`,
      schemaType: "BlogPosting",
    };
  }
  // Dogs (including 20-of-the-best-corgi-pictures which was Uncategorized [1] in WP)
  return {
    categorySlug: "dogs",
    categoryName: "Dogs",
    secondaryCategories: isRescue ? ["pet-rescue"] : [],
    species: "dog",
    contentType: "article",
    isHubPage: false,
    canonicalPath: `/articles/${slug}`,
    schemaType: "BlogPosting",
  };
}

function buildRouteMap(allItems) {
  const map = new Map();
  map.set("store", "/store");
  map.set("contact-us", "/contact");
  map.set("contact", "/contact");
  map.set("category/dogs", "/category/dogs");
  map.set("category/cats", "/category/cats");
  map.set("category/uncategorized", "/articles");

  for (const { item, wpType } of allItems) {
    const info = classifyItem(item, wpType);
    map.set(item.slug.toLowerCase(), info.canonicalPath);
  }
  return map;
}

function cleanAndRewriteHtml(rawHtml, title, mediaLookup, routeMap) {
  let html = rawHtml || "";

  // Remove scripts, styles, iframes with ads, WP comments
  html = html.replace(/<script[\s\S]*?<\/script>/gi, "");
  html = html.replace(/<style[\s\S]*?<\/style>/gi, "");
  html = html.replace(/<!--[\s\S]*?-->/g, "");
  // Remove WordPress shortcodes like [caption ...] or [nggallery ...]
  html = html.replace(/\[\/?[a-zA-Z0-9_-]+(?:\s[^\]]*)?\]/g, "");

  const galleryImages = [];
  const seenImages = new Set();

  // Fix <img> tags: promote data-src -> src, rewrite to Cloudinary URL, clean WP lazy attributes
  html = html.replace(/<img\b([^>]*)>/gi, (fullTag, attrs) => {
    const getAttr = (name) => {
      const m = attrs.match(new RegExp(`\\b${name}=["']([^"']*)["']`, "i"));
      return m ? m[1] : "";
    };

    const dataSrc = getAttr("data-src") || getAttr("data-lazy-src");
    const rawSrc = getAttr("src");
    let chosenSrc = dataSrc || rawSrc;

    // Skip blank placeholder pixels with no real source
    if (!chosenSrc || chosenSrc.includes("media-ace/includes/lazy-load/images/blank.png")) {
      return "";
    }

    const mapped = mediaLookup.resolveUrl(chosenSrc);
    const finalUrl = mapped ? mapped.cloudinaryUrl : chosenSrc;
    const altText =
      decodeHtmlEntities(getAttr("alt") || (mapped && mapped.alt) || title)
        .replace(/"/g, "&quot;")
        .trim();

    if (finalUrl && !seenImages.has(finalUrl)) {
      seenImages.add(finalUrl);
      galleryImages.push({ url: finalUrl, alt: altText || title });
    }

    return `<img src="${finalUrl}" alt="${altText}" loading="lazy" decoding="async" class="ilp-article-img" />`;
  });

  // Rewrite internal ilovepets.com links to new app routes
  html = html.replace(/href=["']https?:\/\/(?:www\.)?ilovepets\.com\/([^"'#?]*)([#?][^"']*)?["']/gi, (match, slugPath, suffix) => {
    const cleanPath = (slugPath || "").replace(/^\/+|\/+$/g, "").toLowerCase();
    if (!cleanPath) return `href="/"`;
    if (routeMap.has(cleanPath)) {
      return `href="${routeMap.get(cleanPath)}${suffix || ""}"`;
    }
    // Check last segment if nested
    const parts = cleanPath.split("/");
    const last = parts[parts.length - 1];
    if (routeMap.has(last)) {
      return `href="${routeMap.get(last)}${suffix || ""}"`;
    }
    return `href="/articles"`;
  });

  // Add IDs to h2 and h3 headings and build Table of Contents
  const tableOfContents = [];
  const usedIds = new Set();
  html = html.replace(/<(h[23])([^>]*)>([\s\S]*?)<\/\1>/gi, (match, tag, attrs, inner) => {
    const text = stripTags(inner);
    if (!text) return "";
    let id = slugifyHeading(text) || `section-${tableOfContents.length + 1}`;
    let counter = 2;
    while (usedIds.has(id)) {
      id = `${slugifyHeading(text)}-${counter++}`;
    }
    usedIds.add(id);
    const level = Number(tag[1]);
    tableOfContents.push({ id, text, level });
    const cleanedAttrs = attrs.replace(/\bid=["'][^"']*["']/gi, "").trim();
    return `<${tag} id="${id}"${cleanedAttrs ? " " + cleanedAttrs : ""}>${inner}</${tag}>`;
  });

  // Remove empty spacer divs/paragraphs like <div>&nbsp;</div>
  html = html.replace(/<(div|p)>\s*(?:&nbsp;|\u00a0)?\s*<\/\1>/gi, "");

  return { contentHtml: html.trim(), galleryImages, tableOfContents };
}

function buildKeywords(title, categorySlug, species, tags) {
  const set = new Set();
  const cleanTitle = title.replace(/\(.*?\)/g, "").trim();
  if (cleanTitle) set.add(cleanTitle.toLowerCase());
  if (categorySlug === "dog-breeds") {
    set.add(`${cleanTitle.toLowerCase()} breed`);
    set.add(`${cleanTitle.toLowerCase()} care`);
    set.add(`${cleanTitle.toLowerCase()} temperament`);
    set.add("dog breeds");
  } else if (categorySlug === "cat-breeds") {
    set.add(`${cleanTitle.toLowerCase()} breed`);
    set.add(`${cleanTitle.toLowerCase()} care`);
    set.add("cat breeds");
  } else if (species === "dog") {
    set.add("dogs");
    set.add("dog stories");
  } else if (species === "cat") {
    set.add("cats");
    set.add("cat stories");
  } else if (categorySlug === "pet-rescue") {
    set.add("pet rescue");
    set.add("animal rescue");
  }
  tags.forEach((t) => set.add(t));
  set.add("ilovepets");
  return Array.from(set).slice(0, 10);
}

function extractTags(title, slug, categorySlug, species) {
  const tags = new Set();
  if (species === "dog" || species === "both") tags.add("dogs");
  if (species === "cat" || species === "both") tags.add("cats");
  if (categorySlug === "dog-breeds" || categorySlug === "cat-breeds") tags.add("breed-guide");
  const combined = `${title} ${slug}`.toLowerCase();
  if (/rescue|shelter|abandon|starv|reunit|paralyzed|ukraine/.test(combined)) tags.add("rescue");
  if (/fact|little-known/.test(combined)) tags.add("facts");
  if (/hilarious|funny|dramatic|photobomb|catnip|picture/.test(combined)) tags.add("fun");
  if (/name/.test(combined)) tags.add("pet-names");
  if (/policy|terms|dmca/.test(combined)) tags.add("legal");
  if (/scholarship/.test(combined)) tags.add("scholarship");
  return Array.from(tags);
}

async function main() {
  console.log("Connecting to MongoDB...");
  await mongoose.connect(MONGO_URI);
  console.log("Connected to MongoDB.");

  // 1. Build Media Lookup from MongoDB MediaAsset + raw/media* JSON
  const dbMedia = await MediaAsset.find().lean();
  const byExactUrl = new Map();
  const byBaseUrl = new Map();
  const byWpId = new Map();

  for (const m of dbMedia) {
    const urls = [m.originalUrl, ...(m.aliasUrls || [])];
    for (const u of urls) {
      const norm = normalizeUrlKey(u);
      const base = stripWpSizeSuffix(u);
      if (norm) byExactUrl.set(norm, m);
      if (base && !byBaseUrl.has(base)) byBaseUrl.set(base, m);
    }
    if (m.wpMediaId) byWpId.set(m.wpMediaId, m);
  }

  // Also load raw/media* so we can resolve WP featured_media IDs even if not in checkpoint assets
  const wpMediaById = new Map();
  for (const mf of ["media", "media2", "media3", "media4", "media5", "media6", "media7"]) {
    const p = path.join(RAW_DIR, mf);
    if (!fs.existsSync(p)) continue;
    const arr = JSON.parse(fs.readFileSync(p, "utf8"));
    for (const item of arr) {
      wpMediaById.set(item.id, item);
    }
  }

  const mediaLookup = {
    resolveUrl(url) {
      const norm = normalizeUrlKey(url);
      if (byExactUrl.has(norm)) return byExactUrl.get(norm);
      const base = stripWpSizeSuffix(url);
      if (byBaseUrl.has(base)) return byBaseUrl.get(base);
      return null;
    },
    resolveWpMediaId(id) {
      if (!id) return null;
      if (byWpId.has(id)) {
        const m = byWpId.get(id);
        return {
          url: m.cloudinaryUrl,
          alt: m.alt || "",
          width: m.width || null,
          height: m.height || null,
          cloudinaryPublicId: m.cloudinaryPublicId || "",
        };
      }
      const raw = wpMediaById.get(id);
      if (raw && raw.source_url) {
        const fromUrl = this.resolveUrl(raw.source_url);
        if (fromUrl) {
          return {
            url: fromUrl.cloudinaryUrl,
            alt: raw.alt_text || fromUrl.alt || "",
            width: fromUrl.width || raw.media_details?.width || null,
            height: fromUrl.height || raw.media_details?.height || null,
            cloudinaryPublicId: fromUrl.cloudinaryPublicId || "",
          };
        }
        return {
          url: raw.source_url,
          alt: raw.alt_text || stripTags(raw.title?.rendered) || "",
          width: raw.media_details?.width || null,
          height: raw.media_details?.height || null,
          cloudinaryPublicId: "",
        };
      }
      return null;
    },
  };

  console.log(`Loaded ${dbMedia.length} Cloudinary media assets & ${wpMediaById.size} WP media records.`);

  // 2. Load exports/Pages.json for existing SEO titles / descriptions
  const pagesExport = JSON.parse(fs.readFileSync(path.join(EXPORTS_DIR, "Pages.json"), "utf8"));
  const exportBySlug = new Map();
  for (const row of pagesExport) {
    if (row.slug) exportBySlug.set(row.slug.toLowerCase(), row);
  }

  // 3. Load raw/posts and raw/pages
  const rawPosts = JSON.parse(fs.readFileSync(path.join(RAW_DIR, "posts"), "utf8"));
  const rawPages = JSON.parse(fs.readFileSync(path.join(RAW_DIR, "pages"), "utf8"));

  const itemsToMigrate = [
    ...rawPages
      .filter((p) => !EXCLUDED_PAGE_SLUGS.has(p.slug.toLowerCase()))
      .map((item) => ({ item, wpType: "page" })),
    ...rawPosts.map((item) => ({ item, wpType: "post" })),
  ];

  const routeMap = buildRouteMap(itemsToMigrate);
  console.log(`Migrating ${itemsToMigrate.length} categorized items (skipped ${rawPages.length - itemsToMigrate.filter((x) => x.wpType === "page").length} empty/utility WP pages)...`);

  const categoryCounts = {};
  const categoryCovers = {};

  for (const { item, wpType } of itemsToMigrate) {
    const slug = item.slug.toLowerCase().trim();
    const title = decodeHtmlEntities(item.title?.rendered || "").trim();
    const classification = classifyItem(item, wpType);
    const exportMeta = exportBySlug.get(slug) || {};

    const { contentHtml, galleryImages, tableOfContents } = cleanAndRewriteHtml(
      item.content?.rendered || "",
      title,
      mediaLookup,
      routeMap
    );

    const plainText = stripTags(contentHtml);
    const wordCount = plainText ? plainText.split(/\s+/).length : 0;
    const readingTimeMinutes = Math.max(1, Math.round(wordCount / 220));

    // Resolve featured image (prefer Cloudinary WP featured_media -> Cloudinary gallery photo -> WP featured_media -> first gallery image)
    let featuredImage = mediaLookup.resolveWpMediaId(item.featured_media);
    if (!featuredImage || !featuredImage.url.includes("cloudinary")) {
      const cloudGallery =
        galleryImages.find((g) => g.url.includes("cloudinary") && /\.jpe?g|webp/i.test(g.url)) ||
        galleryImages.find((g) => g.url.includes("cloudinary"));
      if (cloudGallery) {
        featuredImage = {
          url: cloudGallery.url,
          alt: cloudGallery.alt || title,
          width: null,
          height: null,
          cloudinaryPublicId: "",
        };
      }
    }
    if (!featuredImage && galleryImages.length > 0) {
      featuredImage = {
        url: galleryImages[0].url,
        alt: galleryImages[0].alt || title,
        width: null,
        height: null,
        cloudinaryPublicId: "",
      };
    }
    if (!featuredImage) {
      featuredImage = { url: "", alt: title, width: null, height: null, cloudinaryPublicId: "" };
    }
    if (!featuredImage.alt) featuredImage.alt = title;

    // Build clean excerpt (150-210 chars)
    const rawExcerpt = stripTags(item.excerpt?.rendered || "");
    const excerpt = truncateClean(rawExcerpt || plainText, 195);

    // Perfect SEO Title (aim for 48-65 chars, rich & high-CTR)
    let seoTitle = "";
    if (classification.contentType === "breed-guide" && !classification.isHubPage) {
      seoTitle = `${title} Breed Guide: Care, Temperament & Facts | ILovePets`;
      if (seoTitle.length > 68) {
        seoTitle = `${title} – Breed Guide, Care & Facts | ILovePets`;
      }
    } else if (classification.isHubPage) {
      seoTitle = `${title} – Complete Guide & Profiles | ILovePets`;
    } else {
      const existingSeoTitle = decodeHtmlEntities(exportMeta.seo_title || "")
        .replace(/\s*[-–|]\s*ILovePets(?:\.com)?\s*$/i, "")
        .trim();
      seoTitle = `${existingSeoTitle || title} | ILovePets`;
    }
    seoTitle = truncateClean(seoTitle, 68);

    // Perfect Meta Description (140-158 chars)
    let metaDesc = decodeHtmlEntities(exportMeta.description || exportMeta.og_description || "").trim();
    if (!metaDesc || metaDesc.length < 60) {
      if (classification.contentType === "breed-guide" && !classification.isHubPage) {
        metaDesc = truncateClean(
          `Complete ${title} breed guide: ${plainText}`,
          156
        );
      } else {
        metaDesc = truncateClean(rawExcerpt || plainText, 156);
      }
    } else {
      metaDesc = truncateClean(metaDesc, 158);
    }

    const tags = extractTags(title, slug, classification.categorySlug, classification.species);
    const keywords = buildKeywords(title, classification.categorySlug, classification.species, tags);

    // Mark hub pages and top popular breeds/stories as featured
    const featured =
      classification.isHubPage ||
      ["golden-retriever", "german-shepherd-dog", "french-bulldog", "persian-cats", "siamese-cat", "cat-names"].includes(slug);

    const doc = {
      slug,
      title,
      excerpt,
      contentHtml,
      plainText,
      categorySlug: classification.categorySlug,
      categoryName: classification.categoryName,
      secondaryCategories: classification.secondaryCategories,
      species: classification.species,
      contentType: classification.contentType,
      isHubPage: classification.isHubPage,
      tags,
      featuredImage,
      galleryImages: galleryImages.slice(0, 20),
      tableOfContents,
      wordCount,
      readingTimeMinutes,
      seo: {
        title: seoTitle,
        description: metaDesc,
        keywords,
        canonicalPath: classification.canonicalPath,
        ogTitle: seoTitle,
        ogDescription: metaDesc,
        ogImage: featuredImage.url || "/brand/hero.webp",
        ogType: classification.contentType === "page" ? "website" : "article",
        robots: "index, follow",
        schemaType: classification.schemaType,
      },
      wpSource: {
        id: item.id,
        type: wpType,
        originalUrl: item.link || exportMeta.url || "",
        originalSlug: slug,
        publishedAt: item.date_gmt ? new Date(item.date_gmt + "Z") : new Date(),
        modifiedAt: item.modified_gmt ? new Date(item.modified_gmt + "Z") : new Date(),
      },
      status: "published",
      featured,
      authorName: "ILovePets Editorial Team",
      publishedAt: item.date_gmt ? new Date(item.date_gmt + "Z") : new Date(),
    };

    await Article.updateOne({ slug }, { $set: doc }, { upsert: true });

    categoryCounts[classification.categorySlug] = (categoryCounts[classification.categorySlug] || 0) + 1;
    if (!categoryCovers[classification.categorySlug] && featuredImage.url && featuredImage.url.includes("cloudinary")) {
      categoryCovers[classification.categorySlug] = featuredImage.url;
    }
  }

  // 4. Upsert all 6 ContentCategories with exact counts & cover images
  for (const cat of CATEGORIES) {
    const count = await Article.countDocuments({
      status: "published",
      $or: [{ categorySlug: cat.slug }, { secondaryCategories: cat.slug }],
    });
    await ContentCategory.updateOne(
      { slug: cat.slug },
      {
        $set: {
          ...cat,
          articleCount: count,
          coverImage: categoryCovers[cat.slug] || "",
        },
      },
      { upsert: true }
    );
  }

  console.log("\n=== MIGRATION SUMMARY ===");
  const cats = await ContentCategory.find().sort({ displayOrder: 1 }).lean();
  for (const c of cats) {
    console.log(`  [${c.slug.padEnd(12)}] ${c.name.padEnd(22)} -> ${c.articleCount} items (primary: ${categoryCounts[c.slug] || 0})`);
  }
  const totalArticles = await Article.countDocuments();
  const cloudinaryFeatured = await Article.countDocuments({ "featuredImage.url": /cloudinary/ });
  console.log(`Total Articles/Guides in DB: ${totalArticles}`);
  console.log(`Articles with Cloudinary featured image: ${cloudinaryFeatured}/${totalArticles}`);

  await mongoose.connection.close();
}

main().catch((err) => {
  console.error("Fatal content migration error:", err);
  process.exit(1);
});
