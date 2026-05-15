import { Request, Response, NextFunction } from 'express';

export const getUnreadCount = async (req: Request, res: Response, next: NextFunction) => {
  try {
    res.json({ success: true, count: 0 });
  } catch (error) {
    next(error);
  }
};
