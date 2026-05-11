import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, BrainCircuit, Clock3, DollarSign, ScanSearch } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { auth } from '@/auth';
import { formatNumber, formatPercentage, formatUsd } from '@/lib/utils';
import { getTraceDetail } from '@/server/queries/traces';

export default async function TraceDetailPage({ params }: { params: Promise<{ traceId: string }> }) {
  const session = await auth();
  if (!session?.user?.orgId) {
    redirect('/login');
  }
  const { traceId } = await params;
  const detail = await getTraceDetail(session.user.orgId, traceId);

  if (!detail) {
    notFound();
  }

  const { request, spans, toolCalls, retrievalEvents, evaluations } = detail;
  const estimatedIssueRate = evaluations.filter((evaluation: any) => evaluation.label).length
    ? evaluations.filter((evaluation: any) => evaluation.label).length / evaluations.length
    : 0;

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[radial-gradient(circle_at_top_left,rgba(84,214,185,0.14),transparent_26%),radial-gradient(circle_at_top_right,rgba(45,140,255,0.12),transparent_22%),linear-gradient(180deg,rgba(7,15,25,0.94),rgba(9,20,33,0.9))] px-6 py-6 shadow-glow">
        <div className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.3),transparent)]" />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link href="/traces" className="inline-flex items-center gap-2 text-sm text-accent">
              <ArrowLeft className="h-4 w-4" />
              Back to traces
            </Link>
            <p className="mt-4 eyebrow">Trace dossier</p>
            <h1 className="mt-3 font-display text-4xl font-semibold tracking-[-0.05em] text-white sm:text-5xl">{request.trace_id}</h1>
            <p className="mt-4 max-w-3xl text-base leading-7 text-slate-300">
              {request.project_name} · {request.environment_name} · {request.deployment_name}. Review the full request path, timing, evaluation posture, and supporting context from one operator-grade investigation surface.
            </p>
          </div>
          <Badge variant={request.status === 'success' ? 'success' : request.status === 'hallucinated' ? 'warning' : 'danger'}>{request.status}</Badge>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card><CardBody><div className="flex items-center gap-2 text-sm text-slate-300"><ScanSearch className="h-4 w-4 text-accent" />Tokens</div><p className="mt-3 font-display text-4xl font-semibold tracking-[-0.05em] text-white">{formatNumber(request.total_tokens)}</p></CardBody></Card>
        <Card><CardBody><div className="flex items-center gap-2 text-sm text-slate-300"><Clock3 className="h-4 w-4 text-sky-300" />Latency</div><p className="mt-3 font-display text-4xl font-semibold tracking-[-0.05em] text-white">{request.latency_ms} ms</p></CardBody></Card>
        <Card><CardBody><div className="flex items-center gap-2 text-sm text-slate-300"><DollarSign className="h-4 w-4 text-amber-300" />Cost</div><p className="mt-3 font-display text-4xl font-semibold tracking-[-0.05em] text-white">{formatUsd(request.cost_estimated)}</p></CardBody></Card>
        <Card><CardBody><div className="flex items-center gap-2 text-sm text-slate-300"><BrainCircuit className="h-4 w-4 text-violet-300" />Estimated issue rate</div><p className="mt-3 font-display text-4xl font-semibold tracking-[-0.05em] text-white">{formatPercentage(estimatedIssueRate)}</p></CardBody></Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader title="Request and response" description="Resolved prompt, output, and metadata recorded for this call." />
          <CardBody className="space-y-4">
            <div className="rounded-[1.45rem] border border-white/8 bg-white/[0.04] p-5">
              <p className="text-xs uppercase tracking-[0.18em] text-muted">Prompt</p>
              <pre className="mt-3 whitespace-pre-wrap text-sm text-slate-200">{request.prompt_text}</pre>
            </div>
            <div className="rounded-[1.45rem] border border-white/8 bg-white/[0.04] p-5">
              <p className="text-xs uppercase tracking-[0.18em] text-muted">Response</p>
              <pre className="mt-3 whitespace-pre-wrap text-sm text-slate-200">{request.response_text}</pre>
            </div>
            <div className="rounded-[1.45rem] border border-white/8 bg-white/[0.04] p-5">
              <p className="text-xs uppercase tracking-[0.18em] text-muted">Metadata</p>
              <pre className="mt-3 overflow-x-auto text-xs text-slate-300">{request.metadata}</pre>
            </div>
          </CardBody>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Timeline spans" description="End-to-end trace timing breakdown." />
            <CardBody className="space-y-3">
              {spans.map((span: any, index: number) => (
                <div key={`${span.span_id}-${index}`} className="rounded-[1.45rem] border border-white/8 bg-white/[0.04] p-4">
                  <div className="flex items-center justify-between gap-4">
                    <p className="font-medium text-white">{span.span_name}</p>
                    <Badge>{span.latency_ms} ms</Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted">{span.span_type} · {span.status}</p>
                </div>
              ))}
              {!spans.length ? <p className="text-sm text-muted">No spans recorded for this trace.</p> : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Evaluations" description="Estimated quality and hallucination checks for this response." />
            <CardBody className="space-y-3">
              {evaluations.length ? evaluations.map((evaluation: any, index: number) => (
                <div key={`${evaluation.evaluation_type}-${evaluation.event_id}-${index}`} className="rounded-[1.45rem] border border-white/8 bg-white/[0.04] p-4">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-white">{evaluation.evaluation_type}</p>
                    <Badge variant={evaluation.label ? 'warning' : 'success'}>{evaluation.score}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted">{evaluation.reason}</p>
                </div>
              )) : <p className="text-sm text-muted">No evaluations recorded for this trace yet.</p>}
            </CardBody>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader title="Tool calls" description="External calls and local tooling involved in the response." />
          <CardBody className="space-y-3">
            {toolCalls.length ? toolCalls.map((toolCall: any, index: number) => (
              <div key={`${toolCall.tool_name}-${toolCall.event_id}-${index}`} className="rounded-[1.45rem] border border-white/8 bg-white/[0.04] p-4">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-white">{toolCall.tool_name}</p>
                  <Badge variant={toolCall.tool_status === 'success' ? 'success' : 'danger'}>{toolCall.tool_status}</Badge>
                </div>
                <p className="mt-2 text-sm text-muted">{toolCall.latency_ms} ms</p>
              </div>
            )) : <p className="text-sm text-muted">No tool calls present.</p>}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Retrieval context" description="Retrieved chunks associated with this response." />
          <CardBody className="space-y-3">
            {retrievalEvents.length ? retrievalEvents.map((item: any, index: number) => (
              <div key={`${item.retrieval_id}-${index}`} className="rounded-[1.45rem] border border-white/8 bg-white/[0.04] p-4">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-white">{item.source_id}</p>
                  <Badge>{item.score.toFixed(2)}</Badge>
                </div>
                <p className="mt-2 line-clamp-4 text-sm text-muted">{item.chunk_text}</p>
              </div>
            )) : <p className="text-sm text-muted">No retrieval events present.</p>}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
