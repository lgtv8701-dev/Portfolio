import { handleHealth } from '../server/contact-handler.ts';
import { toWebRequest, sendWebResponse, type NodeRequest, type NodeResponse } from '../server/http.ts';

/**
 * Vercel entry for GET /api/health.
 *
 * Vercel exposes the deployment through VERCEL_DEPLOYMENT_ID and the commit
 * through VERCEL_GIT_COMMIT_SHA, both at runtime — unlike Netlify, where
 * COMMIT_REF is build-only. Passing them through as the deploy context keeps
 * the response identical on both hosts.
 */
export default async function handler(req: NodeRequest, res: NodeResponse): Promise<void> {
  const env = process.env;
  const response = handleHealth(
    await toWebRequest(req),
    { ...env, COMMIT_REF: env.COMMIT_REF ?? env.VERCEL_GIT_COMMIT_SHA },
    { deploy: { id: env.VERCEL_DEPLOYMENT_ID } },
  );
  await sendWebResponse(res, response);
}
