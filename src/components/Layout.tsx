import { AuthOtpModal } from './AuthOtpModal';
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Search, User, ShoppingBag, Heart, Menu, X, ChevronDown, Phone, Mail, Send } from 'lucide-react';
import { apiRequest, formatWhatsAppNumber } from '../api';
import { useStore } from '../context/StoreContext';
import { CartDrawer } from './CartDrawer';
import { WhatsAppIcon, InstagramIcon, TikTokIcon } from './WhatsAppIcon';
import { AiAssistantWidget } from './AiAssistantWidget';

const LOGO_URL = '/assets/aistudio/TRS_Textiles_Premium_Fabric_Logo_02e5639d.png';

export function Layout({ children }: { children: React.ReactNode }) {
  const { storefront, user, cartCount, wishlistIds, setCartDrawerOpen, showToast, logout } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [otpModalOpen, setOtpModalOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountBtnRef = React.useRef<HTMLButtonElement | null>(null);
  const [accountMenuPos, setAccountMenuPos] = useState<{ top: number; right: number }>({ top: 76, right: 24 });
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
              <div className="flex-1 overflow-hidden mr-4">
                <div className="trs-marquee flex w-max items-center gap-16 whitespace-nowrap">
                  <span>{settings.announcement_bar || 'Free Delivery Across Pakistan on Orders Above Rs. 5,000'}</span>
                  <span>{settings.announcement_bar || 'Free Delivery Across Pakistan on Orders Above Rs. 5,000'}</span>
                  <span>{settings.announcement_bar || 'Free Delivery Across Pakistan on Orders Above Rs. 5,000'}</span>
                  <span>{settings.announcement_bar || 'Free Delivery Across Pakistan on Orders Above Rs. 5,000'}</span>
                </div>
              </div>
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
        className="sticky top-0  bg-white/95 backdrop-blur-sm border-b border-[#E5E0D6] print:hidden relative z-[200] overflow-visible"
        onMouseLeave={() => setActiveDropdown(null)}
      >
       {/* Row 1: White Bar â€” Search (Left), Calligraphy Logo (Center), Account/Wishlist/Bag (Right) */}
        <div className="relative max-w-7xl mx-auto px-3 sm:px-6 h-20 sm:h-24 lg:h-[112px] flex flex-row items-center justify-between gap-3 overflow-visible">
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
          <Link to="/" className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center">
            <img
              src={LOGO_URL}
              alt="TRS"
              className="h-20 sm:h-24 lg:h-[112px] w-auto max-w-[140px] sm:max-w-[280px] lg:max-w-[390px] object-contain object-center block select-none"
            />
          </Link>

          {/* Right: Account, Wishlist, Bag */}
          <div style={{ display: "flex", flexDirection: "row", flexWrap: "nowrap", alignItems: "center", justifyContent: "flex-end", gap: "8px", flexShrink: 0, whiteSpace: "nowrap", marginLeft: "auto" }}>
            <div style={{ position: "relative", display: "inline-flex", alignItems: "center", flexShrink: 0 }}>
              <button
                ref={accountBtnRef}
                type="button"
                aria-label="Account"
                onClick={() => {
                  if (!user) {
                    setOtpModalOpen(true);
                  } else {
                    const rect = accountBtnRef.current?.getBoundingClientRect();
                    if (rect) {
                      setAccountMenuPos({
                        top: Math.round(rect.bottom + 8),
                        right: Math.max(12, Math.round(window.innerWidth - rect.right)),
                      });
                    }
                    setAccountMenuOpen((prev) => !prev);
                  }
                }}
                style={{ flexShrink: 0 }}
                className="relative inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#0B1F3A]/90 transition-colors cursor-pointer"
              >
                {user ? (user.name || user.email || "U").trim().charAt(0).toUpperCase() : <User className="w-4 h-4" strokeWidth={1.8} />}
              </button>
              {user && accountMenuOpen && typeof document !== "undefined" && createPortal(
                <>
                  <div
                    className="fixed inset-0 z-[9998]"
                    onClick={() => setAccountMenuOpen(false)}
                  />
                  <div
                    style={{ top: accountMenuPos.top, right: accountMenuPos.right }}
                    className="fixed z-[99999] w-56 rounded-xl bg-white shadow-xl border border-[#0B1F3A]/15 py-2 text-left"
                  >
                    <div className="px-3.5 py-2 border-b border-[#0B1F3A]/10">
                      <p className="text-xs font-semibold text-[#0B1F3A] truncate">{user.email}</p>
                      <p className="text-[11px] text-[#0B1F3A]/60 capitalize">{user.role || "customer"}</p>
                    </div>
                    <Link
                      to="/account"
                      onClick={() => setAccountMenuOpen(false)}
                      className="block px-3.5 py-2 text-sm text-[#0B1F3A] hover:bg-[#0B1F3A]/5"
                    >
                      My Account
                    </Link>
                    {user.role === "admin" && (
                      <Link
                        to="/admin"
                        onClick={() => setAccountMenuOpen(false)}
                        className="block px-3.5 py-2 text-sm text-[#0B1F3A] hover:bg-[#0B1F3A]/5"
                      >
                        Admin Panel
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        setAccountMenuOpen(false);
                        await logout();
                      }}
                      className="w-full text-left px-3.5 py-2 text-sm text-red-600 hover:bg-red-50"
                    >
                      Sign out
                    </button>
                  </div>
                </>,
                document.body
              )}
            </div>
            <Link
              to="/wishlist"
              aria-label="Wishlist"
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, width: "36px", height: "36px", borderRadius: "9999px" }}
              className="relative hover:bg-[#0B1F3A]/5 transition-colors"
            >
              <Heart className="w-5 h-5 text-[#0B1F3A]" strokeWidth={1.6} />
              {wishlistIds.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#0B1F3A] text-white text-[10px] font-semibold flex items-center justify-center">
                  {wishlistIds.length}
                </span>
              )}
            </Link>
            <button
              type="button"
              aria-label="Cart"
              onClick={() => setCartDrawerOpen(true)}
              style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, width: "36px", height: "36px", borderRadius: "9999px" }}
              className="relative hover:bg-[#0B1F3A]/5 transition-colors"
            >
              <ShoppingBag className="w-5 h-5 text-[#0B1F3A]" strokeWidth={1.6} />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#0B1F3A] text-white text-[10px] font-semibold flex items-center justify-center">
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
                      Explore all {cat.name} â†’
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
      <footer className="bg-[#F4EFE6] text-[#0B1F3A] border-t border-[#DFD7C8] mt-0 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-9">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8 items-start">
            <div className="lg:col-span-4 max-w-sm">
              <h3 className="font-serif text-2xl sm:text-[26px] font-normal text-[#0B1F3A] mb-2">
                Let&rsquo;s get in touch
              </h3>
              <p className="text-sm text-[#4B5563] mb-5">
                Join the TRS Textiles circle for new festive drops, fabric care guides & priority restocks.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const input = e.currentTarget.elements.namedItem('newsletter_email') as HTMLInputElement | null;
                  if (input && input.value.trim()) {
                    input.value = '';
                  }
                }}
                className="space-y-3"
              >
                <div className="flex items-center bg-white border border-[#DFD7C8] px-3.5 h-11 rounded-sm focus-within:border-[#0B1F3A]">
                  <span className="text-[#0B1F3A]/80 mr-3 text-sm" aria-hidden="true">&#9993;</span>
                  <input
                    type="email"
                    name="newsletter_email"
                    required
                    placeholder="Enter your email"
                    className="w-full bg-transparent text-sm text-[#0B1F3A] placeholder:text-[#6B7280] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="px-7 h-10 bg-[#1C1C1C] text-white text-sm font-medium rounded-sm hover:bg-[#0B1F3A] transition-colors cursor-pointer"
                >
                  Subscribe
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 space-y-3">
              <h3 className="font-serif text-lg font-semibold text-[#0B1F3A]">Information</h3>
              <ul className="space-y-2.5 text-sm text-[#374151]">
                <li><Link to="/about" className="hover:text-[#0B1F3A] hover:underline underline-offset-4">About Us</Link></li>
                <li><Link to="/products" className="hover:text-[#0B1F3A] hover:underline underline-offset-4">Search &amp; All Products</Link></li>
                <li><Link to="/refund-policy" className="hover:text-[#0B1F3A] hover:underline underline-offset-4">Refund Policy</Link></li>
                <li><Link to="/terms-conditions" className="hover:text-[#0B1F3A] hover:underline underline-offset-4">Terms of Service</Link></li>
                <li><Link to="/privacy-policy" className="hover:text-[#0B1F3A] hover:underline underline-offset-4">Privacy Policy</Link></li>
              </ul>
            </div>

            <div className="lg:col-span-2 space-y-3">
              <h3 className="font-serif text-lg font-semibold text-[#0B1F3A]">Customer care</h3>
              <ul className="space-y-2.5 text-sm text-[#374151]">
                <li><Link to="/track-order" className="hover:text-[#0B1F3A] hover:underline underline-offset-4">Check Your Order Status</Link></li>
                <li><Link to="/contact" className="hover:text-[#0B1F3A] hover:underline underline-offset-4">Contact Us</Link></li>
</ul>
            </div>

            <div className="lg:col-span-4 space-y-4">
              <h3 className="font-serif text-lg font-semibold text-[#0B1F3A]">Contact us</h3>
              {(() => {
                const igHref = (settings?.instagram_url || 'https://www.instagram.com/trs_textile/').trim();
                const ttHref = (settings?.tiktok_url || 'https://www.tiktok.com/@trs.textile').trim();
                const fbHref = 'https://www.facebook.com/TRS.TEXTILE';
                const cleanWa = formatWhatsAppNumber(settings?.whatsapp_number || '923414805407') || '923414805407';
                const waLink = `https://wa.me/${cleanWa}`;
                return (
                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href={igHref}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Instagram"
                      title="Instagram"
                      className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white flex items-center justify-center shrink-0 shadow-xs hover:scale-105 transition-transform"
                    >
                      <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
                        <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3Z" />
                      </svg>
                    </a>
                    <a
                      href={ttHref}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="TikTok"
                      title="TikTok"
                      className="w-10 h-10 rounded-full bg-[#111827] text-white flex items-center justify-center shrink-0 shadow-xs hover:scale-105 transition-transform"
                    >
                      <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
                        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1Z" />
                      </svg>
                    </a>
                    <a
                      href={fbHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Facebook"
                      title="Facebook"
                      className="w-10 h-10 rounded-full bg-[#1877F2] text-white flex items-center justify-center shrink-0 shadow-xs hover:scale-105 transition-transform"
                    >
                      <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
                        <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12Z" />
                      </svg>
                    </a>
                    <a
                      href={waLink}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="WhatsApp"
                      title="WhatsApp"
                      className="w-10 h-10 rounded-full bg-[#25D366] text-white flex items-center justify-center shrink-0 shadow-xs hover:scale-105 transition-transform"
                    >
                      <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
                        <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2m5.82 14.17c-.24.68-1.4 1.3-1.93 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.38-.15-.2-1.18-1.57-1.18-3 0-1.43.75-2.13 1.02-2.42.27-.29.59-.36.79-.36.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.58.82 2 .89 2.15.07.15.12.32.02.52-.1.2-.15.32-.3.5-.15.18-.31.4-.45.54-.15.15-.3.31-.13.6.17.29.76 1.25 1.63 2.02 1.12 1 2.06 1.31 2.35 1.46.29.15.46.12.63-.07.17-.2.73-.85.92-1.14.2-.29.39-.24.66-.14.27.1 1.71.81 2 .95.29.15.49.22.56.34.07.12.07.7-.17 1.38Z" />
                      </svg>
                    </a>
                  </div>
                );
              })()}
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "row", flexWrap: "nowrap", alignItems: "center", justifyContent: "flex-end", gap: "8px", flexShrink: 0, whiteSpace: "nowrap", marginLeft: "auto" }}>
            <p>&copy; {new Date().getFullYear()} TRS Textiles. All rights reserved.</p>
          </div>
        </div>
      </footer>

      {/* Floating TRS AI Assistant & WhatsApp Concierge Dock */}
      <AiAssistantWidget whatsappNumber={settings.whatsapp_number} />

      <CartDrawer />

      <AuthOtpModal open={otpModalOpen} onClose={() => setOtpModalOpen(false)} />
      </div>
  );
}



