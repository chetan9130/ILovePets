import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, ChevronRight, Truck, BadgeCheck, Heart, Star, ShoppingCart, PawPrint,
  Stethoscope, Bot, ShieldCheck, Video, Sparkles, BookOpen, Clock, Flame,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ChatButton from '@/components/ChatButton';
import SEOHead from '@/components/SEOHead';
import axios from '@/lib/axios';
import { API_URL, formatImageUrl } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface Product {
  _id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  imageUrl: string;
  qty?: number;
}

interface ContentCategory {
  _id: string;
  slug: string;
  name: string;
  description: string;
  articleCount: number;
  coverImage?: string;
  seo?: { canonicalPath?: string };
}

interface ArticleCard {
  _id: string;
  slug: string;
  title: string;
  excerpt: string;
  categorySlug: string;
  categoryName: string;
  readingTimeMinutes: number;
  featuredImage?: { url: string; alt: string };
  seo: { canonicalPath: string };
}

const PERKS = [
  { title: 'Breed Guides', sub: '28+ in-depth profiles', to: '/breeds/dogs', Icon: BookOpen },
  { title: 'Vet Verified', sub: 'Trusted experts', to: '/vets', Icon: BadgeCheck },
  { title: 'AI Pet Assistant', sub: 'Answers 24/7', to: '/chat', Icon: Bot },
  { title: 'Pet Rescue', sub: 'Real stories & adoption', to: '/category/pet-rescue', Icon: ShieldCheck },
];

const img = (name: string) => `/brand/${name}.webp`;
const usd = (n: number) => `$${Number(n || 0).toLocaleString('en-US')}`;

const getCategoryPath = (slug: string) => {
  if (slug === 'dog-breeds') return '/breeds/dogs';
  if (slug === 'cat-breeds') return '/breeds/cats';
  return `/category/${slug}`;
};

const PanelTitle = ({ icon, title, sub, to, linkLabel = 'View All' }: {
  icon?: ReactNode; title: string; sub?: string; to?: string; linkLabel?: string;
}) => (
  <div className="flex min-h-[64px] items-center gap-2.5 px-0.5 py-2">
    {icon && <span className="shrink-0 text-brand-600">{icon}</span>}
    <div className="min-w-0">
      <h2 className="font-display text-[22px] font-bold leading-none text-ink md:text-[26px]">{title}</h2>
      {sub && <p className="mt-1 text-[13px] text-[#515151] md:text-[15px]">{sub}</p>}
    </div>
    {to && (
      <Link to={to} className="ml-auto flex shrink-0 items-center gap-0.5 whitespace-nowrap text-[13px] font-bold text-brand-600 md:text-[15px]">
        {linkLabel} <ChevronRight size={16} />
      </Link>
    )}
  </div>
);

const SplitPromo = ({ image, alt, position, children }: {
  image: string; alt: string; position: string; children: ReactNode;
}) => (
  <section className="ilp-panel grid bg-[#f7f0e6] sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
    <div className="order-2 flex flex-col justify-center p-5 sm:order-1 lg:p-6">{children}</div>
    <img
      src={image}
      alt={alt}
      loading="lazy"
      className="order-1 h-48 w-full object-cover sm:order-2 sm:h-full sm:min-h-[230px]"
      style={{ objectPosition: position }}
    />
  </section>
);

const Index = () => {
  const { toast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ContentCategory[]>([]);
  const [dogBreeds, setDogBreeds] = useState<ArticleCard[]>([]);
  const [catGuides, setCatGuides] = useState<ArticleCard[]>([]);
  const [stories, setStories] = useState<ArticleCard[]>([]);
  const [loadingContent, setLoadingContent] = useState(true);

  useEffect(() => {
    let cancelled = false;

    Promise.allSettled([
      axios.get('/products'),
      axios.get('/content/categories'),
      axios.get('/content/articles', { params: { category: 'dog-breeds', includeHub: 'false', limit: 8 } }),
      axios.get('/content/articles', { params: { category: 'cats', limit: 6 } }),
      axios.get('/content/articles', { params: { category: 'pet-rescue', limit: 6 } }),
    ]).then(([prodRes, catRes, dogRes, catArtRes, storyRes]) => {
      if (cancelled) return;
      if (prodRes.status === 'fulfilled' && Array.isArray(prodRes.value.data)) {
        setProducts(prodRes.value.data.slice(0, 12));
      }
      if (catRes.status === 'fulfilled' && Array.isArray(catRes.value.data?.categories)) {
        setCategories(catRes.value.data.categories);
      }
      if (dogRes.status === 'fulfilled' && Array.isArray(dogRes.value.data?.articles)) {
        setDogBreeds(dogRes.value.data.articles);
      }
      if (catArtRes.status === 'fulfilled' && Array.isArray(catArtRes.value.data?.articles)) {
        setCatGuides(catArtRes.value.data.articles);
      }
      if (storyRes.status === 'fulfilled' && Array.isArray(storyRes.value.data?.articles)) {
        setStories(storyRes.value.data.articles);
      }
      setLoadingContent(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const addToCart = (product: Product) => {
    if (product.stock <= 0) {
      toast({ title: 'Out of stock', variant: 'destructive' });
      return;
    }
    let cart: Product[] = [];
    try {
      cart = JSON.parse(localStorage.getItem('cart') || '[]');
    } catch {
      cart = [];
    }
    const exists = cart.find((i) => i._id === product._id);
    const updated = exists
      ? cart.map((i) => (i._id === product._id ? { ...i, qty: (i.qty || 1) + 1 } : i))
      : [...cart, { ...product, qty: 1 }];
    localStorage.setItem('cart', JSON.stringify(updated));
    window.dispatchEvent(new Event('cartUpdated'));
    toast({ title: `${product.name} added to cart ♡` });
  };

  const featuredProducts = products.slice(0, 6);

  const ProductCard = ({ p, badge }: { p: Product; badge?: 'Best Seller' | 'Top Pick' | 'New' }) => (
    <article className="ilp-card group flex flex-col p-2">
      {badge && (
        <em
          className={`absolute left-0 top-0 z-10 rounded-br-[3px] px-1.5 py-0.5 text-xs font-bold not-italic text-white ${
            badge === 'Best Seller' ? 'bg-[#f4771a]' : badge === 'New' ? 'bg-[#1f8a4c]' : 'bg-brand-600'
          }`}
        >
          {badge}
        </em>
      )}
      <Link to={`/product/${p._id}`} className="flex flex-1 flex-col hover:no-underline">
        <div className="mb-2 overflow-hidden rounded-[5px]">
          <img
            src={formatImageUrl(p.imageUrl, API_URL) || '/placeholder.svg'}
            alt={p.name}
            loading="lazy"
            className="h-[140px] w-full object-contain transition duration-300 group-hover:scale-105 md:h-[170px]"
            onError={(e) => ((e.target as HTMLImageElement).src = '/placeholder.svg')}
          />
        </div>
        <small className="text-[12px] font-semibold uppercase tracking-wide text-[#515151]">{p.category}</small>
        <b className="line-clamp-2 text-[14px] leading-tight group-hover:text-brand-600 md:text-[15px]">{p.name}</b>
        <span className="mt-auto pt-1 text-[20px] font-bold text-brand-600">{usd(p.price)}</span>
      </Link>
      <button onClick={() => addToCart(p)} disabled={p.stock <= 0} className="ilp-cta mt-1 w-full text-[14px] disabled:opacity-50">
        <ShoppingCart size={16} /> {p.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
      </button>
    </article>
  );

  const EditorialCard = ({ item }: { item: ArticleCard }) => (
    <article className="ilp-card group flex flex-col">
      <Link to={item.seo.canonicalPath} className="flex flex-1 flex-col hover:no-underline">
        <div className="relative aspect-[16/10] overflow-hidden bg-canvas">
          <img
            src={item.featuredImage?.url || img('hero')}
            alt={item.featuredImage?.alt || item.title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
          <span className="absolute left-2.5 top-2.5 rounded bg-white/95 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-ink shadow-sm">
            {item.categoryName}
          </span>
        </div>
        <div className="flex flex-1 flex-col p-3.5">
          <h3 className="line-clamp-2 font-display text-[20px] font-bold leading-snug text-ink group-hover:text-brand-600">
            {item.title}
          </h3>
          <p className="mt-1.5 line-clamp-2 flex-1 text-[13px] leading-relaxed text-[#515151]">
            {item.excerpt}
          </p>
          <div className="mt-3 flex items-center justify-between border-t border-line pt-2 text-[12px] font-semibold text-[#666]">
            <span className="inline-flex items-center gap-1">
              <Clock size={12} className="text-brand-600" /> {item.readingTimeMinutes} min read
            </span>
            <span className="inline-flex items-center gap-0.5 text-brand-600">
              Read <ChevronRight size={14} />
            </span>
          </div>
        </div>
      </Link>
    </article>
  );

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <SEOHead
        title="I Love Pets | Dog & Cat Breeds, Pet Guides, Rescue Stories & Care"
        description="Explore 28+ in-depth dog and cat breed guides, inspiring pet rescue stories, adoption, veterinary consultations, and an AI pet assistant on ILovePets."
        canonicalPath="/"
        keywords={['ilovepets', 'dog breeds', 'cat breeds', 'pet rescue stories', 'pet adoption', 'veterinarians']}
        ogImage="/brand/hero.webp"
      />
      <Header />

      <main className="mx-auto w-full max-w-[1680px] flex-grow bg-white pt-[84px] md:pt-[88px]">
        {/* ================= HERO ================= */}
        <section
          className="relative flex min-h-[260px] items-center bg-cream bg-cover bg-no-repeat px-[4%] py-6 md:min-h-[clamp(320px,26vw,430px)]"
          style={{ backgroundImage: `url(${img('hero')})`, backgroundPosition: '55% 13%' }}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-[#fff9eff2] via-[#fff9efc4] to-transparent lg:from-[#fff9efe6] lg:via-[#fff9ef8c] xl:from-[#fff9ef80] xl:via-transparent 2xl:from-transparent" />
          <div className="relative max-w-[640px]">
            <h1 className="ilp-display text-[40px] text-ink sm:text-[52px] md:text-[clamp(52px,5vw,84px)]">
              Everything
              <br />
              <span className="text-brand-600">
                Pets Love <i className="font-serif italic">♡</i>
              </span>
            </h1>
            <p className="my-2 text-[16px] font-semibold leading-tight md:text-[clamp(18px,1.6vw,26px)]">
              Explore dog &amp; cat breed guides, heartwarming rescue stories, and trusted vet care.
            </p>

            <div className="my-4 flex flex-col gap-2 sm:flex-row sm:gap-6">
              {[
                { Icon: BookOpen, b: 'Breed Guides', s: '28+ detailed dog & cat profiles' },
                { Icon: Heart, b: 'Rescue Stories', s: 'Real pets & second chances' },
                { Icon: Truck, b: 'Care & Vets', s: 'Consultations & essentials' },
              ].map(({ Icon, b, s }) => (
                <div key={b} className="flex items-center gap-2 leading-tight">
                  <Icon className="h-6 w-6 shrink-0 text-brand-600 md:h-9 md:w-9" strokeWidth={2.4} />
                  <span className="text-[12px] md:text-[14px] 2xl:text-[16px]">
                    <b className="block">{b}</b>
                    <small className="hidden text-[12px] sm:block md:text-[13px] 2xl:text-[15px]">{s}</small>
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3">
              <Link to="/breeds/dogs" className="ilp-btn min-w-[150px] text-[16px] md:min-w-[210px] md:text-[20px]">
                Explore Breeds <ArrowRight size={20} />
              </Link>
              <Link to="/guides" className="ilp-btn-outline min-w-[150px] text-[16px] md:min-w-[210px] md:text-[20px]">
                Read Pet Stories <PawPrint size={20} className="text-brand-600" />
              </Link>
            </div>
          </div>
        </section>

        {/* ================= LIVE CONTENT CATEGORIES BAR ================= */}
        {categories.length > 0 && (
          <section aria-label="Explore by category" className="border-b border-line bg-white px-[2%] py-4">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {categories.map((cat) => (
                <Link
                  key={cat.slug}
                  to={getCategoryPath(cat.slug)}
                  className="group flex items-center gap-3 rounded-lg border border-line bg-canvas/50 p-2.5 transition hover:border-brand-600 hover:bg-brand-50/40 hover:no-underline"
                >
                  <img
                    src={cat.coverImage || img('hero')}
                    alt={cat.name}
                    loading="lazy"
                    className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-white"
                  />
                  <div className="min-w-0">
                    <b className="block truncate text-[14px] leading-tight text-ink group-hover:text-brand-600">
                      {cat.name}
                    </b>
                    <small className="text-[12px] font-semibold text-[#666]">
                      {cat.articleCount} {cat.articleCount === 1 ? 'guide' : 'guides'}
                    </small>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="grid gap-3 p-2 md:p-[1%]">
          {/* ================= LIVE DOG BREED GUIDES ================= */}
          <section className="ilp-panel px-3 pb-4 md:px-4">
            <PanelTitle
              icon={<PawPrint className="h-7 w-7" />}
              title="Popular Dog Breeds"
              sub="Temperament, lifespan, grooming & care guides from ILovePets"
              to="/breeds/dogs"
              linkLabel="All Dog Breeds"
            />
            {loadingContent ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="h-[260px] animate-pulse rounded-md bg-canvas" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {dogBreeds.map((item) => (
                  <EditorialCard key={item._id} item={item} />
                ))}
              </div>
            )}
          </section>

          {/* ================= PET RESCUE & HEARTWARMING STORIES ================= */}
          <section className="ilp-panel px-3 pb-4 md:px-4">
            <PanelTitle
              icon={<Flame className="h-7 w-7" />}
              title="Pet Rescue & Heartwarming Stories"
              sub="Real stories of courage, second chances, and animal heroes"
              to="/category/pet-rescue"
              linkLabel="All Rescue Stories"
            />
            {loadingContent ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-[260px] animate-pulse rounded-md bg-canvas" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {stories.map((item) => (
                  <EditorialCard key={item._id} item={item} />
                ))}
              </div>
            )}
          </section>

          {/* ================= CAT BREEDS, NAMES & STORIES ================= */}
          <section className="ilp-panel px-3 pb-4 md:px-4">
            <PanelTitle
              icon={<Sparkles className="h-7 w-7" />}
              title="Cat Breeds, Facts & Guides"
              sub="Persian, Siamese, Munchkin profiles, top cat names, and feline fun"
              to="/breeds/cats"
              linkLabel="All Cat Guides"
            />
            {loadingContent ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-[260px] animate-pulse rounded-md bg-canvas" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {catGuides.map((item) => (
                  <EditorialCard key={item._id} item={item} />
                ))}
              </div>
            )}
          </section>

          {/* ================= FEATURED PRODUCTS (only when products exist in DB) ================= */}
          {featuredProducts.length > 0 && (
            <section className="ilp-panel px-3 pb-4 md:px-4">
              <PanelTitle
                icon={<Star className="h-7 w-7 fill-brand-600" />}
                title="Featured Products"
                sub="Top-rated essentials for happy, healthy pets"
                to="/store"
              />
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                {featuredProducts.map((p, i) => (
                  <ProductCard key={p._id} p={p} badge={i === 0 ? 'Best Seller' : i === 1 ? 'Top Pick' : undefined} />
                ))}
              </div>
            </section>
          )}

          {/* ================= SERVICES ================= */}
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.07fr_0.96fr_1.05fr]">
            <SplitPromo image={img('promo-2')} alt="Puppy peeking out of a delivery box" position="82% 45%">
              <h2 className="flex items-center gap-2 font-display text-[24px] font-bold leading-none lg:text-[26px]">
                <Video className="h-6 w-6 shrink-0 text-brand-600" /> Vet Care, Anywhere
              </h2>
              <p className="mt-2 text-[15px] leading-snug text-[#454545]">Book clinic visits or video consultations with verified veterinarians.</p>
              <Link to="/vets" className="ilp-btn mt-4 w-fit px-4 py-2 text-[15px]">
                Book a Vet <ArrowRight size={16} />
              </Link>
            </SplitPromo>

            <section className="ilp-panel flex flex-col justify-center p-4 md:order-last md:col-span-2 xl:order-none xl:col-span-1">
              <h2 className="mb-3 text-center font-display text-[22px] font-bold leading-none lg:text-[24px]">
                Why Pet Parents <span className="text-brand-600">Choose Us</span>
              </h2>
              <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4 xl:grid-cols-2">
                {PERKS.map(({ title, sub, to, Icon }) => (
                  <Link
                    key={title}
                    to={to}
                    className="group rounded-md border border-[#f0ebe4] bg-[#fdfbf8] px-2 py-3 transition hover:border-brand-100 hover:bg-brand-50 hover:no-underline"
                  >
                    <span className="mx-auto mb-1.5 flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 transition group-hover:bg-white">
                      <Icon className="h-6 w-6 text-brand-600" strokeWidth={2.2} />
                    </span>
                    <b className="block text-[14px] leading-tight lg:text-[15px]">{title}</b>
                    <small className="block text-[12px] text-[#515151] lg:text-[13px]">{sub}</small>
                  </Link>
                ))}
              </div>
            </section>

            <SplitPromo image={img('promo-3')} alt="Golden retriever cuddling a kitten" position="78% 50%">
              <h2 className="font-display text-[24px] font-bold leading-none lg:text-[26px]">Protect What You Love</h2>
              <p className="mt-1.5 text-[15px] text-[#454545]">Care for a healthier tomorrow</p>
              <ul className="my-3 space-y-1 text-[14px]">
                {['Grooming & check-ups', 'Vaccination reminders', 'Top-rated vets'].map((t) => (
                  <li key={t} className="flex gap-1.5">
                    <span className="font-bold text-brand-600">✓</span> {t}
                  </li>
                ))}
              </ul>
              <Link to="/grooming-vet" className="ilp-btn w-fit px-4 py-2 text-[15px]">
                Learn More <ArrowRight size={16} />
              </Link>
            </SplitPromo>
          </div>

          {/* ================= PROMISE STRIP ================= */}
          <section className="ilp-panel grid gap-5 px-5 py-6 sm:grid-cols-3 xl:grid-cols-[1.6fr_1fr_1fr_1fr] xl:items-center">
            <div className="flex items-center gap-3 sm:col-span-3 xl:col-span-1">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#fae9dc] text-2xl">🐾</span>
              <div>
                <h2 className="font-display text-[24px] font-bold leading-none">Real Pet Parents. Real Care.</h2>
                <p className="mt-1 text-[15px] text-[#515151]">Breed guides, rescue stories, adoption and vet care — all in one place.</p>
              </div>
            </div>
            {[
              { Icon: BookOpen, b: 'Guides', s: '57 breed & care articles', to: '/guides' },
              { Icon: Heart, b: 'Adopt', s: 'Give a pet a second chance', to: '/adoption-marketplace' },
              { Icon: Stethoscope, b: 'Care', s: 'Vets & grooming on call', to: '/vets' },
            ].map(({ Icon, b, s, to }) => (
              <Link key={b} to={to} className="group flex items-center gap-3 hover:no-underline">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-50">
                  <Icon className="h-6 w-6 text-brand-600" strokeWidth={2.4} />
                </span>
                <span className="leading-tight">
                  <b className="block font-display text-[22px] group-hover:text-brand-600">{b}</b>
                  <small className="text-[13px] text-[#515151]">{s}</small>
                </span>
              </Link>
            ))}
          </section>
        </div>
      </main>

      <Footer />
      <ChatButton />
    </div>
  );
};

export default Index;
