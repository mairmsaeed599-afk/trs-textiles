import { Router } from "express";
import { Review } from "../models/Review.js";
import { initDatabase, getDbError } from "../db.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    await initDatabase();

    const ratingParam = String(req.query.rating || "top");
    const allReviews = await Review.find({})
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
