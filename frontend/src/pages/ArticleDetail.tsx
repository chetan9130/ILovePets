import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, BookOpen, Calendar, Clock, List, PawPrint, Share2 } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import NotFound from "@/pages/NotFound";
import apiClient from "@/lib/axios";
import type { ArticleSummary } from "./ContentHub";

interface FullArticle extends ArticleSummary {
  contentHtml: string;
  authorName: string;
  tableOfContents: { id: string; text: string; level: number }[];
  wpSource?: {
    publishedAt?: string;
    modifiedAt?: string;
  };
  seo: {
    title: string;
    description: string;
    keywords: string[];
    canonicalPath: string;
    ogTitle?: string;
    ogDescription?: string;
    ogImage?: string;
    ogType?: "website" | "article";
    robots?: string;
    schemaType?: "Article" | "BlogPosting" | "WebPage" | "CollectionPage";
  };
}

interface ArticleDetailProps {
  forcedSlug?: string;
}

const getCategoryPath = (slug: string) => {
  if (slug === "dog-breeds") return "/breeds/dogs";
  if (slug === "cat-breeds") return "/breeds/cats";
  return `/category/${slug}`;
};

const ArticleDetail = ({ forcedSlug }: ArticleDetailProps) => {
  const params = useParams<{ slug?: string }>();
  const slug = (forcedSlug || params.slug || "").toLowerCase();

  const [article, setArticle] = useState<FullArticle | null>(null);
  const [related, setRelated] = useState<ArticleSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!slug) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setNotFound(false);

    apiClient
      .get(`/content/articles/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (!cancelled) {
          setArticle(res.data?.article || null);
          setRelated(res.data?.related || []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          if (err?.response?.status === 404) {
            setNotFound(true);
          } else {
            setNotFound(true);
          }
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (!loading && (notFound || !article)) {
    return <NotFound />;
  }

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share && article) {
      try {
        await navigator.share({ title: article.title, text: article.excerpt, url: shareUrl });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const categoryPath = article ? getCategoryPath(article.categorySlug) : "/guides";
  const breadcrumbs = article
    ? [
        { name: "Home", path: "/" },
        { name: "Guides & Stories", path: "/guides" },
        { name: article.categoryName, path: categoryPath },
        { name: article.title, path: article.seo.canonicalPath },
      ]
    : [];

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      {article && (
        <SEOHead
          title={article.seo.title}
          description={article.seo.description}
          canonicalPath={article.seo.canonicalPath}
          keywords={article.seo.keywords}
          ogImage={article.seo.ogImage || article.featuredImage?.url}
          ogType={article.seo.ogType || "article"}
          robots={article.seo.robots || "index, follow"}
          publishedTime={article.publishedAt}
          modifiedTime={article.wpSource?.modifiedAt || article.publishedAt}
          authorName={article.authorName}
          section={article.categoryName}
          schemaType={article.seo.schemaType || "Article"}
          breadcrumbs={breadcrumbs}
          wordCount={article.wordCount}
        />
      )}

      <Header />

      <main className="mx-auto w-full max-w-[1680px] flex-grow bg-white pt-[84px] md:pt-[88px]">
        {loading ? (
          <div className="mx-auto max-w-4xl animate-pulse px-4 py-12">
            <div className="h-4 w-48 rounded bg-canvas" />
            <div className="mt-4 h-12 w-3/4 rounded bg-canvas" />
            <div className="mt-6 aspect-[16/9] rounded-lg bg-canvas" />
            <div className="mt-8 space-y-4">
              <div className="h-4 w-full rounded bg-canvas" />
              <div className="h-4 w-5/6 rounded bg-canvas" />
              <div className="h-4 w-4/6 rounded bg-canvas" />
            </div>
          </div>
        ) : article ? (
          <>
            {/* Header Band */}
            <section className="border-b border-line bg-cream px-4 py-8 md:px-10 md:py-10">
              <div className="mx-auto max-w-5xl">
                <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#666]">
                  <Link to="/" className="hover:text-brand-600">Home</Link>
                  <span>/</span>
                  <Link to="/guides" className="hover:text-brand-600">Guides</Link>
                  <span>/</span>
                  <Link to={categoryPath} className="hover:text-brand-600">{article.categoryName}</Link>
                </nav>

                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <Link to={categoryPath} className="ilp-badge hover:brightness-95">
                    {article.categoryName.toUpperCase()}
                  </Link>
                  {article.tags.slice(0, 4).map((tag) => (
                    <span
                      key={tag}
                      className="rounded border border-line bg-white px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#555]"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>

                <h1 className="ilp-display text-[34px] leading-[1.02] text-ink md:text-[52px]">
                  {article.title}
                </h1>

                {article.excerpt && (
                  <p className="mt-4 max-w-3xl text-[17px] leading-relaxed text-[#454545]">
                    {article.excerpt}
                  </p>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#e5e0d4] pt-4 text-xs font-semibold text-[#555]">
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="inline-flex items-center gap-1.5">
                      <PawPrint size={14} className="text-brand-600" /> {article.authorName}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock size={14} className="text-brand-600" /> {article.readingTimeMinutes} min read
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <BookOpen size={14} className="text-brand-600" /> {article.wordCount.toLocaleString()} words
                    </span>
                    {article.publishedAt && (
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar size={14} className="text-brand-600" />
                        {new Date(article.publishedAt).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex items-center gap-1.5 rounded-md border border-line bg-white px-3 py-1.5 text-xs font-bold text-ink hover:border-brand-600 hover:text-brand-600"
                  >
                    <Share2 size={14} /> {copied ? "Link Copied!" : "Share"}
                  </button>
                </div>
              </div>
            </section>

            {/* Body + Sticky TOC */}
            <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 md:px-10 lg:grid-cols-[minmax(0,1fr)_280px]">
              <article className="min-w-0">
                {article.featuredImage?.url && (
                  <figure className="mb-8 overflow-hidden rounded-[8px] border border-line bg-canvas">
                    <img
                      src={article.featuredImage.url}
                      alt={article.featuredImage.alt || article.title}
                      className="max-h-[520px] w-full object-cover"
                    />
                  </figure>
                )}

                <div
                  className="prose prose-lg max-w-none prose-headings:font-display prose-headings:font-bold prose-headings:text-ink prose-h2:mt-10 prose-h2:border-b prose-h2:border-line prose-h2:pb-2 prose-h2:text-3xl prose-h3:text-2xl prose-p:leading-relaxed prose-p:text-[#333] prose-a:font-semibold prose-a:text-brand-600 hover:prose-a:underline prose-img:mx-auto prose-img:my-6 prose-img:rounded-lg prose-img:border prose-img:border-line prose-img:shadow-sm prose-strong:text-ink"
                  dangerouslySetInnerHTML={{ __html: article.contentHtml }}
                />

                <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
                  <Link to={categoryPath} className="ilp-btn-outline">
                    <ArrowLeft size={16} /> Back to {article.categoryName}
                  </Link>
                  <Link to="/store" className="ilp-btn">
                    Shop {article.species === "cat" ? "Cat" : article.species === "dog" ? "Dog" : "Pet"} Supplies{" "}
                    <ArrowRight size={16} />
                  </Link>
                </div>
              </article>

              {/* Sidebar: Table of Contents & Quick Links */}
              <aside className="space-y-6">
                {article.tableOfContents && article.tableOfContents.length > 0 && (
                  <div className="ilp-panel sticky top-[168px] p-5">
                    <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-bold text-ink">
                      <List size={18} className="text-brand-600" /> In This Guide
                    </h2>
                    <nav aria-label="Table of contents" className="max-h-[55vh] space-y-1.5 overflow-y-auto pr-1 text-sm">
                      {article.tableOfContents.slice(0, 24).map((item) => (
                        <a
                          key={item.id}
                          href={`#${item.id}`}
                          className={`block rounded px-2 py-1 text-[#444] transition hover:bg-brand-50 hover:text-brand-600 ${
                            item.level === 3 ? "pl-5 text-xs" : "font-medium"
                          }`}
                        >
                          {item.text}
                        </a>
                      ))}
                    </nav>
                  </div>
                )}

                <div className="ilp-panel bg-cream p-5">
                  <h3 className="font-display text-xl font-bold text-ink">Need Personalized Advice?</h3>
                  <p className="mt-1.5 text-sm text-[#454545]">
                    Ask our AI Pet Assistant about diet, training, or breed care—or book a verified veterinarian.
                  </p>
                  <div className="mt-4 flex flex-col gap-2">
                    <Link to="/chat" className="ilp-btn w-full text-sm">
                      Ask AI Pet Assistant
                    </Link>
                    <Link to="/vets" className="ilp-btn-outline w-full text-sm">
                      Book a Veterinarian
                    </Link>
                  </div>
                </div>
              </aside>
            </div>

            {/* Related Articles */}
            {related.length > 0 && (
              <section className="border-t border-line bg-canvas px-4 py-12 md:px-10">
                <div className="mx-auto max-w-6xl">
                  <div className="mb-6 flex items-center justify-between">
                    <h2 className="font-display text-3xl font-bold text-ink">
                      More in {article.categoryName}
                    </h2>
                    <Link to={categoryPath} className="text-sm font-bold text-brand-600 hover:underline">
                      View all →
                    </Link>
                  </div>
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {related.map((item) => (
                      <Link key={item._id} to={item.seo.canonicalPath} className="ilp-card group flex flex-col">
                        <div className="aspect-[16/10] overflow-hidden bg-white">
                          <img
                            src={item.featuredImage?.url || "/brand/hero.webp"}
                            alt={item.featuredImage?.alt || item.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        </div>
                        <div className="flex flex-1 flex-col p-4">
                          <h3 className="font-display text-xl font-bold leading-snug text-ink group-hover:text-brand-600">
                            {item.title}
                          </h3>
                          <span className="mt-auto pt-3 text-xs font-semibold text-[#666]">
                            {item.readingTimeMinutes} min read
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </section>
            )}
          </>
        ) : null}
      </main>

      <Footer />
    </div>
  );
};

export default ArticleDetail;
