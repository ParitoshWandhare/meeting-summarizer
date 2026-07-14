import { Request, Response } from 'express';
import { authService } from '../services/auth.service';

export const authController = {
  async register(req: Request, res: Response): Promise<void> {
    const result = await authService.register(req.body);
    res.status(201).json({ success: true, message: 'Registration successful', data: result });
  },

  async login(req: Request, res: Response): Promise<void> {
    const result = await authService.login(req.body);
    res.status(200).json({ success: true, message: 'Login successful', data: result });
  },

  async me(req: Request, res: Response): Promise<void> {
    const profile = await authService.getProfile(req.user!.userId);
    res.status(200).json({ success: true, data: profile });
  },
};
