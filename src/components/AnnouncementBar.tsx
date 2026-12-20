const messages = [
  "FLAT 30% OFF — Season End Sale is LIVE!",
  "Free shipping on orders above PKR 5,000 across Pakistan",
  "Flat PKR 250 delivery charges on orders under PKR 5,000",
  "COD, Bank Transfer & JazzCash / EasyPaisa available",
];

export default function AnnouncementBar() {
  const repeated = [...messages, ...messages];

  return (
    <div className="w-full overflow-hidden bg-[#0B1F3A] text-[#E5E0D6] border-b border-[#E5E0D6]/20 py-2">
      <div className="trs-marquee flex w-max items-center gap-12 whitespace-nowrap text-xs sm:text-[13px] tracking-wide">
        {repeated.map((msg, i) => (
          <span key={i} className="flex items-center gap-12">
            <span>{msg}</span>
            <span className="h-1 w-1 rounded-full bg-[#E5E0D6]/60" />
          </span>
        ))}
      </div>
    </div>
  );
}
