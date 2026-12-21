import { FormEvent, useState } from 'react';
import { Instagram, Facebook, Youtube, Twitter, Heart, Phone, Mail, Clock, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BRAND_LOGO } from './Header';

const COLUMNS: { title: string; links: { label: string; to: string }[] }[] = [
  {
    title: 'Shop',
    links: [
      { label: 'All Products', to: '/store' },
      { label: 'Food', to: '/store?category=Food' },
      { label: 'Toys', to: '/store?category=Toys' },
      { label: 'Grooming', to: '/store?category=Grooming' },
      { label: 'Health', to: '/store?category=Health' },
    ],
  },
  {
    title: 'Services',
    links: [
      { label: 'Pet Adoption', to: '/adoption-marketplace' },
      { label: 'Breeding Match', to: '/breeding-match' },
      { label: 'Veterinarians', to: '/vets' },
      { label: 'Grooming & Vet', to: '/grooming-vet' },
      { label: 'AI Pet Assistant', to: '/chat' },
    ],
  },
  {
    title: 'Blogs',
    links: [
      { label: 'All Blogs & Guides', to: '/blogs' },
      { label: 'Dog Breeds Guide', to: '/breeds/dogs' },
      { label: 'Cat Breeds Guide', to: '/breeds/cats' },
      { label: 'Dog & Cat Stories', to: '/category/dogs' },
      { label: 'Pet Rescue Stories', to: '/category/pet-rescue' },
    ],
  },
  {
    title: 'Our Company',
    links: [
      { label: 'About ILovePets', to: '/about' },
      { label: 'Scholarship', to: '/scholarship' },
      { label: 'DMCA Policy', to: '/dmca' },
      { label: 'Sell on ILovePets', to: '/contact' },
      { label: 'Contact Us', to: '/contact' },
    ],
  },
];

const SOCIALS = [
  { label: 'Facebook', href: 'https://facebook.com', Icon: Facebook },
  { label: 'Instagram', href: 'https://instagram.com', Icon: Instagram },
  { label: 'X / Twitter', href: 'https://twitter.com', Icon: Twitter },
  { label: 'YouTube', href: 'https://youtube.com', Icon: Youtube },
];

const Footer = () => {
  const year = new Date().getFullYear();
  const [email, setEmail] = useState('');
  const [joined, setJoined] = useState(false);

  const subscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setJoined(true);
    setEmail('');
  };

  return (
    <footer className="mt-auto border-t border-line bg-white">
      <div className="mx-auto grid max-w-[1680px] grid-cols-2 gap-x-6 gap-y-8 px-5 py-10 sm:grid-cols-4 xl:grid-cols-[1.5fr_repeat(4,0.8fr)_1.7fr] xl:gap-[2%] xl:px-[2%] xl:py-8">
        {/* Brand */}
        <div className="col-span-2 sm:col-span-4 xl:col-span-1">
          <Link to="/" className="block w-[220px] max-w-full" aria-label="I Love Pets home">
            <img src={BRAND_LOGO} alt="I Love Pets" className="h-auto w-full object-contain" />
          </Link>
          <p className="mt-3 text-[15px] text-[#4c4c4c]">Pets make life better. We make it easier.</p>
          <ul className="mt-4 space-y-2 text-[14px] text-[#4c4c4c]">
            <li className="flex items-center gap-2.5">
              <Phone size={15} className="shrink-0 text-brand-600" />
              <a href="tel:+18125954033" className="font-bold text-ink hover:text-brand-600">
                +1 (812) 595-4033
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail size={15} className="shrink-0 text-brand-600" />
              <a href="mailto:amishbuiltbuildings@gmail.com" className="break-all hover:text-brand-600">
                amishbuiltbuildings@gmail.com
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <Clock size={15} className="shrink-0 text-[#777]" />
              <span>Mon – Fri: 8:00 AM – 6:00 PM EST</span>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin size={15} className="mt-0.5 shrink-0 text-[#777]" />
              <span>Factory Headquarters, IN &amp; Nationwide Delivery</span>
            </li>
          </ul>
          <div className="mt-4 flex items-center gap-3 text-[#cd1237]">
            {SOCIALS.map(({ label, href, Icon }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="hover:text-brand-800">
                <Icon size={21} />
              </a>
            ))}
          </div>
        </div>

        {/* Link columns */}
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h4 className="mb-2 font-display text-lg font-bold text-ink">{col.title}</h4>
            {col.links.map((l) => (
              <Link key={l.label} to={l.to} className="my-1.5 block text-[15px] text-[#4c4c4c] hover:text-brand-600">
                {l.label}
              </Link>
            ))}
          </div>
        ))}

        {/* Newsletter */}
        <section className="col-span-2 max-w-[460px] sm:col-span-4 xl:col-span-1">
          <h4 className="font-display text-xl font-bold text-ink">Join Our Pack</h4>
          <p className="my-1.5 text-[15px] text-[#4c4c4c]">Get exclusive deals, pet care tips and adoption stories.</p>
          {joined ? (
            <p className="mt-2 rounded-[5px] bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-700">
              Welcome to the pack! ♡ Watch your inbox for treats.
            </p>
          ) : (
            <form onSubmit={subscribe} className="mt-2 flex h-10">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                aria-label="Email address"
                className="w-full min-w-0 rounded-l-[4px] border border-[#ccc] px-3 text-[15px] outline-none focus:border-ink"
              />
              <button type="submit" className="rounded-r-[4px] bg-brand-600 px-4 font-bold text-white hover:bg-brand-700">
                Subscribe
              </button>
            </form>
          )}
          <p className="mt-4 flex items-center gap-2 font-semibold text-[#333]">
            <span className="font-serif text-3xl leading-none text-brand-600">♡</span>
            A kinder world for pets.
          </p>
        </section>
      </div>

      <div className="bg-[#161616] text-[#ddd]">
        <div className="mx-auto flex max-w-[1680px] flex-col items-center justify-between gap-1 px-5 py-3 pb-20 text-xs sm:flex-row sm:pb-3 sm:pr-24 lg:pl-[2.4%]">
          <p>© {year} ILovePets.com. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link to="/privacy" className="hover:text-white">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-white">Terms of Service</Link>
            <Link to="/dmca" className="hover:text-white">DMCA</Link>
            <span className="flex items-center gap-1 font-serif text-base italic">
              For the love of pets <Heart size={14} className="fill-brand-600 text-brand-600" />
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
