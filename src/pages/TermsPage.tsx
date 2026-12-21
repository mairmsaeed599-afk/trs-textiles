import { Link } from 'react-router-dom';

export default function TermsPage() {
  return (
    <div className="bg-white min-h-screen py-16 px-4 sm:px-6 text-[#374151]">
      <div className="max-w-[700px] mx-auto">
        <h1 className="text-center text-[32px] sm:text-[38px] font-normal tracking-tight text-[#1F2937] mb-12">
          Terms of service
        </h1>

        <div className="space-y-6 text-[14px] leading-[1.75] text-[#4B5563]">
          <div className="space-y-2.5">
            <h2 className="text-[14px] font-semibold text-[#1F2937]">Overview</h2>
            <p>
              This website is operated by TRS Textiles. Throughout the site, the terms
              &ldquo;we&rdquo;, &ldquo;us&rdquo;, and &ldquo;our&rdquo; refer to TRS Textiles. By
              visiting our store and/or purchasing fabric or apparel from us, you agree to be bound
              by these Terms of Service and all applicable policies referenced herein.
            </p>
          </div>

          <div className="pt-4 space-y-2.5">
            <h2 className="text-[14px] font-semibold text-[#1F2937]">
              Products, Pricing &amp; Availability
            </h2>
            <p>
              All unstitched fabrics, embroidered suits, and seasonal collections are subject to
              availability. We reserve the right to limit quantities, discontinue items, or update
              prices at any time without prior notice.
            </p>
            <p>
              Due to studio lighting, dye lots, and differences in device screens, actual fabric
              colors and textures may vary slightly from product photographs.
            </p>
          </div>

          <div className="pt-4 space-y-2.5">
            <h2 className="text-[14px] font-semibold text-[#1F2937]">
              Orders, Verification &amp; Payment
            </h2>
            <p>
              We reserve the right to refuse, cancel, or hold any order—including orders that appear
              incomplete, duplicated, or placed under suspected misuse. Cash on Delivery (Pakistan
              Only) and supported payment options may require confirmation before dispatch.
            </p>
          </div>

          <div className="pt-4 space-y-2.5">
            <h2 className="text-[14px] font-semibold text-[#1F2937]">Shipping &amp; Delivery</h2>
            <p>
              Delivery timelines are estimates and may vary due to courier operations, weather,
              public holidays, or remote areas. Risk of loss transfers upon delivery to the
              shipping address provided at checkout.
            </p>
          </div>

          <div className="pt-4 space-y-2.5">
            <h2 className="text-[14px] font-semibold text-[#1F2937]">
              Returns, Exchanges &amp; Privacy
            </h2>
            <p>
              Return, exchange, and refund requests are governed by our{' '}
              <Link
                to="/refund-policy"
                className="underline underline-offset-4 text-[#374151] hover:text-black"
              >
                Refund Policy
              </Link>
              . How we collect and handle customer information is detailed in our{' '}
              <Link
                to="/privacy-policy"
                className="underline underline-offset-4 text-[#374151] hover:text-black"
              >
                Privacy Policy
              </Link>
              .
            </p>
          </div>

          <div className="pt-4 space-y-2.5">
            <h2 className="text-[14px] font-semibold text-[#1F2937]">Intellectual Property</h2>
            <p>
              All designs, embroidery patterns, photographs, logos, text, and layouts on this site
              belong to TRS Textiles or its licensors. Reproduction, scraping, or commercial reuse
              without written permission is prohibited.
            </p>
          </div>

          <div className="pt-4 space-y-2.5">
            <h2 className="text-[14px] font-semibold text-[#1F2937]">Limitation of Liability</h2>
            <p>
              To the fullest extent permitted by law, TRS Textiles is not liable for indirect,
              incidental, or consequential damages arising from your use of the website or delays
              outside our reasonable control.
            </p>
          </div>

          <div className="pt-4 space-y-2.5">
            <h2 className="text-[14px] font-semibold text-[#1F2937]">Governing Law &amp; Updates</h2>
            <p>
              These terms are governed by the laws of Pakistan. We may revise these Terms of Service
              periodically; continued use of the site after changes are posted constitutes acceptance.
            </p>
          </div>

          <div className="pt-4 space-y-2.5">
            <h2 className="text-[14px] font-semibold text-[#1F2937]">Contact Information</h2>
            <p>
              Questions about these Terms of Service can be sent to{' '}
              <a
                href="mailto:trstextileofficial@gmail.com"
                className="underline underline-offset-4 text-[#374151] hover:text-black"
              >
                trstextileofficial@gmail.com
              </a>{' '}
              or WhatsApp{' '}
              <a
                href="https://wa.me/923414805407"
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-4 text-[#374151] hover:text-black"
              >
                0341-4805407
              </a>
              .
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}