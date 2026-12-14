// PRD §10, N-10. Marks missed sessions as no_show. Called hourly by pg_cron through
// invoke_edge_function. The rule itself lives in public.sweep_no_shows, so a second run is harmless.
import { requireEnv, safeEqual } from '../_shared/guard.ts';

export type SweepResult = { data: unknown; error: { code: string } | null };
export type Deps = { sweep: () => PromiseLike<SweepResult> };

const fail = (code: number, text: string) => new Response(text, { status: code });

export function createHandler({ sweep }: Deps): (req: Request) => Promise<Response> {
  return async (req) => {
    try {
      const sent = req.headers.get('x-cron-secret') ?? '';
      if (!safeEqual(sent, requireEnv('CRON_SECRET'))) return fail(403, 'forbidden');
      if (req.method !== 'POST') return fail(405, 'method not allowed');

      const { data, error } = await sweep();
      if (error) {
        console.error('sweep_no_shows_failed', error.code);
        return fail(500, 'error');
      }
      if (typeof data !== 'number') {
        console.error('sweep_no_shows_failed', 'bad_result');
        return fail(500, 'error');
      }

      return Response.json({ swept: data });
    } catch {
      console.error('sweep_no_shows_failed', 'unexpected');
      return fail(500, 'error');
    }
  };
}
