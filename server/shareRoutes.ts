import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';

const ALLOWED_CHANNELS = new Set([
  'copy_link',
  'whatsapp',
  'facebook',
  'x',
  'telegram',
  'native_share',
]);

export function createShareRouter(ProductModel: any) {
  const router = Router();

  const findProduct = async (idOrSlug: string) => {
    const numericId = Number(idOrSlug);
    if (Number.isInteger(numericId) && String(numericId) === idOrSlug) {
      const byNumId = await ProductModel.findOne({ id: numericId }).lean();
      if (byNumId) return byNumId;
    }
    if (mongoose.Types.ObjectId.isValid(idOrSlug)) {
      const byObjectId = await ProductModel.findById(idOrSlug).lean();
      if (byObjectId) return byObjectId;
    }
    return ProductModel.findOne({ $or: [{ slug: idOrSlug }, { id: idOrSlug }] }).lean();
  };

  router.get('/products/:id/share-link', async (req: Request, res: Response) => {
    try {
      const product = await findProduct(req.params.id);
      if (!product) return res.status(404).json({ error: 'Product not found' });

      const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
      const host = (req.headers['x-forwarded-host'] as string) || req.get('host') || 'localhost:5173';
      const slugOrId = product.slug || product.id || product._id;
      const url = `${proto}://${host}/product/${slugOrId}`;
      const title = product.name || product.title || 'TRS Textiles Product';

      return res.json({
        url,
        title,
        text: `${title} - TRS Textiles`,
        shareCount: Number(product.share_count || 0),
      });
    } catch {
      return res.status(500).json({ error: 'Failed to build share link' });
    }
  });

  router.post('/products/:id/share', async (req: Request, res: Response) => {
    try {
      const channel = String(req.body?.channel || 'copy_link');
      if (!ALLOWED_CHANNELS.has(channel)) {
        return res.status(400).json({ error: 'Invalid share channel' });
      }

      const product = await findProduct(req.params.id);
      if (!product) return res.status(404).json({ error: 'Product not found' });

      const updated = await ProductModel.findOneAndUpdate(
        { _id: product._id },
        { $inc: { share_count: 1 } },
        { new: true, projection: { share_count: 1 } }
      ).lean();

      return res.json({
        ok: true,
        channel,
        shareCount: Number(updated?.share_count ?? (Number(product.share_count || 0) + 1)),
      });
    } catch {
      return res.status(500).json({ error: 'Failed to record share' });
    }
  });

  return router;
}