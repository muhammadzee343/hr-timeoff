// app/api/requests/route.ts — ExampleHR request management

import { NextRequest, NextResponse } from 'next/server';
import { saveRequest, getRequests, resolveRequest, debitBalance, creditBalance } from '@/app/api/hcm/_store';
import type { TimeOffRequest } from '@/types/hcm';

// GET — list pending requests (manager view)
export async function GET(req: NextRequest) {
  const requests = getRequests();
  return NextResponse.json(requests);
}

// POST — submit a new time-off request
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: 'Invalid body' }, { status: 400 });

  const { employeeId, employeeName, locationId, locationName, days, startDate, endDate, reason } = body;

  // Forward to HCM debit
  const debit = debitBalance(employeeId, locationId, days);
  if (!debit.success) {
    return NextResponse.json(
      { code: debit.code, message: `Insufficient balance. Available: ${debit.newBalance}` },
      { status: 422 }
    );
  }

  const request: TimeOffRequest = {
    id: `req-${Date.now()}`,
    employeeId,
    employeeName,
    locationId,
    locationName,
    days,
    startDate,
    endDate,
    reason,
    status: 'pending-manager',
    submittedAt: new Date().toISOString(),
  };

  saveRequest(request);
  return NextResponse.json(request, { status: 201 });
}
