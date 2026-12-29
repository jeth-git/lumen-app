import type { NextRequest } from 'next/server';
import { handleApi } from '@/lib/api';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

type RouteContext = { params: Promise<{ path: string[] }> };

async function dispatch(req: NextRequest, ctx: RouteContext, method: string): Promise<Response> {
  const { path } = await ctx.params;
  const segments = (path || []).map((p) => decodeURIComponent(p));
  return handleApi(req, method, segments);
}

export function GET(req: NextRequest, ctx: RouteContext) {
  return dispatch(req, ctx, 'GET');
}

export function POST(req: NextRequest, ctx: RouteContext) {
  return dispatch(req, ctx, 'POST');
}

export function PATCH(req: NextRequest, ctx: RouteContext) {
  return dispatch(req, ctx, 'PATCH');
}
