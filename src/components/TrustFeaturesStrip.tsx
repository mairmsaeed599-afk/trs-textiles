import React from "react";

export function TrustFeaturesStrip() {
  const items = [
    {
      title: "Allow to Open",
      desc: "Check your parcel before payment.",
      svg: (
        <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      ),
    },
    {
      title: "Money Guarantee",
      desc: "Within 7 days for an exchange.",
      svg: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
    },
    {
      title: "Online Support",
      desc: "24 hours a day, 7 days a week",
      svg: (
        <path d="M3 18v-6a9 9 0 0 1 18 0v6M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
      ),
    },
  ];

  return (
    <section className="border-y border-zinc-200 bg-white py-10">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 sm:grid-cols-3">
        {items.map((item) => (
          <div key={item.title} className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#e6e1d3] bg-[#F8F7F3] text-[#0A1F3A]">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-6 w-6">
                {item.svg}
              </svg>
            </div>
            <div>
              <h3 className="text-base font-semibold text-[#0A1F3A]">{item.title}</h3>
              <p className="mt-1 text-sm text-zinc-600">{item.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
