/**
 * Node request/response <-> Web Request/Response.
 *
 * The handlers are written against the Web platform. Netlify Functions v2
 * passes that natively; Vercel's Node runtime passes Node's own objects. This
 * is the only thing standing between the two, so there is still one
 * implementation of the API rather than one per host.
 *
 * The Node shapes are described structurally rather than imported from
 * @types/node: only four members are touched, and adding Node's full type
 * surface alongside the DOM lib causes more trouble than it saves.
 */
export type NodeRequest = AsyncIterable<Uint8Array> & {
  method?: string;
  url?: string;
  headers: Record<string, string | string[] | undefined>;
};

export type NodeResponse = {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(body?: Uint8Array): void;
};

/** Collect a Node request into a Web Request. */
export async function toWebRequest(req: NodeRequest, origin = 'http://localhost'): Promise<Request> {
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    // A repeated header arrives as an array; join rather than drop the rest.
    headers.set(name, Array.isArray(value) ? value.join(', ') : value);
  }

  const method = req.method ?? 'GET';
  // An ArrayBuffer rather than a Uint8Array: BodyInit accepts the buffer
  // directly, and a typed array over a generic ArrayBufferLike does not match.
  let body: ArrayBuffer | undefined;
  if (method !== 'GET' && method !== 'HEAD') {
    const chunks: Uint8Array[] = [];
    let length = 0;
    for await (const chunk of req) { chunks.push(chunk); length += chunk.length; }
    body = new ArrayBuffer(length);
    const out = new Uint8Array(body);
    let at = 0;
    for (const chunk of chunks) { out.set(chunk, at); at += chunk.length; }
  }

  return new Request(new URL(req.url ?? '/', origin), { method, headers, body });
}

/** Write a Web Response out through a Node response. */
export async function sendWebResponse(res: NodeResponse, response: Response): Promise<void> {
  res.statusCode = response.status;
  response.headers.forEach((value, name) => res.setHeader(name, value));
  res.end(new Uint8Array(await response.arrayBuffer()));
}
