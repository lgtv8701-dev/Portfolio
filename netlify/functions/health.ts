import { handleHealth, type FunctionContext } from '../../server/contact-handler.ts';

export default async (req: Request, context: FunctionContext): Promise<Response> =>
  handleHealth(req, process.env, context);

export const config = { path: '/api/health' };
