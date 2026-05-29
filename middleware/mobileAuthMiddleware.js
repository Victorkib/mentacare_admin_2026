import { supabase } from '../config/supabase.js';

/**
 * Validates a Supabase JWT sent by the React Native mobile app.
 * Attaches the Supabase user to req.mobileUser.
 */
export const mobileAuth = async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401);
    return next(new Error('No authorization token provided'));
  }

  const token = header.slice(7);
  try {
    const { data: { user }, error } = await supabase.auth.getUser(token);
    if (error || !user) {
      res.status(401);
      return next(new Error('Invalid or expired token'));
    }
    req.mobileUser = user;
    next();
  } catch (err) {
    res.status(401);
    next(new Error('Token verification failed'));
  }
};
