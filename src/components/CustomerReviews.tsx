import React, { useEffect, useState } from "react";

interface ReviewItem {
  _id: string;
  name: string;
  rating: number;
  comment: string;
  verified?: boolean;
}

const FILTERS = [
  { key: "top", label: "All Top Reviews" },
  { key: "5", label: "5 Stars" },
  { key: "4", label: "4 Stars" },
  { key: "3", label: "3 Stars" },
  { key: "all", label: "All Reviews" },
];

export function CustomerReviews({ userEmail }: { userEmail?: string | null }) {
  const [filter, setFilter] = useState("top");
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [avgRating, setAvgRating] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function fetchReviews(key: string) {
    setLoading(true);
    try {
      const res = await fetch(`/api/reviews?rating=${key}`);
      const data = await res.json();
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
      setAvgRating(Number(data.avgRating || 0));
      setTotalCount(Number(data.totalCount || 0));
    } catch {
      setReviews([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchReviews(filter);
  }, [filter]);

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          rating,
          comment,
          email: userEmail || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || "Could not submit review");
        return;
      }
      setName("");
      setRating(5);
      setComment("");
      setSuccess(data?.message || "Review submitted for admin approval.");
      setOpen(false);
      await fetchReviews(filter);
    } catch {
      setError("Network error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="bg-[#F8F7F3] py-16">
      <div className="mx-auto max-w-6xl px-4">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B9A05B]">
            Loved by our customers
          </p>
          <h2 className="mt-2 font-sans text-3xl font-semibold text-[#0A1F3A]">
            What Our Customers Say
          </h2>

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium ${
                  filter === f.key
                    ? "bg-[#0A1F3A] text-white"
                    : "border border-zinc-300 bg-white text-[#0A1F3A]"
                }`}
              >
                {f.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="rounded-full border border-[#B9A05B] bg-white px-4 py-1.5 text-xs font-semibold text-[#0A1F3A]"
            >
              + Write a Review
            </button>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {loading ? (
            <p className="col-span-full text-center text-sm text-zinc-500">Loading...</p>
          ) : reviews.length === 0 ? (
            <p className="col-span-full rounded-xl bg-white p-8 text-center text-sm text-zinc-500">
              No reviews yet.
            </p>
          ) : (
            reviews.map((r) => (
              <article key={r._id} className="rounded-2xl border border-zinc-200 bg-white p-6">
                <div className="text-[#C9A227]">
                  {"\u2605".repeat(r.rating)}
                  <span className="text-zinc-300">{"\u2605".repeat(5 - r.rating)}</span>
                </div>
                <p className="mt-3 text-sm text-zinc-700">&ldquo;{r.comment}&rdquo;</p>
                <div className="mt-5 border-t border-zinc-100 pt-3 text-xs font-semibold text-[#0A1F3A]">
                  {r.name} · <span className="font-normal text-zinc-500">Verified Customer</span>
                </div>
              </article>
            ))
          )}
        </div>

        {totalCount > 0 && (
          <p className="mt-8 text-center text-xs text-zinc-600">
            Rated <strong>{avgRating}/5</strong> based on <strong>{totalCount}</strong> reviews
          </p>
        )}
          {success && <p className="mt-4 text-center text-xs font-medium text-emerald-700">{success}</p>}
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
          onClick={() => setOpen(false)}
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-[#0A1F3A]">Write a Review</h3>
            <form onSubmit={submitReview} className="mt-4 space-y-3">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-xl border border-zinc-300 px-3 py-2.5 text-sm"
              />
              <div className="flex gap-1 text-2xl">
                {[1, 2, 3, 4, 5].map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setRating(s)}
                    className={s <= rating ? "text-[#C9A227]" : "text-zinc-300"}
                  >
                    {"\u2605"}
                  </button>
                ))}
              </div>
              <textarea
                required
                rows={4}
                maxLength={500}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Write your review..."
                className="w-full rounded-xl border border-zinc-300 px-3 py-2.5 text-sm"
              />
              {error && <p className="text-xs text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-[#0A1F3A] py-2.5 text-sm font-semibold text-white"
              >
                {saving ? "Submitting..." : "Submit Review"}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default CustomerReviews;
