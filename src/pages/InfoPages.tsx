import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, Clock, CheckCircle2 } from 'lucide-react';
import { apiRequest, formatWhatsAppNumber } from '../api';
import { useStore } from '../context/StoreContext';
import { SafeImage } from '../components/SafeImage';
import { WhatsAppIcon, InstagramIcon, TikTokIcon } from '../components/WhatsAppIcon';

export function AboutPage() {
  return (
    <div>
      <section className="bg-[#0B1F3A] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-xs uppercase tracking-[0.2em] text-[#C9A227] font-medium">Our Heritage</p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold leading-tight">
              Crafting Pakistan’s Finest Unstitched Fabrics
            </h1>
            <p className="text-sm sm:text-base text-white/80 leading-relaxed">
              Built as a dedicated online Pakistani fabric house, TRS TEXTILES bridges traditional
              loom mastery with contemporary seasonal wardrobes for Men, Women, and Kids — delivered directly to your doorstep nationwide.
            </p>
          </div>
          <div className="lg:col-span-6 h-80 overflow-hidden border border-[#C9A227]/30">
            <SafeImage
              src="/src/assets/images/hero_winter_khaddar_1797405949116.jpg"
              alt="TRS Textiles Weaving Atelier"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="bg-white border border-[#E5E0D6] p-7 space-y-3">
          <h2 className="font-serif text-xl font-semibold text-[#0B1F3A]">01. Yarn &amp; Fiber Selection</h2>
          <p className="text-sm text-[#0B1F3A]/75 leading-relaxed">
            Every collection begins with inspected raw fibers — from long-staple Egyptian cotton and 8-pound spun
            Boski silk to breathable 90/70 combed lawn and soft-brushed winter Khaddar.
          </p>
        </div>
        <div className="bg-white border border-[#E5E0D6] p-7 space-y-3">
          <h2 className="font-serif text-xl font-semibold text-[#0B1F3A]">02. Colorfast Dyeing &amp; Embroidery</h2>
          <p className="text-sm text-[#0B1F3A]/75 leading-relaxed">
            Our dye houses formulate rich, fade-resistant seasonal palettes paired with precision Schiffli,
            zari, and resham embroidery designed to retain luster across years of wear.
          </p>
        </div>
        <div className="bg-white border border-[#E5E0D6] p-7 space-y-3">
          <h2 className="font-serif text-xl font-semibold text-[#0B1F3A]">03. Direct-To-Doorstep Delivery</h2>
          <p className="text-sm text-[#0B1F3A]/75 leading-relaxed">
            Whether ordering a single festive velvet 3-piece or family unstitched bundles, every parcel is
            quality-checked, sealed in signature packaging, and dispatched nationwide with COD convenience.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-10">
        <div className="bg-white border border-[#E5E0D6] p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#0B1F3A] mb-1">
              Explore Our Seasonal Collections
            </h2>
            <p className="text-sm text-[#0B1F3A]/70">
              Browse 38+ dedicated fabric subcategories across Men’s, Women’s, and Kids’ lines.
            </p>
          </div>
          <div className="flex gap-3">
            <Link to="/products" className="px-6 py-3 bg-[#0B1F3A] text-white text-sm font-medium">
              Shop Catalog
            </Link>
            <Link to="/contact" className="px-6 py-3 border border-[#0B1F3A] text-[#0B1F3A] text-sm font-medium">
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export function ContactPage() {
  const { storefront, showToast } = useStore();
  const settings = storefront?.settings || {};

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      setSubmitted(true);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
      showToast('Your inquiry has been sent to TRS TEXTILES.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to send inquiry.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
      <div className="mb-10 max-w-2xl">
        <p className="text-xs uppercase tracking-widest text-[#A68218] font-medium mb-1">Customer Concierge</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0B1F3A] mb-2">
          Contact TRS TEXTILES
        </h1>
        <p className="text-sm text-[#0B1F3A]/70">
          Have a question about fabric cutting, sizing, bulk wholesale orders, or an existing shipment? Send us a message below.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 bg-[#0B1F3A] text-white p-8 space-y-6">
          <div>
            <h2 className="font-serif text-2xl font-semibold">Online Customer Support</h2>
            <p className="text-xs text-white/65 mt-1">
              100% online store delivering unstitched fabrics across Pakistan.
            </p>
          </div>
          <div className="space-y-4 text-sm text-white/80">
            <a
              href={`https://wa.me/${formatWhatsAppNumber(settings.whatsapp_number)}?text=${encodeURIComponent(
                'Assalam-o-Alaikum TRS TEXTILES, I have an inquiry.'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-3 hover:text-[#25D366] transition-colors"
            >
              <span className="w-8 h-8 rounded-full bg-[#25D366] text-white flex items-center justify-center shrink-0 mt-0.5">
                <WhatsAppIcon className="w-4 h-4" />
              </span>
              <div>
                <p className="font-semibold text-white">WhatsApp Orders &amp; Chat</p>
                <p className="text-white/85">{settings.whatsapp_number || '0341-4805407'}</p>
              </div>
            </a>

            {settings.support_phone && settings.support_phone !== settings.whatsapp_number && (
              <div className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-full bg-white/10 text-[#C9A227] flex items-center justify-center shrink-0 mt-0.5">
                  <Phone className="w-4 h-4" />
                </span>
                <div>
                  <p className="font-semibold text-white">Support Phone</p>
                  <p>{settings.support_phone}</p>
                </div>
              </div>
            )}

            <a
              href={`mailto:${settings.support_email || 'trstextileofficial@gmail.com'}`}
              className="flex items-start gap-3 hover:text-[#C9A227] transition-colors"
            >
              <span className="w-8 h-8 rounded-full bg-white/10 text-[#C9A227] flex items-center justify-center shrink-0 mt-0.5">
                <Mail className="w-4 h-4" />
              </span>
              <div>
                <p className="font-semibold text-white">Official Email</p>
                <p>{settings.support_email || 'trstextileofficial@gmail.com'}</p>
              </div>
            </a>

            <div className="flex items-start gap-3">
              <span className="w-8 h-8 rounded-full bg-white/10 text-[#C9A227] flex items-center justify-center shrink-0 mt-0.5">
                <Clock className="w-4 h-4" />
              </span>
              <div>
                <p className="font-semibold text-white">Support Hours</p>
                <p>Monday – Saturday: 10:00 AM – 9:00 PM PKT</p>
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-white/15 space-y-3">
            <p className="text-xs uppercase tracking-wider text-[#C9A227] font-semibold">
              Follow TRS TEXTILES
            </p>
            <div className="flex flex-col gap-2.5 text-sm">
              <a
                href={'https://www.instagram.com/trs_textile'}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-3 text-white/85 hover:text-[#C9A227] transition-colors"
              >
                <span className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white flex items-center justify-center shrink-0">
                  <InstagramIcon className="w-4 h-4" />
                </span>
                <span>Instagram — @trs_textile</span>
              </a>
              <a
                href={'https://www.tiktok.com/@trs.textile'}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-3 text-white/85 hover:text-[#C9A227] transition-colors"
              >
                <span className="w-8 h-8 rounded-full bg-black border border-white/25 text-white flex items-center justify-center shrink-0">
                  <TikTokIcon className="w-4 h-4" />
                </span>
                <span>TikTok — @trs.textile</span>
              </a>
              <a
                href="https://www.facebook.com/TRS.TEXTILE"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-3 text-white/85 hover:text-[#C9A227] transition-colors"
              >
                <span className="w-8 h-8 rounded-full bg-[#1877F2] text-white flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                    <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12Z" />
                  </svg>
                </span>
                <span>Facebook — TRS.TEXTILE</span>
              </a>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E5E0D6] p-8">
          {submitted ? (
            <div className="py-10 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-[#166534] mx-auto" />
              <h3 className="font-serif text-2xl text-[#0B1F3A]">Inquiry Received</h3>
              <p className="text-sm text-[#0B1F3A]/70 max-w-md mx-auto">
                Thank you for reaching out to TRS TEXTILES. Your message has been logged in our customer support system and our team will reply shortly.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="px-6 py-2.5 bg-[#0B1F3A] text-white text-xs font-medium cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="font-serif text-2xl font-semibold text-[#0B1F3A] mb-2">Send an Inquiry</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#0B1F3A]/75 mb-1.5">Your Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0B1F3A]/75 mb-1.5">Email Address *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#0B1F3A]/75 mb-1.5">Phone Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0B1F3A]/75 mb-1.5">Subject *</label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Order inquiry, fabric details, wholesale..."
                    className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#0B1F3A]/75 mb-1.5">Message *</label>
                <textarea
                  required
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can our team assist you today?"
                  className="w-full px-3.5 py-2.5 border border-[#E5E0D6] text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="px-7 py-3 bg-[#0B1F3A] text-white text-sm font-semibold hover:bg-[#16325B] disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit Inquiry'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function PolicyPage({ type }: { type: 'privacy' | 'terms' | 'shipping' }) {
  const content = {
    privacy: {
      kicker: 'Legal & Data Protection',
      title: 'Privacy Policy',
      sections: [
        {
          h: '1. Information We Collect',
          p: 'When you browse TRS TEXTILES, register an account, or place an order, we collect only the information required to fulfill your order and support your account — including your name, email address, phone number, shipping address, and order history.',
        },
        {
          h: '2. Security of Account Credentials',
          p: 'Customer and administrator passwords are protected using salted cryptographic hashing (scrypt) and verified exclusively on our servers. We never sell or share customer contact records with third-party marketers.',
        },
        {
          h: '3. Order Fulfillment Partners',
          p: 'Delivery contact information is shared solely with trusted Pakistani courier partners (such as TCS, Leopards, or PostEx) to complete Cash on Delivery and prepaid deliveries.',
        },
      ],
    },
    terms: {
      kicker: 'Store Terms',
      title: 'Terms & Conditions',
      sections: [
        {
          h: '1. Product Representation & Colors',
          p: 'TRS TEXTILES photographs every fabric under controlled studio lighting to represent textures and shades accurately. Subtle variations may appear across individual device displays.',
        },
        {
          h: '2. Pricing & Availability',
          p: 'All prices are listed in Pakistani Rupees (PKR) inclusive of applicable local taxes. Inventory quantities update dynamically when orders are placed.',
        },
        {
          h: '3. Order Verification',
          p: 'For high-value Cash on Delivery orders, our customer care team may confirm delivery details by phone or WhatsApp prior to dispatch.',
        },
      ],
    },
    shipping: {
      kicker: 'Delivery & Care',
      title: 'Shipping & Return Policy',
      sections: [
        {
          h: '1. Nationwide Delivery Across Pakistan',
          p: 'Orders above Rs. 5,000 qualify for complimentary standard shipping nationwide. Orders below the free-shipping threshold incur a flat Rs. 250 delivery charge. Standard transit time is 2–4 working days to major cities and 4–6 working days to remote areas.',
        },
        {
          h: '2. Cash on Delivery & Prepaid Orders',
          p: 'Cash on Delivery (COD) is available across Pakistan. Customers may also choose Direct Bank Transfer (IBFT/Raast), JazzCash/EasyPaisa, or Online Card Gateway checkout.',
        },
        {
          h: '3. 7-Day Exchange & Return Policy',
          p: 'Unstitched fabrics may be exchanged or returned within 7 days of delivery provided the fabric remains uncut, unwashed, and accompanied by original TRS TEXTILES packaging and invoice. To initiate an exchange, contact trstextileofficial@gmail.com with your order number.',
        },
      ],
    },
  }[type];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      <div className="bg-white border border-[#E5E0D6] p-8 sm:p-12 space-y-8">
        <div className="border-b border-[#F1ECE3] pb-6">
          <p className="text-xs uppercase tracking-widest text-[#A68218] font-medium mb-1">
            {content.kicker}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#0B1F3A]">
            {content.title}
          </h1>
          <p className="text-xs text-[#0B1F3A]/55 mt-2">Effective 2026 · TRS TEXTILES Pakistan</p>
        </div>

        <div className="space-y-6">
          {content.sections.map((sec) => (
            <div key={sec.h} className="space-y-2">
              <h2 className="font-serif text-xl font-semibold text-[#0B1F3A]">{sec.h}</h2>
              <p className="text-sm sm:text-[15px] text-[#0B1F3A]/80 leading-relaxed">{sec.p}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
