// app/api/hcm/admin/anniversary/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { anniversaryBonus } from '@/app/api/hcm/_store';

export async function POST(req: NextRequest) {
  const empId = req.nextUrl.searchParams.get('empId');
  const bonusStr = req.nextUrl.searchParams.get('bonus') ?? '5';
  if (!empId) {
    return NextResponse.json({ error: 'empId required' }, { status: 400 });
  }
  anniversaryBonus(empId, parseInt(bonusStr));
  return NextResponse.json({ message: `Anniversary bonus of ${bonusStr} days credited to ${empId}` });
}
