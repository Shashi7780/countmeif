import type { Metadata } from 'next';
import { AnswerView } from '@/components/AnswerView';
export const metadata: Metadata = { title: 'Your answer' };
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <AnswerView id={(await params).id} />; }
