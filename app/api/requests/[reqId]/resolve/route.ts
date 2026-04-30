// app/api/requests/[reqId]/resolve/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { resolveRequest } from '@/app/api/hcm/_store';

type Params = { params: { reqId: string } };

export async function POST(req: NextRequest, { params }: Params) {
  const body = await req.json().catch(() => null);
  if (!body || !['approved', 'denied'].includes(body.resolution)) {
    return NextResponse.json({ error: 'resolution must be approved or denied' }, { status: 400 });
  }

  const resolved = resolveRequest(params.reqId, body.resolution, body.managerId ?? 'mgr-1');
  if (!resolved) {
    return NextResponse.json({ error: 'Request not found' }, { status: 404 });
  }

  return NextResponse.json(resolved);
}
