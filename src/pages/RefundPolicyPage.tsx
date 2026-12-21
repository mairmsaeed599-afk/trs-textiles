export default function RefundPolicyPage() {
  return (
    <div className="bg-white min-h-screen py-16 px-4 sm:px-6 text-[#374151]">
      <div className="max-w-[700px] mx-auto">
        <h1 className="text-center text-[32px] sm:text-[38px] font-normal tracking-tight text-[#1F2937] mb-12">
          Refund policy
        </h1>

        <div className="space-y-6 text-[14px] leading-[1.75] text-[#4B5563]">
          <p>
            We have a 30-day return policy, which means you have 30 days after receiving your item
            to request a return.
          </p>

          <p>
            To be eligible for a return, your item must be in the same condition that you received
            it, unworn or unused, with tags, and in its original packaging. You&apos;ll also need
            the receipt or proof of purchase.
          </p>

          <p>
            To start a return, you can contact us at{' '}
            <a
              href="mailto:trstextileofficial@gmail.com"
              className="underline underline-offset-4 text-[#374151] hover:text-black"
            >
              trstextileofficial@gmail.com
            </a>
            . Please note that returns will need to be sent to our TRS Textiles address.
          </p>

          <p>
            If your return is accepted, we&apos;ll send you a return shipping label, as well as
            instructions on how and where to send your package. Items sent back to us without first
            requesting a return will not be accepted.
          </p>

          <p>
            You can always contact us for any return question at{' '}
            <a
              href="mailto:trstextileofficial@gmail.com"
              className="underline underline-offset-4 text-[#374151] hover:text-black"
            >
              trstextileofficial@gmail.com
            </a>
            .
          </p>

          <div className="pt-4 space-y-2.5">
            <h2 className="text-[14px] font-semibold text-[#1F2937]">Damages and issues</h2>
            <p>
              Please inspect your order upon reception and contact us immediately if the item is
              defective, damaged or if you receive the wrong item, so that we can evaluate the issue
              and make it right.
            </p>
          </div>

          <div className="pt-4 space-y-3">
            <h2 className="text-[14px] font-semibold text-[#1F2937]">
              Exceptions / non-returnable items
            </h2>
            <p>
              Certain types of items cannot be returned, like perishable goods (such as food,
              flowers, or plants), custom products (such as special orders or personalized items), and
              personal care goods (such as beauty products). We also do not accept returns for
              hazardous materials, flammable liquids, or gases. Please get in touch if you have
              questions or concerns about your specific item.
            </p>
            <p>Unfortunately, we cannot accept returns on sale items or gift cards.</p>
          </div>

          <div className="pt-4 space-y-2.5">
            <h2 className="text-[14px] font-semibold text-[#1F2937]">Exchanges</h2>
            <p>
              The fastest way to ensure you get what you want is to return the item you have, and once
              the return is accepted, make a separate purchase for the new item.
            </p>
          </div>

          <div className="pt-4 space-y-3">
            <h2 className="text-[14px] font-semibold text-[#1F2937]">Refunds</h2>
            <p>
              We will notify you once we&apos;ve received and inspected your return, and let you know
              if the refund was approved or not. If approved, you&apos;ll be automatically refunded on
              your original payment method within 10 business days. Please remember it can take some
              time for your bank or credit card company to process and post the refund too.
            </p>
            <p>
              If more than 15 business days have passed since we&apos;ve approved your return, please
              contact us at{' '}
              <a
                href="mailto:trstextileofficial@gmail.com"
                className="underline underline-offset-4 text-[#374151] hover:text-black"
              >
                trstextileofficial@gmail.com
              </a>
              .
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}