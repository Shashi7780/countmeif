import type { Metadata } from 'next';
import { CreateView } from '@/components/CreateView';
export const metadata: Metadata = { title: 'Create a circle' };
export default function Page() { return <CreateView />; }
