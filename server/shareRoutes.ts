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
    const raw = String(idOrSlug || '').trim();
    if (!raw) return null;

    if (/^\d+$/.test(raw)) {
      const byNumId = await ProductModel.findOne({ id: Number(raw) }).lean();
      if (byNumId) return byNumId;
    }

    if (mongoose.Types.ObjectId.isValid(raw) && /^[a-fA-F0-9]{24}$/.test(raw)) {
      const byObjectId = await ProductModel.findById(raw).lean();
      if (byObjectId) return byObjectId;
    }

    return ProductModel.findOne({ slug: raw }).lean();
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
    } catch (err) {
      console.error('share-link error:', err);
      return res.status(404).json({ error: 'Product not found' });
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

      const filter = product._id ? { _id: product._id } : { id: product.id };
      const updated = await ProductModel.findOneAndUpdate(
        filter,
        { $inc: { share_count: 1 } },
        { new: true, strict: false }
      ).lean();

      return res.json({
        ok: true,
        channel,
        shareCount: Number(updated?.share_count ?? (Number(product.share_count || 0) + 1)),
      });
    } catch (err) {
      console.error('share record error:', err);
      return res.status(500).json({ error: 'Failed to record share' });
    }
  });

  return router;
}