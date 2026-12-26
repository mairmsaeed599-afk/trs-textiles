"use client";

import React, { useEffect, useState } from "react";
import { Star } from "lucide-react";

interface ReviewItem {
  _id: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface ProductReviewsProps {
  productId: string;
  orderId?: string;
  defaultName?: string;
}

export default function ProductReviews({
  productId,
  orderId,
  defaultName = "",
}: ProductReviewsProps) {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [customerName, setCustomerName] = useState(defaultName);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    async function loadReviews() {
      try {
        const res = await fetch(`/api/reviews?productId=${productId}`);
        const data = await res.json();
        if (res.ok) {
          setReviews(data.reviews || []);
          setAverageRating(data.averageRating || 0);
          setTotal(data.total || 0);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadReviews();
  }, [productId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          orderId,
          customerName,
          rating,
          comment,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setFeedback({
          type: "error",
          text: data.error || "Something went wrong",
        });
      } else {
        setFeedback({
          type: "success",
          text:
            data.message ||
            "Thank you! Your review is pending admin approval.",
        });
        setComment("");
        setRating(5);
      }
    } catch {
      setFeedback({ type: "error", text: "Network error. Please try again." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="reviews"
      className="mt-12 border-t border-slate-200 pt-10 max-w-4xl mx-auto"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-6">
        <h2 className="text-2xl font-semibold text-slate-900">
          Customer Reviews
        </h2>
        <div className="flex items-center gap-2 text-slate-700">
          <div className="flex">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`w-4 h-4 ${
                  star <= Math.round(averageRating)
                    ? "fill-blue-600 text-blue-600"
                    : "text-slate-300"
                }`}
              />
            ))}
          </div>
          <span className="font-medium">{averageRating || "0.0"}</span>
          <span className="text-sm text-slate-500">({total} reviews)</span>
        </div>
      </div>

      {/* Write a Review Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-slate-50 border border-slate-200 rounded-xl p-5 mb-8 space-y-4"
      >
        <h3 className="text-base font-semibold text-slate-800">
          Write a Review
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Your Name
            </label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="e.g., Ayesha Khan"
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Rating
            </label>
            <div className="flex items-center gap-1 pt-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="focus:outline-none"
                  aria-label={`Rate ${star} stars`}
                >
                  <Star
                    className={`w-6 h-6 transition ${
                      star <= rating
                        ? "fill-blue-600 text-blue-600"
                        : "text-slate-300 hover:text-blue-400"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Your Review
          </label>
          <textarea
            required
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your experience with the fabric quality, color, or delivery..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>

        {feedback && (
          <p
            className={`text-sm font-medium ${
              feedback.type === "success" ? "text-green-700" : "text-red-600"
            }`}
          >
            {feedback.text}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60 transition"
        >
          {submitting ? "Submitting..." : "Submit Review"}
        </button>
      </form>

      {/* Approved Reviews List */}
      {loading ? (
        <p className="text-sm text-slate-500">Loading reviews...</p>
      ) : reviews.length === 0 ? (
        <p className="text-sm text-slate-500">
          No reviews yet. Be the first to review this product!
        </p>
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <div
              key={rev._id}
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-slate-900 text-sm">
                  {rev.customerName}
                </span>
                <span className="text-xs text-slate-400">
                  {new Date(rev.createdAt).toLocaleDateString()}
                </span>
              </div>
              <div className="flex mb-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-3.5 h-3.5 ${
                      star <= rev.rating
                        ? "fill-blue-600 text-blue-600"
                        : "text-slate-200"
                    }`}
                  />
                ))}
              </div>
              <p className="text-sm text-slate-700">{rev.comment}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}