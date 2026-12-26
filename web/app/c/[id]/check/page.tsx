import type { Metadata } from 'next';
import { CheckView } from '@/components/CheckView';
export const metadata: Metadata = { title: 'Check this result' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <CheckView id={(await params).id} />; }
