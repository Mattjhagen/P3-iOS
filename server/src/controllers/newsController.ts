import { Request, Response, NextFunction } from 'express';
import { getRssNews } from '../services/rssNewsService';

export const NewsController = {
  getRss: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await getRssNews();
      return res.status(200).json({
        items: result.items,
        cached: result.cached,
      });
    } catch (err) {
      next(err);
    }
  },
};
