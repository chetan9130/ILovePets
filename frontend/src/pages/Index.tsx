import { useEffect, useState, type ReactNode } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import {
  ArrowRight, ChevronRight, Truck, BadgeCheck, Heart, Star, ShoppingCart, PawPrint,
  Stethoscope, Bot, ShieldCheck, Video, Sparkles, Package,
} from 'lucide-react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ChatButton from '@/components/ChatButton';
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

const CATEGORIES = [
  { label: 'Dog Food', img: 'product-0', cat: 'Food' },
  { label: 'Cat Toys', img: 'product-1', cat: 'Toys' },
  { label: 'Leashes & Collars', img: 'product-2', cat: 'Accessories' },
  { label: 'Aquariums', img: 'product-3', cat: 'Accessories' },
  { label: 'Grooming', img: 'product-4', cat: 'Grooming' },
  { label: 'Crates & Carriers', img: 'product-5', cat: 'Accessories' },
  { label: 'Beds', img: 'product-6', cat: 'Accessories' },
  { label: 'Treats', img: 'product-7', cat: 'Food' },
  { label: 'Litter & Small Pet Care', img: 'product-8', cat: 'Accessories' },
  { label: 'Health & Wellness', img: 'product-9', cat: 'Health' },
];

const ADOPT = [
  { title: 'Dogs', sub: 'Loyal, playful companions', img: 'pet-0' },
  { title: 'Cats', sub: 'Curious, cuddly friends', img: 'pet-1' },
  { title: 'Puppies', sub: 'Little paws, big hearts', img: 'pet-2' },
  { title: 'Kittens', sub: 'Tiny bundles of joy', img: 'pet-3' },
];

const BREEDS = [
  { name: 'Golden Retriever', img: 'pet-5', to: '/breeds/dogs/golden-retriever' },
  { name: 'German Shepherd', img: 'pet-6', to: '/breeds/dogs/german-shepherd-dog' },
  { name: 'French Bulldog', img: 'pet-7', to: '/breeds/dogs/french-bulldog' },
  { name: 'Labradoodle', img: 'pet-4', to: '/breeds/dogs/labradoodle' },
  { name: 'Pomeranian', img: 'pet-8', to: '/breeds/dogs/pomeranian-dog' },
  { name: 'Beagle', img: 'pet-9', to: '/breeds/dogs/beagle' },
  { name: 'Persian Cat', img: 'pet-10', to: '/breeds/cats/persian-cats' },
  { name: 'Siamese Cat', img: 'pet-11', to: '/breeds/cats/siamese-cat' },
];

const PERKS = [
  { title: 'Fast Delivery', sub: 'Right to your door', to: '/store', Icon: Truck },
  { title: 'Vet Verified', sub: 'Trusted experts', to: '/vets', Icon: BadgeCheck },
  { title: 'AI Pet Assistant', sub: 'Answers 24/7', to: '/chat', Icon: Bot },
  { title: 'Secure Payments', sub: 'Safe checkout', to: '/store', Icon: ShieldCheck },
];

const img = (name: string) => `/brand/${name}.webp`;
const usd = (n: number) => `$${Number(n || 0).toLocaleString('en-US')}`;

/* Section title row used by every panel (icon · heading · subtext · "View All") */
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

/* Promo card with copy and photo in separate columns, so text never covers the photo.
   Phone: photo on top, copy below. Tablet and up: copy left, photo right. */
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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios
      .get(`${API_URL}/products`)
      .then((res) => setProducts(Array.isArray(res.data) ? res.data.slice(0, 12) : []))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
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

  const featured = products.slice(0, 6);
  const arrivals = products.slice(6, 12);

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

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Helmet>
        <title>I Love Pets | Shop &amp; Adopt</title>
      </Helmet>
      <Header />

      <main className="mx-auto w-full max-w-[1680px] flex-grow bg-white pt-[84px] md:pt-[88px]">
        {/* ================= HERO ================= */}
        <section
          className="relative flex min-h-[260px] items-center bg-cream bg-cover bg-no-repeat px-[4%] py-6 md:min-h-[clamp(320px,26vw,430px)]"
          style={{ backgroundImage: `url(${img('hero')})`, backgroundPosition: '55% 13%' }}
        >
          {/* readability wash on small screens */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#fff9eff2] via-[#fff9efc4] to-transparent lg:from-[#fff9efe6] lg:via-[#fff9ef8c] xl:from-[#fff9ef80] xl:via-transparent 2xl:from-transparent" />
          <div className="relative max-w-[640px]">
            <h1 className="ilp-display text-[40px] text-ink sm:text-[52px] md:text-[clamp(52px,5vw,84px)]">
              Shop Everything
              <br />
              <span className="text-brand-600">
                Pets Love <i className="font-serif italic">♡</i>
              </span>
            </h1>
            <p className="my-2 text-[16px] font-semibold leading-tight md:text-[clamp(18px,1.6vw,26px)]">
              Adopt your new best friend.
              <br />
              Shop everything they need.
            </p>

            <div className="my-4 flex flex-col gap-2 sm:flex-row sm:gap-6">
              {[
                { Icon: Truck, b: 'Fast Delivery', s: 'to your doorstep' },
                { Icon: BadgeCheck, b: 'Trusted Brands', s: 'for happy, healthy pets' },
                { Icon: Heart, b: 'A Brighter Tomorrow', s: 'through Pet Adoption' },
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
              <Link to="/store" className="ilp-btn min-w-[150px] text-[16px] md:min-w-[220px] md:text-[22px]">
                Shop Now <ArrowRight size={20} />
              </Link>
              <Link to="/adoption-marketplace" className="ilp-btn-outline min-w-[150px] text-[16px] md:min-w-[220px] md:text-[22px]">
                Find a Pet <PawPrint size={20} className="text-brand-600" />
              </Link>
            </div>
          </div>
        </section>

        {/* ================= CATEGORY CIRCLES ================= */}
        <section aria-label="Shop by category" className="no-scrollbar flex items-start justify-between gap-2 overflow-x-auto border-b border-line px-[1.4%] pb-2 pt-4">
          {CATEGORIES.map((c) => (
            <Link
              key={c.label}
              to={`/store?category=${encodeURIComponent(c.cat)}`}
              className="group w-[9.3%] min-w-[82px] text-center text-[12px] font-semibold leading-tight hover:no-underline md:text-[clamp(12px,1.05vw,17px)]"
            >
              <img
                src={img(c.img)}
                alt=""
                loading="lazy"
                className="mx-auto mb-1.5 aspect-square w-[82%] rounded-full bg-[#f6f3ef] object-contain p-[9%] mix-blend-multiply transition group-hover:scale-105"
              />
              <span className="group-hover:text-brand-600">{c.label}</span>
            </Link>
          ))}
        </section>

        <div className="grid gap-2 p-2 md:p-[0.85%]">
          {/* ================= FEATURED + DEALS ================= */}
          <div className="grid gap-2 xl:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
            <section className="ilp-panel px-2.5 pb-3 md:px-3">
              <PanelTitle
                icon={<Star className="h-7 w-7 fill-brand-600" />}
                title="Featured Products"
                sub="Top-rated essentials for happy, healthy pets"
                to="/store"
              />
              {loading ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-[300px] animate-pulse rounded-md bg-canvas" />
                  ))}
                </div>
              ) : featured.length > 0 ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                  {featured.map((p, i) => (
                    <ProductCard key={p._id} p={p} badge={i === 0 ? 'Best Seller' : i === 1 ? 'Top Pick' : undefined} />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center gap-3 rounded-md bg-canvas py-12 text-center">
                  <Package className="h-10 w-10 text-brand-600" />
                  <p className="font-semibold">Fresh arrivals are on their way.</p>
                  <Link to="/store" className="ilp-btn">Browse the Store</Link>
                </div>
              )}
            </section>

            {/* Deals */}
            <section className="ilp-panel flex min-h-[320px] flex-col sm:min-h-[240px] sm:flex-row xl:min-h-[320px] xl:flex-col">
              <div className="relative z-10 m-5 sm:my-auto sm:w-[44%] sm:shrink-0 xl:m-[5%] xl:w-auto">
                <span className="ilp-badge">LIMITED TIME DEALS</span>
                <h2 className="my-2 font-sans text-[26px] font-extrabold leading-none tracking-[-0.04em] md:text-[30px]">
                  Save on <span className="text-brand-600">Top Pet Brands</span>
                </h2>
                <Link to="/store" className="ilp-btn px-4 py-2 text-[15px]">
                  Shop Deals <ArrowRight size={16} />
                </Link>
              </div>
              <div className="relative min-h-[180px] flex-1 bg-cover" style={{ backgroundImage: `url(${img('promo-2')})`, backgroundPosition: '64% 50%' }}>
                <div className="absolute bottom-[6%] left-[5%] grid aspect-square w-[30%] min-w-[78px] max-w-[120px] -rotate-[13deg] place-content-center rounded-full border-2 border-dashed border-white bg-[#ed0731] text-center font-display text-[clamp(14px,1.4vw,24px)] font-bold leading-none text-white shadow-[2px_4px_0_#b80021] outline outline-[3px] outline-[#ed0731]">
                  HAPPY
                  <br />
                  PETS
                </div>
              </div>
              <div className="flex min-h-[46px] items-center justify-evenly border-t border-line text-[13px] font-bold sm:hidden xl:flex">
                <span className="text-brand-600">HAPPIER PETS</span>
                <span className="text-ink">·</span>
                <span>BRIGHTER DAYS</span>
              </div>
            </section>
          </div>

          {/* ================= ADOPT · BREEDS · GUIDE ================= */}
          <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-[1.42fr_1fr_0.64fr]">
            <section className="ilp-panel px-2.5 pb-3 md:col-span-2 xl:col-span-1">
              <PanelTitle
                icon={<Heart className="h-7 w-7 fill-brand-600" />}
                title="Pets for Adoption"
                sub="Real pets. Real second chances."
                to="/adoption-marketplace"
                linkLabel="View All Pets"
              />
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {ADOPT.map((a) => (
                  <article key={a.title} className="ilp-card flex flex-col p-1.5">
                    <img src={img(a.img)} alt={a.title} loading="lazy" className="aspect-[1.17] w-full rounded-md object-cover" />
                    <h3 className="mx-1 mt-1.5 text-[19px] font-bold">{a.title}</h3>
                    <small className="mx-1 mb-2 block text-[13px] text-[#515151]">{a.sub}</small>
                    <Link to="/adoption-marketplace" className="ilp-btn mt-auto w-full py-1.5 text-[14px]">
                      Adopt Me
                    </Link>
                  </article>
                ))}
              </div>
            </section>

            <section className="ilp-panel px-2.5 pb-3">
              <PanelTitle icon={<PawPrint className="h-7 w-7" />} title="Explore Breed Guides" sub="Temperament, care & facts by breed" to="/breeds/dogs" linkLabel="All Breeds" />
              <div className="grid grid-cols-4 gap-2 text-center">
                {BREEDS.map((b) => (
                  <Link key={b.name} to={b.to} className="group hover:no-underline">
                    <img src={img(b.img)} alt={b.name} loading="lazy" className="mx-auto mb-1 aspect-square w-[86%] max-w-[110px] rounded-full object-cover transition group-hover:scale-105" />
                    <b className="block text-[13px] leading-tight group-hover:text-brand-600 md:text-[14px]">{b.name}</b>
                  </Link>
                ))}
              </div>
            </section>

            <section className="ilp-panel relative min-h-[300px]">
              <img src={img('promo-1')} alt="Golden retriever" className="absolute inset-0 h-full w-full object-cover object-[60%_50%]" />
              <div className="absolute inset-0 bg-gradient-to-r from-[#dff0f1f0] via-[#dff0f1b8] to-transparent xl:from-[#dff0f1cc] xl:via-[#dff0f166]" />
              <div className="relative max-w-[270px] p-6">
                <h2 className="flex items-center gap-1.5 font-display text-[24px] font-bold leading-none">
                  New Pet Parent? <Sparkles className="h-5 w-5 text-[#268abb]" />
                </h2>
                <b className="text-[16px]">We've Got You.</b>
                <ul className="my-3 space-y-1 text-[14px]">
                  {['Expert vet advice', 'Care checklists', 'Product recommendations', 'Training tips', 'Lifelong support'].map((t) => (
                    <li key={t}>
                      <span className="font-bold text-brand-600">✓</span> {t}
                    </li>
                  ))}
                </ul>
                <Link to="/chat" className="ilp-btn px-4 py-2 text-[15px]">
                  Ask Our AI Assistant
                </Link>
              </div>
            </section>
          </div>

          {/* ================= NEW ARRIVALS (live products 7–12) ================= */}
          {arrivals.length > 0 && (
            <section className="ilp-panel px-2.5 pb-3 md:px-3">
              <PanelTitle
                icon={<Sparkles className="h-7 w-7" />}
                title="New Arrivals"
                sub="Fresh picks just landed in the store"
                to="/store"
                linkLabel="Shop All"
              />
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                {arrivals.map((p, i) => (
                  <div key={p._id} className={`flex ${i >= 4 ? 'hidden sm:flex' : ''} [&>article]:w-full`}>
                    <ProductCard p={p} badge={i < 2 ? 'New' : undefined} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* ================= SERVICES ================= */}
          <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-[1.07fr_0.96fr_1.05fr]">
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
                <p className="mt-1 text-[15px] text-[#515151]">Adopt, shop, consult and connect — all in one place.</p>
              </div>
            </div>
            {[
              { Icon: Heart, b: 'Adopt', s: 'Give a pet a second chance', to: '/adoption-marketplace' },
              { Icon: ShoppingCart, b: 'Shop', s: 'Everything they need', to: '/store' },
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
