import { auth } from '@/auth';
import { ensureRedis } from '@/server/db/redis';

export const runtime = 'nodejs';

export async function GET() {
  const session = await auth();

  if (!session?.user?.orgId) {
    return new Response('Unauthorized', { status: 401 });
  }

  const encoder = new TextEncoder();
  const baseClient = await ensureRedis();
  const subscriber = baseClient.duplicate();

  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(encoder.encode(`event: ready\ndata: ${JSON.stringify({ orgId: session.user.orgId })}\n\n`));

      await subscriber.subscribe('llmops:live');
      subscriber.on('message', (channel: string, payload: string) => {
        if (channel !== 'llmops:live') {
          return;
        }

        try {
          const parsed = JSON.parse(payload) as { orgId?: string };
          if (parsed.orgId && parsed.orgId !== session.user.orgId) {
            return;
          }
          controller.enqueue(encoder.encode(`event: update\ndata: ${payload}\n\n`));
        } catch {
          controller.enqueue(encoder.encode(`event: update\ndata: ${JSON.stringify({ raw: payload })}\n\n`));
        }
      });
    },
    async cancel() {
      await subscriber.unsubscribe('llmops:live');
      await subscriber.quit();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
