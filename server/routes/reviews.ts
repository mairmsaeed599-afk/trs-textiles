import { Router } from "express";
import { Review } from "../models/Review.js";
import { initDatabase, getDbError } from "../db.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    await initDatabase();

    const ratingParam = String(req.query.rating || "top");
    const filter: Record<string, unknown> = {};

    if (ratingParam === "top") {
      filter.rating = { $in: [4, 5] };
    } else if (["1", "2", "3", "4", "5"].includes(ratingParam)) {
      filter.rating = Number(ratingParam);
    }

    const [reviews, stats] = await Promise.all([
      Review.find(filter).sort({ createdAt: -1 }).limit(30).lean(),
      Review.aggregate([
        {
          $group: {
            _id: null,
            avgRating: { $avg: "$rating" },
            totalCount: { $sum: 1 },
          },
        },
      ]),
    ]);

    const summary = stats[0] || { avgRating: 0, totalCount: 0 };

    return res.json({
      reviews,
      avgRating: Number((summary.avgRating || 0).toFixed(1)),
      totalCount: summary.totalCount || 0,
    });
  } catch (err: any) {
    console.error("[GET /api/reviews]", err);
    return res.status(500).json({
      error: "Failed to load reviews",
      detail: err?.message || getDbError() || "Unknown DB error",
    });
  }
});

router.post("/", async (req, res) => {
  try {
    await initDatabase();

    const name = String(req.body?.name || "").trim();
    const comment = String(req.body?.comment || "").trim();
    const rating = Number(req.body?.rating);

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

    const review = await Review.create({
      name,
      rating,
      comment,
      email: req.body?.email
        ? String(req.body.email).trim().toLowerCase()
        : undefined,
      verified: true,
    });

    return res.status(201).json({
      ok: true,
      review: {
        _id: review._id,
        name: review.name,
        rating: review.rating,
        comment: review.comment,
        verified: review.verified,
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

