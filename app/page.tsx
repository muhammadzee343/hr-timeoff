// app/page.tsx — Root redirect to employee dashboard
import { redirect } from 'next/navigation';

export default function RootPage() {
  redirect('/dashboard');
}
