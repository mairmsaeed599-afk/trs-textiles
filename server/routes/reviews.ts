import { Router } from "express";
import { Review } from "../models/Review.js";
import { OrderModel } from "../models.js";
import { ensureDbConnected, getDbError } from "../db.js";

const router = Router();

// Public: only approved (or legacy pre-moderation seeded) reviews, never expose email
const publicReviewFilter = {
  $or: [
    { status: "approved" },
    { status: { $exists: false } },
    { status: null },
  ],
};

router.get("/", async (req, res) => {
  try {
    const connected = await ensureDbConnected();
    if (!connected) {
      return res.status(503).json({
        error: "Reviews service temporarily unavailable. Please retry.",
        retryable: true,
      });
    }

    const ratingParam = String(req.query.rating || "top");
    const productIdParam = req.query.productId ? String(req.query.productId).trim() : "";
    const clauses: Record<string, any>[] = [publicReviewFilter];
    if (productIdParam) {
      const numId = Number(productIdParam);
      clauses.push({
        $or: Number.isFinite(numId)
          ? [{ product_id: numId }, { product_id: productIdParam }]
          : [{ product_id: productIdParam }],
      });
    }
    const queryFilter = clauses.length === 1 ? clauses[0] : { $and: clauses };
    const allReviews = await Review.find(queryFilter)
      .select("name rating comment verified status admin_reply product_id createdAt created_at")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const totalCount = allReviews.length;
    const avgRating =
      totalCount > 0
        ? Number(
            (
              allReviews.reduce((sum, r: any) => sum + Number(r.rating || 0), 0) /
              totalCount
            ).toFixed(1)
          )
        : 0;

    let reviews = allReviews;
    if (ratingParam === "top") {
      reviews = allReviews.filter((r: any) => Number(r.rating) >= 4).slice(0, 30);
    } else if (["1", "2", "3", "4", "5"].includes(ratingParam)) {
      const target = Number(ratingParam);
      reviews = allReviews.filter((r: any) => Number(r.rating) === target).slice(0, 30);
    } else {
      reviews = allReviews.slice(0, 30);
    }

    return res.json({
      reviews,
      avgRating,
      totalCount,
    });
  } catch (err: any) {
    console.error("[GET /api/reviews]", err);
    return res.status(500).json({
      error: "Failed to load reviews",
      detail: getDbError() ? "Database connection error" : "Internal server error",
    });
  }
});

router.post("/", async (req, res) => {
  try {
    const connected = await ensureDbConnected();
    if (!connected) {
      return res.status(503).json({
        error: "Reviews service temporarily unavailable. Please retry.",
        retryable: true,
      });
    }

    const name = String(req.body?.name || "").trim();
    const comment = String(req.body?.comment || "").trim();
    const rating = Number(req.body?.rating);
    const email = req.body?.email
      ? String(req.body.email).trim().toLowerCase()
      : "";

    if (name.length < 2) {
      return res.status(400).json({ error: "Please enter your name." });
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: "Rating must be between 1 and 5." });
    }
    if (comment.length < 10) {
      return res
        .status(400)
        .json({ error: "Review must be at least 10 characters." });
    }

    // Basic duplicate/spam check in last 24h
    if (email) {
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const recentDup = await Review.findOne({
        email,
        createdAt: { $gte: since },
      })
        .select("_id")
        .lean();
      if (recentDup) {
        return res
          .status(429)
          .json({ error: "You have already submitted a review recently." });
      }
    }

    // Verified buyer check against real orders
    let verified = false;
    if (email) {
      const matchedOrder = await OrderModel.findOne({
        customer_email: email,
        order_status: { $ne: "cancelled" },
      })
        .select("_id")
        .lean();
      verified = Boolean(matchedOrder);
    }

    const review = await Review.create({
      name,
      rating,
      comment,
      email: email || undefined,
      verified,
      status: "pending",
    });

    return res.status(201).json({
      ok: true,
      message: "Review submitted for admin approval.",
      review: {
        _id: review._id,
        name: review.name,
        rating: review.rating,
        comment: review.comment,
        verified: review.verified,
        status: review.status,
        createdAt: review.createdAt,
      },
    });
  } catch (err: any) {
    console.error("[POST /api/reviews]", err);
    return res.status(500).json({
      error: "Failed to submit review",
      detail: err?.message || getDbError() || "Unknown DB error",
    });
  }
});

export default router;
