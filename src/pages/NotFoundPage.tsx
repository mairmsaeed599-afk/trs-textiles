import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-24 text-center space-y-5">
      <p className="font-mono text-xs uppercase tracking-[0.25em] text-[#A68218] font-semibold">
        404 · Page Not Found
      </p>
      <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#0B1F3A]">
        This Collection Could Not Be Found
      </h1>
      <p className="text-sm sm:text-base text-[#0B1F3A]/70 max-w-md mx-auto">
        The page or fabric article you are looking for may have moved or is no longer available.
      </p>
      <div className="pt-3 flex flex-wrap justify-center gap-3">
        <Link
          to="/"
          className="px-7 py-3 bg-[#0B1F3A] text-white text-sm font-medium hover:bg-[#16325B] transition-colors"
        >
          Return Home
        </Link>
        <Link
          to="/products"
          className="px-7 py-3 border border-[#0B1F3A] text-[#0B1F3A] text-sm font-medium hover:bg-[#0B1F3A] hover:text-white transition-colors"
        >
          Browse All Fabrics
        </Link>
      </div>
    </div>
  );
}
