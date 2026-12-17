import { Helmet } from "react-helmet-async";

export interface BreadcrumbItem {
  name: string;
  path: string;
}

interface SEOHeadProps {
  title: string;
  description: string;
  canonicalPath?: string;
  keywords?: string[];
  ogImage?: string;
  ogType?: "website" | "article";
  robots?: string;
  publishedTime?: string;
  modifiedTime?: string;
  authorName?: string;
  section?: string;
  schemaType?: "Article" | "BlogPosting" | "WebPage" | "CollectionPage";
  breadcrumbs?: BreadcrumbItem[];
  wordCount?: number;
}

const SITE_NAME = "ILovePets";
const SITE_ORIGIN =
  typeof window !== "undefined" && window.location.origin
    ? window.location.origin
    : "https://www.ilovepets.com";

const toAbsoluteUrl = (pathOrUrl?: string): string => {
  if (!pathOrUrl) return `${SITE_ORIGIN}/brand/hero.webp`;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const clean = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${SITE_ORIGIN}${clean}`;
};

export const SEOHead = ({
  title,
  description,
  canonicalPath,
  keywords = [],
  ogImage,
  ogType = "website",
  robots = "index, follow",
  publishedTime,
  modifiedTime,
  authorName = "ILovePets Editorial Team",
  section,
  schemaType = "WebPage",
  breadcrumbs = [],
  wordCount,
}: SEOHeadProps) => {
  const fullTitle = /ilovepets|i love pets/i.test(title) ? title : `${title} | ${SITE_NAME}`;
  const canonicalUrl = canonicalPath
    ? toAbsoluteUrl(canonicalPath)
    : typeof window !== "undefined"
      ? window.location.href.split("?")[0]
      : SITE_ORIGIN;
  const imageUrl = toAbsoluteUrl(ogImage);

  const structuredData: Record<string, unknown>[] = [];

  if (schemaType === "Article" || schemaType === "BlogPosting") {
    structuredData.push({
      "@context": "https://schema.org",
      "@type": schemaType,
      headline: title,
      description,
      image: [imageUrl],
      datePublished: publishedTime,
      dateModified: modifiedTime || publishedTime,
      author: {
        "@type": "Organization",
        name: authorName,
        url: SITE_ORIGIN,
      },
      publisher: {
        "@type": "Organization",
        name: SITE_NAME,
        logo: {
          "@type": "ImageObject",
          url: toAbsoluteUrl("/brand/logo.webp"),
        },
      },
      mainEntityOfPage: {
        "@type": "WebPage",
        "@id": canonicalUrl,
      },
      ...(section ? { articleSection: section } : {}),
      ...(wordCount ? { wordCount } : {}),
      ...(keywords.length ? { keywords: keywords.join(", ") } : {}),
    });
  } else {
    structuredData.push({
      "@context": "https://schema.org",
      "@type": schemaType,
      name: fullTitle,
      description,
      url: canonicalUrl,
      isPartOf: {
        "@type": "WebSite",
        name: SITE_NAME,
        url: SITE_ORIGIN,
      },
    });
  }

  if (breadcrumbs.length > 0) {
    structuredData.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map((crumb, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: crumb.name,
        item: toAbsoluteUrl(crumb.path),
      })),
    });
  }

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {keywords.length > 0 && <meta name="keywords" content={keywords.join(", ")} />}
      <meta name="robots" content={robots} />
      <link rel="canonical" href={canonicalUrl} />

      {/* Open Graph */}
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:type" content={ogType} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={imageUrl} />
      {publishedTime && ogType === "article" && (
        <meta property="article:published_time" content={publishedTime} />
      )}
      {modifiedTime && ogType === "article" && (
        <meta property="article:modified_time" content={modifiedTime} />
      )}
      {section && ogType === "article" && (
        <meta property="article:section" content={section} />
      )}

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={imageUrl} />

      {/* Structured Data (JSON-LD) */}
      {structuredData.map((schema, i) => (
        <script key={i} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
};

export default SEOHead;
