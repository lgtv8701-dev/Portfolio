import { handleHealth } from '../lib/contact-handler.ts';

export default async (req: Request): Promise<Response> => handleHealth(req, process.env);

export const config = { path: '/api/health' };
