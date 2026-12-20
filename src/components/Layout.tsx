import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  User,
  ShoppingBag,
  Heart,
  Menu,
  X,
  ChevronDown,
  Phone,
  Mail,
  Send,
} from 'lucide-react';
import { apiRequest, formatWhatsAppNumber } from '../api';
import { useStore } from '../context/StoreContext';
import { CartDrawer } from './CartDrawer';
import { WhatsAppIcon, InstagramIcon, TikTokIcon } from './WhatsAppIcon';
import { AiAssistantWidget } from './AiAssistantWidget';

const LOGO_URL = '/assets/aistudio/TRS_Textiles_Premium_Fabric_Logo_02e5639d.png';

export function Layout({ children }: { children: React.ReactNode }) {
  const { storefront, user, cartCount, wishlistIds, setCartDrawerOpen, showToast } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedMobileCat, setExpandedMobileCat] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [announcementVisible, setAnnouncementVisible] = useState(true);
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSaving, setNewsletterSaving] = useState(false);

  const categories = storefront?.categories || [];
  const settings = storefront?.settings || {};

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchOpen(false);
    setMobileMenuOpen(false);
    navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setNewsletterSaving(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: newsletterEmail.trim() }),
      });
      setNewsletterEmail('');
      showToast(res.message);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to subscribe.', 'error');
    } finally {
      setNewsletterSaving(false);
    }
  };

  const waHref = `https://wa.me/${formatWhatsAppNumber(settings.whatsapp_number)}?text=${encodeURIComponent(
    'Assalam-o-Alaikum TRS TEXTILES, I would like assistance with your fabric collection.'
  )}`;

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip flex flex-col bg-[#F8F6F2] text-[#0B1F3A]">
      {/* Slim Dismissible Announcement Bar */}
      {announcementVisible && (
        <div className="bg-[#0B1F3A] text-white text-xs border-b border-[#C9A227]/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-9 flex items-center justify-between gap-4">
            <p className="truncate font-normal tracking-wide">
              {settings.announcement_bar || 'Free Delivery Across Pakistan on Orders Above Rs. 5,000'}
            </p>
            <div className="hidden sm:flex items-center gap-5 shrink-0 text-white/85">
              <Link to="/track-order" className="hover:text-[#C9A227] transition-colors whitespace-nowrap">
                Track Order
              </Link>
              <Link to="/contact" className="hover:text-[#C9A227] transition-colors whitespace-nowrap">
                Customer Care
              </Link>
              <button
                type="button"
                onClick={() => setAnnouncementVisible(false)}
                aria-label="Dismiss announcement"
                className="text-white/60 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Sticky Header */}
      <header
        className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E5E0D6] print:hidden"
        onMouseLeave={() => setActiveDropdown(null)}
      >
       {/* Row 1: White Bar — Search (Left), Calligraphy Logo (Center), Account/Wishlist/Bag (Right) */}
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 lg:h-[78px] grid grid-cols-3 items-center gap-2">
          {/* Left: Mobile Menu + Search */}
          <div className="flex items-center gap-1 justify-self-start">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden w-10 h-10 flex items-center justify-center text-[#0B1F3A] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label="Search fabrics and products"
              className="w-10 h-10 flex items-center justify-center text-[#0B1F3A] hover:text-[#C9A227] transition-colors cursor-pointer"
            >
              <Search className="w-5 h-5" strokeWidth={1.6} />
            </button>
          </div>

          {/* Center: TRS Calligraphy Logo Only (ENG Wordmark Removed) */}
          <Link to="/" className="justify-self-center flex items-center justify-center">
            <img
              src={LOGO_URL}
              alt="TRS"
              className="h-12 sm:h-14 lg:h-16 w-auto max-w-[180px] object-contain"
            />
          </Link>

          {/* Right: Account, Wishlist, Bag */}
          <div className="flex items-center gap-1 sm:gap-2 justify-self-end">
            <Link
              to={user ? (user.role === 'admin' ? '/admin' : '/account') : '/login'}
              aria-label={user ? 'My Account' : 'Sign In'}
              className="w-10 h-10 flex items-center justify-center text-[#0B1F3A] hover:text-[#C9A227] transition-colors"
            >
              <User className="w-5 h-5" strokeWidth={1.6} />
            </Link>

            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="relative w-10 h-10 flex items-center justify-center text-[#0B1F3A] hover:text-[#C9A227] transition-colors"
            >
              <Heart className="w-5 h-5" strokeWidth={1.6} />
              {wishlistIds.length > 0 && (
                <span className="absolute top-1.5 right-1 w-4 h-4 rounded-full bg-[#0B1F3A] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label="Open shopping bag"
              className="relative w-10 h-10 flex items-center justify-center text-[#0B1F3A] hover:text-[#C9A227] transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-5 h-5" strokeWidth={1.6} />
              {cartCount > 0 && (
                <span className="absolute top-1.5 right-1 min-w-4 h-4 px-1 rounded-full bg-[#0B1F3A] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Row 2: Deep Navy Blue Category Strip (Centered) */}
        <div className="hidden lg:block bg-[#0B1F3A] text-white border-t border-white/10">
          <nav
            aria-label="Primary navigation"
            className="max-w-7xl mx-auto px-6 h-11 flex items-center justify-center gap-7 text-xs font-medium uppercase tracking-[0.14em]"
          >
            {categories.map((cat) => (
              <div
                key={cat.id}
                className="relative h-full flex items-center"
                onMouseEnter={() => setActiveDropdown(cat.slug)}
              >
                <Link
                  to={`/category/${cat.slug}`}
                  onClick={() => setActiveDropdown(null)}
                  className={`inline-flex items-center gap-1 whitespace-nowrap transition-colors hover:text-[#C9A227] ${
                    location.pathname === `/category/${cat.slug}` ? 'text-[#C9A227]' : 'text-white'
                  }`}
                >
                  {cat.name}
                  <ChevronDown className="w-3 h-3 opacity-70" />
                </Link>
              </div>
            ))}

            <Link
              to="/products"
              className={`whitespace-nowrap transition-colors hover:text-[#C9A227] ${
                location.pathname === '/products' ? 'text-[#C9A227]' : 'text-white'
              }`}
            >
              All Products
            </Link>
            <Link
              to="/new-arrivals"
              className={`whitespace-nowrap transition-colors hover:text-[#C9A227] ${
                location.pathname === '/new-arrivals' ? 'text-[#C9A227]' : 'text-white'
              }`}
            >
              New Arrivals
            </Link>
            <Link
              to="/sale"
              className={`whitespace-nowrap transition-colors hover:text-[#C9A227] ${
                location.pathname === '/sale' ? 'text-[#C9A227]' : 'text-white'
              }`}
            >
              Sale
            </Link>
          </nav>
        </div>
        

        {/* Dynamic Category Mega-Menu Dropdown */}
        {activeDropdown && (
          <div className="hidden lg:block absolute inset-x-0 top-full bg-white border-b border-[#E5E0D6] shadow-xl">
            {categories
              .filter((c) => c.slug === activeDropdown)
              .map((cat) => (
                <div key={cat.id} className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-12 gap-8">
                  <div className="col-span-3 pr-6 border-r border-[#F1ECE3]">
                    <p className="text-xs font-medium text-[#A68218] tracking-wider uppercase mb-2">
                      TRS Textiles Department
                    </p>
                    <h3 className="font-serif text-2xl font-semibold text-[#0B1F3A] mb-2">
                      {cat.name}
                    </h3>
                    <p className="text-sm text-[#0B1F3A]/65 leading-relaxed mb-5">
                      {cat.description}
                    </p>
                    <Link
                      to={`/category/${cat.slug}`}
                      onClick={() => setActiveDropdown(null)}
                      className="inline-flex items-center text-sm font-medium text-[#0B1F3A] border-b border-[#C9A227] pb-0.5 hover:text-[#A68218]"
                    >
                      Explore all {cat.name} →
                    </Link>
                  </div>

                  <div className="col-span-9">
                    <p className="text-xs font-medium text-[#0B1F3A]/50 uppercase tracking-wider mb-4">
                      Fabric &amp; Clothing Subcategories ({cat.subcategories.length})
                    </p>
                    <div className="grid grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-2.5">
                      {cat.subcategories.map((sub) => (
                        <Link
                          key={sub.id}
                          to={`/category/${cat.slug}?subcategory=${encodeURIComponent(sub.slug)}`}
                          onClick={() => setActiveDropdown(null)}
                          className="text-sm text-[#0B1F3A]/80 hover:text-[#A68218] py-1 flex items-center justify-between gap-2 transition-colors"
                        >
                          <span className="truncate">{sub.name}</span>
                          {Number(sub.product_count) > 0 && (
                            <span className="text-[11px] text-[#0B1F3A]/40 tabular-nums">
                              {sub.product_count}
                            </span>
                          )}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
          </div>
        )}

        {/* Inline Search Drawer */}
        {searchOpen && (
          <div className="border-t border-[#E5E0D6] bg-[#F8F6F2] px-4 sm:px-6 py-4">
            <form onSubmit={handleSearch} className="max-w-3xl mx-auto flex gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#0B1F3A]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Boski, Embroidered Lawn, Winter Khaddar, Velvet, Kids Kurta..."
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#E5E0D6] text-sm text-[#0B1F3A] focus:outline-none focus:border-[#0B1F3A]"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 bg-[#0B1F3A] text-white text-sm font-medium hover:bg-[#16325B] cursor-pointer"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="px-3 py-2.5 text-sm text-[#0B1F3A]/65 hover:text-[#0B1F3A] cursor-pointer"
              >
                Cancel
              </button>
            </form>
          </div>
        )}

        {/* Mobile Menu Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#E5E0D6] bg-white max-h-[80vh] overflow-y-auto px-5 py-5 space-y-5">
            <form onSubmit={handleSearch} className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search fabrics..."
                className="flex-1 px-3.5 py-2 border border-[#E5E0D6] text-sm"
              />
              <button type="submit" className="px-4 py-2 bg-[#0B1F3A] text-white text-sm font-medium">
                Go
              </button>
            </form>

            <div className="space-y-3">
              {categories.map((cat) => {
                const isExpanded = expandedMobileCat === cat.slug;
                return (
                  <div key={cat.id} className="border-b border-[#F1ECE3] pb-3">
                    <div className="flex items-center justify-between gap-2">
                      <Link
                        to={`/category/${cat.slug}`}
                        onClick={() => setMobileMenuOpen(false)}
                        className="font-serif text-base font-semibold text-[#0B1F3A] py-1"
                      >
                        {cat.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => setExpandedMobileCat(isExpanded ? null : cat.slug)}
                        aria-label={`Toggle ${cat.name} subcategories`}
                        className="px-2 py-1 text-xs text-[#A68218] font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <span>{isExpanded ? 'Hide' : `All (${cat.subcategories.length})`}</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                        />
                      </button>
                    </div>
                    {isExpanded && (
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 pl-1 pt-2">
                        {cat.subcategories.map((sub) => (
                          <Link
                            key={sub.id}
                            to={`/category/${cat.slug}?subcategory=${encodeURIComponent(sub.slug)}`}
                            onClick={() => setMobileMenuOpen(false)}
                            className="text-xs text-[#0B1F3A]/75 hover:text-[#A68218] py-0.5 truncate"
                          >
                            {sub.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm font-medium pt-1">
              <Link to="/products" onClick={() => setMobileMenuOpen(false)} className="py-1.5">All Products</Link>
              <Link to="/new-arrivals" onClick={() => setMobileMenuOpen(false)} className="py-1.5">New Arrivals</Link>
              <Link to="/featured" onClick={() => setMobileMenuOpen(false)} className="py-1.5">Featured</Link>
              <Link to="/sale" onClick={() => setMobileMenuOpen(false)} className="py-1.5 text-[#8B1E24]">Sale</Link>
              <Link to="/about" onClick={() => setMobileMenuOpen(false)} className="py-1.5">About Us</Link>
              <Link to="/contact" onClick={() => setMobileMenuOpen(false)} className="py-1.5">Contact Us</Link>
              <Link to="/track-order" onClick={() => setMobileMenuOpen(false)} className="py-1.5">Track Order</Link>
              <Link to="/account" onClick={() => setMobileMenuOpen(false)} className="py-1.5">My Account</Link>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Professional Brand Footer */}
      <footer className="bg-[#0B1F3A] text-white/85 border-t border-[#C9A227]/30 mt-20 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <div className="bg-white/95 p-1.5 rounded-md shrink-0">
                <img
                  src={LOGO_URL}
                  alt="TRS TEXTILES"
                  className="h-12 w-auto max-w-[96px] object-contain"
                />
              </div>
              <div>
                <h3 className="font-serif text-xl font-bold text-white tracking-wide">
                  {settings.store_name || 'TRS TEXTILES'}
                </h3>
                <p className="text-xs text-[#C9A227] tracking-wider uppercase">
                  {settings.tagline || 'Premium Unstitched Fabrics'}
                </p>
              </div>
            </div>
            <p className="text-sm text-white/70 leading-relaxed max-w-sm">
              Rooted in Pakistan’s finest weaving heritage, TRS TEXTILES crafts authentic unstitched
              suiting, embroidered lawn, winter Khaddar, royal velvet, and family collections delivered nationwide.
            </p>
            <div className="space-y-2.5 text-xs text-white/80 pt-2">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 hover:text-[#25D366] transition-colors"
              >
                <WhatsAppIcon className="w-4 h-4 text-[#25D366] shrink-0" />
                <span>WhatsApp: {settings.whatsapp_number || '0341-4805407'}</span>
              </a>
              {settings.support_phone && settings.support_phone !== settings.whatsapp_number && (
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-[#C9A227] shrink-0" />
                  <span>{settings.support_phone}</span>
                </div>
              )}
              <a
                href={`mailto:${settings.support_email || 'trstextileofficial@gmail.com'}`}
                className="flex items-center gap-2.5 hover:text-[#C9A227] transition-colors"
              >
                <Mail className="w-4 h-4 text-[#C9A227] shrink-0" />
                <span>{settings.support_email || 'trstextileofficial@gmail.com'}</span>
              </a>
            </div>
          </div>

          {/* Shop Departments */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="font-serif text-base font-semibold text-white">Departments</h4>
            <ul className="space-y-2 text-sm text-white/70">
              {categories.map((c) => (
                <li key={c.id}>
                  <Link to={`/category/${c.slug}`} className="hover:text-[#C9A227] transition-colors">
                    {c.name}
                  </Link>
                </li>
              ))}
              <li><Link to="/products" className="hover:text-[#C9A227] transition-colors">All Products</Link></li>
              <li><Link to="/new-arrivals" className="hover:text-[#C9A227] transition-colors">New Arrivals</Link></li>
              <li><Link to="/featured" className="hover:text-[#C9A227] transition-colors">Featured Collections</Link></li>
              <li><Link to="/sale" className="hover:text-[#C9A227] transition-colors">Sale &amp; Promotions</Link></li>
            </ul>
          </div>

          {/* Customer Care */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="font-serif text-base font-semibold text-white">Customer Care</h4>
            <ul className="space-y-2 text-sm text-white/70">
              <li><Link to="/track-order" className="hover:text-[#C9A227] transition-colors">Track Your Order</Link></li>
              <li><Link to="/account" className="hover:text-[#C9A227] transition-colors">My Account &amp; Orders</Link></li>
              <li><Link to="/wishlist" className="hover:text-[#C9A227] transition-colors">Saved Wishlist</Link></li>
              <li><Link to="/about" className="hover:text-[#C9A227] transition-colors">About TRS Textiles</Link></li>
              <li><Link to="/contact" className="hover:text-[#C9A227] transition-colors">Contact Us</Link></li>
              <li><Link to="/shipping-return-policy" className="hover:text-[#C9A227] transition-colors">Shipping &amp; Return Policy</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-[#C9A227] transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms-conditions" className="hover:text-[#C9A227] transition-colors">Terms &amp; Conditions</Link></li>
            </ul>
          </div>

          {/* Newsletter & Social */}
          <div className="lg:col-span-3 space-y-4">
            <h4 className="font-serif text-base font-semibold text-white">Seasonal Previews</h4>
            <p className="text-xs text-white/70 leading-relaxed">
              Subscribe for early access to new unstitched lawn, Boski, and winter Khaddar launches.
            </p>
            <form onSubmit={handleNewsletterSubmit} className="flex">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Your email address"
                className="flex-1 min-w-0 px-3 py-2 bg-white/10 border border-white/20 text-xs text-white placeholder:text-white/50 focus:outline-none focus:border-[#C9A227]"
              />
              <button
                type="submit"
                disabled={newsletterSaving}
                aria-label="Subscribe to newsletter"
                className="px-3.5 py-2 bg-[#C9A227] text-[#0B1F3A] text-xs font-semibold hover:bg-[#D8B43C] disabled:opacity-50 cursor-pointer flex items-center gap-1"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>

            <div className="pt-2 space-y-2.5">
              <p className="text-xs text-[#C9A227] uppercase tracking-wider font-medium">
                Follow &amp; Connect
              </p>
              <div className="flex flex-col gap-2 text-xs text-white/85">
                <a
                  href={settings.instagram_url || 'https://www.instagram.com/trs_textile'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 hover:text-[#C9A227] transition-colors"
                >
                  <span className="w-7 h-7 rounded-full bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white flex items-center justify-center shrink-0">
                    <InstagramIcon className="w-3.5 h-3.5" />
                  </span>
                  <span>Instagram: @trs_textile</span>
                </a>
                <a
                  href={settings.tiktok_url || 'https://www.tiktok.com/@trs_textile'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 hover:text-[#C9A227] transition-colors"
                >
                  <span className="w-7 h-7 rounded-full bg-black border border-white/25 text-white flex items-center justify-center shrink-0">
                    <TikTokIcon className="w-3.5 h-3.5" />
                  </span>
                  <span>TikTok: @trs_textile</span>
                </a>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 hover:text-[#25D366] transition-colors"
                >
                  <span className="w-7 h-7 rounded-full bg-[#25D366] text-white flex items-center justify-center shrink-0">
                    <WhatsAppIcon className="w-3.5 h-3.5" />
                  </span>
                  <span>WhatsApp: {settings.whatsapp_number || '0341-4805407'}</span>
                </a>
                {settings.facebook_url && (
                  <a
                    href={settings.facebook_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#C9A227] underline underline-offset-4 pl-1"
                  >
                    Facebook
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/55">
            <p>© {new Date().getFullYear()} {settings.store_name || 'TRS TEXTILES'}. All rights reserved.</p>
            <p>Cash on Delivery · Bank Transfer (IBFT/Raast) · JazzCash / EasyPaisa</p>
          </div>
        </div>
      </footer>

      {/* Floating TRS AI Assistant & WhatsApp Concierge Dock */}
      <AiAssistantWidget whatsappNumber={settings.whatsapp_number} />

      <CartDrawer />
    </div>
  );
}
