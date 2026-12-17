import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { BookOpen, Clock, PawPrint, Search, Sparkles, ArrowRight, Heart, FileText } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import apiClient from "@/lib/axios";

export interface ContentCategoryItem {
  _id: string;
  slug: string;
  name: string;
  description: string;
  species: "dog" | "cat" | "both" | "general";
  contentType: "breed-guide" | "article" | "page";
  coverImage?: string;
  articleCount: number;
  seo?: {
    title?: string;
    description?: string;
    keywords?: string[];
    canonicalPath?: string;
  };
}

export interface ArticleSummary {
  _id: string;
  slug: string;
  title: string;
  excerpt: string;
  categorySlug: string;
  categoryName: string;
  secondaryCategories?: string[];
  species: "dog" | "cat" | "both" | "general";
  contentType: "breed-guide" | "article" | "page";
  isHubPage?: boolean;
  tags: string[];
  featuredImage?: {
    url: string;
    alt: string;
  };
  readingTimeMinutes: number;
  wordCount: number;
  featured?: boolean;
  publishedAt: string;
  seo: {
    title: string;
    description: string;
    canonicalPath: string;
  };
}

interface ContentHubProps {
  presetCategory?: string;
}

const FALLBACK_IMAGE = "/brand/hero.webp";

const ContentHub = ({ presetCategory }: ContentHubProps) => {
  const { categorySlug } = useParams<{ categorySlug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeCategory = presetCategory || categorySlug || searchParams.get("category") || "all";
  const initialQuery = searchParams.get("q") || "";

  const [categories, setCategories] = useState<ContentCategoryItem[]>([]);
  const [articles, setArticles] = useState<ArticleSummary[]>([]);
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setQuery(searchParams.get("q") || "");
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;
    apiClient
      .get("/content/categories")
      .then((res) => {
        if (!cancelled && res.data?.categories) {
          setCategories(res.data.categories);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    const params: Record<string, string | number> = { limit: 100 };
    if (activeCategory && activeCategory !== "all") {
      params.category = activeCategory;
    }
    const qVal = searchParams.get("q");
    if (qVal) {
      params.q = qVal;
    }

    apiClient
      .get("/content/articles", { params })
      .then((res) => {
        if (!cancelled) {
          setArticles(res.data?.articles || []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err?.response?.data?.message || "Could not load pet guides right now.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeCategory, searchParams]);

  const currentCat = useMemo(
    () => categories.find((c) => c.slug === activeCategory),
    [categories, activeCategory]
  );

  const hubFeature = useMemo(
    () => articles.find((a) => a.isHubPage) || articles.find((a) => a.featured) || articles[0],
    [articles]
  );

  const gridArticles = useMemo(() => {
    if (!hubFeature) return articles;
    return articles.filter((a) => a._id !== hubFeature._id);
  }, [articles, hubFeature]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (query.trim()) next.set("q", query.trim());
    else next.delete("q");
    setSearchParams(next);
  };

  const pageTitle = currentCat?.seo?.title || "Pet Breeds, Care Guides & Rescue Stories | ILovePets";
  const pageDesc =
    currentCat?.seo?.description ||
    "Explore expert dog and cat breed guides, heartwarming pet rescue stories, fun facts, and pet care advice on ILovePets.";
  const canonicalPath =
    currentCat?.seo?.canonicalPath ||
    (activeCategory === "all" ? "/guides" : `/category/${activeCategory}`);

  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Guides & Stories", path: "/guides" },
    ...(currentCat ? [{ name: currentCat.name, path: canonicalPath }] : []),
  ];

  const getCategoryLink = (slug: string) => {
    if (slug === "dog-breeds") return "/breeds/dogs";
    if (slug === "cat-breeds") return "/breeds/cats";
    return `/category/${slug}`;
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <SEOHead
        title={pageTitle}
        description={pageDesc}
        canonicalPath={canonicalPath}
        keywords={
          currentCat?.seo?.keywords || [
            "dog breeds",
            "cat breeds",
            "pet care guides",
            "pet rescue stories",
            "ilovepets",
          ]
        }
        ogImage={currentCat?.coverImage || hubFeature?.featuredImage?.url || FALLBACK_IMAGE}
        schemaType="CollectionPage"
        breadcrumbs={breadcrumbs}
      />

      <Header />

      <main className="mx-auto w-full max-w-[1680px] flex-grow bg-white pt-[84px] md:pt-[88px]">
        {/* Hero Banner */}
        <section className="border-b border-line bg-cream px-4 py-10 md:px-10 md:py-12">
          <div className="mx-auto max-w-6xl">
            <nav aria-label="Breadcrumb" className="mb-3 flex items-center gap-2 text-xs font-semibold text-[#666]">
              <Link to="/" className="hover:text-brand-600">Home</Link>
              <span>/</span>
              <Link to="/guides" className="hover:text-brand-600">Guides &amp; Stories</Link>
              {currentCat && (
                <>
                  <span>/</span>
                  <span className="text-ink">{currentCat.name}</span>
                </>
              )}
            </nav>

            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <span className="ilp-badge mb-3">
                  {currentCat ? currentCat.name.toUpperCase() : "ILOVEPETS LIBRARY"}
                </span>
                <h1 className="ilp-display text-[36px] text-ink md:text-[54px]">
                  {currentCat ? currentCat.name : "Pet Breeds, Care Guides & Stories"}
                </h1>
                <p className="mt-3 text-[16px] leading-relaxed text-[#454545]">
                  {currentCat?.description ||
                    "Everything you need to know about popular dog and cat breeds, pet care, fun facts, and inspiring rescue stories."}
                </p>
              </div>

              <form onSubmit={handleSearchSubmit} className="flex w-full max-w-md overflow-hidden rounded-[7px] border border-[#c8cacd] bg-white">
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search breeds, stories, facts..."
                  aria-label="Search guides and articles"
                  className="w-full min-w-0 px-3.5 py-2.5 text-sm outline-none"
                />
                <button type="submit" className="flex items-center gap-1.5 bg-brand-600 px-4 text-sm font-bold text-white hover:bg-brand-700">
                  <Search size={16} /> Search
                </button>
              </form>
            </div>

            {/* Category Pills */}
            <div className="mt-7 flex flex-wrap gap-2">
              <Link
                to="/guides"
                className={`rounded-full px-4 py-1.5 text-sm font-bold transition ${
                  activeCategory === "all"
                    ? "bg-brand-600 text-white"
                    : "border border-line bg-white text-ink hover:border-brand-600 hover:text-brand-600"
                }`}
              >
                All Categories
              </Link>
              {categories.map((cat) => (
                <Link
                  key={cat.slug}
                  to={getCategoryLink(cat.slug)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-bold transition ${
                    activeCategory === cat.slug
                      ? "bg-brand-600 text-white"
                      : "border border-line bg-white text-ink hover:border-brand-600 hover:text-brand-600"
                  }`}
                >
                  {cat.name}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                      activeCategory === cat.slug ? "bg-white/20 text-white" : "bg-canvas text-[#555]"
                    }`}
                  >
                    {cat.articleCount}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-6xl px-4 py-10 md:px-10">
          {loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="ilp-panel animate-pulse">
                  <div className="aspect-[16/10] bg-canvas" />
                  <div className="space-y-3 p-5">
                    <div className="h-4 w-24 rounded bg-canvas" />
                    <div className="h-6 w-3/4 rounded bg-canvas" />
                    <div className="h-4 w-full rounded bg-canvas" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="ilp-panel p-8 text-center">
              <p className="font-semibold text-brand-600">{error}</p>
            </div>
          ) : articles.length === 0 ? (
            <div className="ilp-panel p-10 text-center">
              <PawPrint className="mx-auto mb-3 h-10 w-10 text-brand-600" />
              <h2 className="font-display text-2xl font-bold">No matching guides found</h2>
              <p className="mt-1 text-sm text-[#555]">Try a different search term or browse another category.</p>
              <Link to="/guides" className="ilp-btn mt-4">
                View All Guides
              </Link>
            </div>
          ) : (
            <>
              {/* Featured / Hub Spotlight */}
              {hubFeature && (
                <Link
                  to={hubFeature.seo.canonicalPath}
                  className="ilp-panel group mb-10 grid overflow-hidden transition hover:shadow-[0_10px_28px_rgba(20,20,20,0.08)] md:grid-cols-2"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-canvas md:aspect-auto md:min-h-[300px]">
                    <img
                      src={hubFeature.featuredImage?.url || FALLBACK_IMAGE}
                      alt={hubFeature.featuredImage?.alt || hubFeature.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      loading="eager"
                    />
                    <span className="ilp-badge absolute left-4 top-4">
                      {hubFeature.isHubPage ? "COMPLETE DIRECTORY" : "FEATURED"}
                    </span>
                  </div>
                  <div className="flex flex-col justify-center p-6 md:p-8">
                    <div className="mb-2 flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-brand-600">
                      <span>{hubFeature.categoryName}</span>
                      <span className="text-[#999]">•</span>
                      <span className="inline-flex items-center gap-1 text-[#555]">
                        <Clock size={13} /> {hubFeature.readingTimeMinutes} min read
                      </span>
                    </div>
                    <h2 className="font-display text-3xl font-bold leading-tight text-ink group-hover:text-brand-600 md:text-4xl">
                      {hubFeature.title}
                    </h2>
                    <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-[#454545]">
                      {hubFeature.excerpt}
                    </p>
                    <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-brand-600">
                      Read Full Guide <ArrowRight size={16} />
                    </span>
                  </div>
                </Link>
              )}

              {/* Articles / Breed Guides Grid */}
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {gridArticles.map((item) => (
                  <article key={item._id} className="ilp-card group flex flex-col">
                    <Link to={item.seo.canonicalPath} className="flex flex-1 flex-col">
                      <div className="relative aspect-[16/10] overflow-hidden bg-canvas">
                        <img
                          src={item.featuredImage?.url || FALLBACK_IMAGE}
                          alt={item.featuredImage?.alt || item.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                        <span className="absolute left-3 top-3 rounded bg-white/95 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-ink shadow-sm">
                          {item.categoryName}
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col p-5">
                        <h3 className="font-display text-2xl font-bold leading-snug text-ink group-hover:text-brand-600">
                          {item.title}
                        </h3>
                        <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-[#515151]">
                          {item.excerpt}
                        </p>
                        <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs font-semibold text-[#666]">
                          <span className="inline-flex items-center gap-1">
                            {item.contentType === "breed-guide" ? (
                              <BookOpen size={13} className="text-brand-600" />
                            ) : item.contentType === "page" ? (
                              <FileText size={13} className="text-brand-600" />
                            ) : (
                              <Sparkles size={13} className="text-brand-600" />
                            )}
                            {item.readingTimeMinutes} min read
                          </span>
                          <span className="inline-flex items-center gap-1 text-brand-600">
                            Read more <ArrowRight size={13} />
                          </span>
                        </div>
                      </div>
                    </Link>
                  </article>
                ))}
              </div>
            </>
          )}

          {/* Cross-link CTA to Adoption & Store */}
          <section className="mt-14 rounded-[8px] border border-line bg-brand-50 p-7 md:flex md:items-center md:justify-between">
            <div>
              <h2 className="font-display text-3xl font-bold text-ink">
                Ready to welcome a new best friend?
              </h2>
              <p className="mt-1 text-sm text-[#454545]">
                Browse pets available for adoption or stock up on breed-tailored food, toys, and grooming essentials.
              </p>
            </div>
            <div className="mt-4 flex flex-wrap gap-3 md:mt-0">
              <Link to="/adoption-marketplace" className="ilp-btn">
                <Heart size={16} /> Adopt a Pet
              </Link>
              <Link to="/store" className="ilp-btn-outline">
                Shop Pet Store
              </Link>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default ContentHub;
