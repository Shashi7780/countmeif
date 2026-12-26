import type { Metadata } from 'next';
import { CircleView } from '@/components/CircleView';
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> { return { title: `Circle ${(await params).id.slice(0, 18)}` }; }
export default async function Page({ params }: { params: Promise<{ id: string }> }) { return <CircleView id={(await params).id} />; }
