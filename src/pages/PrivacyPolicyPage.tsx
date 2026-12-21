export default function PrivacyPolicyPage() {
  return (
    <div className="bg-white min-h-screen py-16 px-4 sm:px-6 text-[#374151]">
      <div className="max-w-[700px] mx-auto">
        <h1 className="text-center text-[32px] sm:text-[38px] font-normal tracking-tight text-[#1F2937] mb-12">
          Privacy policy
        </h1>

        <div className="space-y-6 text-[14px] leading-[1.75] text-[#4B5563]">
          <div className="space-y-2.5">
            <h2 className="text-[14px] font-semibold text-[#1F2937]">
              General Browsing Information
            </h2>
            <p>
              When you visit our website, we collect and store certain non-personally identifiable
              browsing information. This may include your browser version, domain type, service
              provider, and IP address. We also assess technical aspects such as your ability to
              download and connect to our web pages.
            </p>
            <p>
              This information helps us improve the functionality of our website and enhance your
              browsing experience. It also allows us to better understand visitor behavior so we can
              provide products, services, and features that our customers value and prefer.
            </p>
          </div>

          <div className="pt-4 space-y-2.5">
            <h2 className="text-[14px] font-semibold text-[#1F2937]">Description</h2>
            <p>
              At TRS Textiles, we collect and store customer information solely to improve your
              shopping experience. We do not sell your personal data or credentials to any third party
              under any circumstances.
            </p>
            <p>
              This privacy policy is intended to help you understand the types of information we
              collect during your visit and how we use that information.
            </p>
          </div>

          <div className="pt-4 space-y-2.5">
            <h2 className="text-[14px] font-semibold text-[#1F2937]">Personal Information</h2>
            <p>
              We may collect personal information when you interact with our website. This may
              include your name, email address, mailing address, shipping and billing information,
              and contact number. This information is necessary to:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Process and deliver your orders</li>
              <li>Verify billing details</li>
              <li>Provide customer support</li>
            </ul>
            <p>
              We do not share your name, email, or address with unauthorized third parties.
            </p>
          </div>

          <div className="pt-4 space-y-2.5">
            <h2 className="text-[14px] font-semibold text-[#1F2937]">
              Use of Collected Personal Information
            </h2>
            <p>We use the personal information collected to:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Fulfill and deliver your orders</li>
              <li>Respond to your queries or concerns</li>
              <li>Provide updates about our products, services, promotions, and events</li>
            </ul>
          </div>

          <div className="pt-4 space-y-2.5">
            <h2 className="text-[14px] font-semibold text-[#1F2937]">
              Sharing Information with Third Parties
            </h2>
            <p>
              We may share your information with trusted third-party service providers only for the
              following purposes:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Order fulfillment</li>
              <li>Payment processing</li>
              <li>Website traffic monitoring</li>
              <li>Customer surveys</li>
              <li>Email communication and database management</li>
            </ul>
            <p>
              These service providers are strictly bound by confidentiality agreements and only have
              access to information necessary for performing their specific tasks.
            </p>
          </div>

          <div className="pt-4 space-y-2.5">
            <h2 className="text-[14px] font-semibold text-[#1F2937]">Links to Other Websites</h2>
            <p>
              For your convenience, our website may contain links to third-party websites. Please
              note that TRS Textiles is not responsible for the privacy practices or content of those
              linked sites. We encourage you to review their privacy policies before sharing any
              personal information.
            </p>
          </div>

          <div className="pt-4 space-y-2.5">
            <h2 className="text-[14px] font-semibold text-[#1F2937]">Contact Us</h2>
            <p>
              If you have any questions or concerns regarding our privacy policy, feel free to
              contact us at{' '}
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

          <div className="pt-4 space-y-2.5">
            <h2 className="text-[14px] font-semibold text-[#1F2937]">Color Disclaimer</h2>
            <p>
              Please note that due to lighting conditions during photography, as well as differences
              in screen resolutions and digital device displays, product colors may slightly vary.
              The most vibrant shade visible in the images represents the closest color to the actual
              product.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}