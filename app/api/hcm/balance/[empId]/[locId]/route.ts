// app/api/hcm/balance/[empId]/[locId]/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { getBalance, debitBalance } from '@/app/api/hcm/_store';

type Params = { params: { empId: string; locId: string } };

function parseFault(req: NextRequest) {
  const fault = req.headers.get('x-hcm-fault') ?? '';
  return {
    delay: parseInt(req.headers.get('x-hcm-delay') ?? '0'),
    silentWrong: fault === 'silent-wrong',
    conflict: fault === 'conflict',
    drop: fault === 'drop',
  };
}

// GET — real-time read of a single balance cell
export async function GET(req: NextRequest, { params }: Params) {
  const fault = parseFault(req);
  if (fault.drop) await new Promise(() => {});
  if (fault.delay) await new Promise(res => setTimeout(res, fault.delay));

  const balance = getBalance(params.empId, params.locId);
  if (!balance) {
    return NextResponse.json({ code: 'INVALID_DIMENSION', message: 'No balance for this employee/location combination' }, { status: 404 });
  }

  if (fault.silentWrong) {
    return NextResponse.json({ ...balance, available: balance.available + 1 });
  }

  return NextResponse.json(balance);
}

// POST — debit (submit time-off request)
export async function POST(req: NextRequest, { params }: Params) {
  const fault = parseFault(req);
  if (fault.drop) await new Promise(() => {});
  if (fault.delay) await new Promise(res => setTimeout(res, fault.delay));

  if (fault.conflict) {
    return NextResponse.json(
      { code: 'CONFLICT', message: 'Request conflicts with an already-approved leave period' },
      { status: 409 }
    );
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body.days !== 'number') {
    return NextResponse.json({ code: 'INVALID_REQUEST', message: 'days is required' }, { status: 400 });
  }

  const result = debitBalance(params.empId, params.locId, body.days);

  if (!result.success) {
    const status = result.code === 'INSUFFICIENT_BALANCE' ? 422 : 404;
    return NextResponse.json({ code: result.code, message: `Insufficient balance. Available: ${result.newBalance}` }, { status });
  }

  if (fault.silentWrong) {
    // Return 200 but with inflated balance (semantic error)
    return NextResponse.json({
      success: true,
      reference: `hcm-ref-${Date.now()}`,
      newBalance: result.newBalance + 1,
      message: 'Debit recorded',
    });
  }

  return NextResponse.json({
    success: true,
    reference: `hcm-ref-${Date.now()}`,
    newBalance: result.newBalance,
    message: 'Debit recorded',
  });
}
