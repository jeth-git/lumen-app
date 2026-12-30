import { redirect } from 'next/navigation';
import { RoomView } from '@/components/room-view';
import { getCurrentUser } from '@/lib/auth';
import { readDb } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function RoomPage({ params }: { params: Promise<{ bookingId: string }> }) {
  const { bookingId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect('/signin');

  const db = readDb();
  const booking = db.bookings.find((b) => b.id === bookingId);
  const allowed =
    Boolean(booking) &&
    (user.role === 'admin' || (user.role === 'client' && booking!.clientId === user.id) || (user.role === 'counselor' && booking!.counselorId === user.id));

  if (!booking || !allowed) {
    redirect(user.role === 'admin' ? '/admin' : user.role === 'counselor' ? '/counselor' : '/progress');
  }

  const viewerRole: 'client' | 'counselor' | 'admin' = user.role === 'client' ? 'client' : user.role === 'counselor' ? 'counselor' : 'admin';

  return <RoomView bookingId={booking.id} viewerRole={viewerRole} lang={user.lang || 'en'} userName={user.name} />;
}
