// app/api/hcm/balances/batch/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { getEmployeeBalances } from '@/app/api/hcm/_store';

function parseFault(req: NextRequest) {
  return {
    delay: parseInt(req.headers.get('x-hcm-delay') ?? '0'),
    silentWrong: req.headers.get('x-hcm-fault') === 'silent-wrong',
    drop: req.headers.get('x-hcm-fault') === 'drop',
  };
}

export async function GET(req: NextRequest) {
  const fault = parseFault(req);
  if (fault.drop) {
    // Never respond — caller will timeout
    await new Promise(() => {});
  }
  if (fault.delay) {
    await new Promise(res => setTimeout(res, fault.delay));
  }

  const empId = req.nextUrl.searchParams.get('employeeId');
  if (!empId) {
    return NextResponse.json({ error: 'employeeId required' }, { status: 400 });
  }

  let balances = getEmployeeBalances(empId);

  if (fault.silentWrong) {
    // Return semantically wrong data: inflate each balance by 1
    balances = balances.map(b => ({ ...b, available: b.available + 1 }));
  }

  return NextResponse.json({
    employeeId: empId,
    balances,
    fetchedAt: new Date().toISOString(),
  });
}
