import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import './globals.css';
import { WalletProvider } from '@/components/Wallet';
export const metadata: Metadata = { title: { default: 'CountMeIf', template: '%s · CountMeIf' }, description: 'Say yes only if enough others do. Nobody sees your number.' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#EDF4EA' };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en"><body>
      <a className="skip" href="#main">Skip to the content</a>
      <header className="wrap top-bar"><Link className="brand" href="/">CountMeIf</Link><nav aria-label="Main"><Link href="/create">Create a circle</Link><Link href="/#how">How it works</Link></nav></header>
      <main id="main" tabIndex={-1}><WalletProvider>{children}</WalletProvider></main>
      <footer><div className="wrap stack"><p>A project on BNB Testnet. Not audited and not legally binding. Not affiliated with Primus Labs or GitHub.</p><Link className="tap" href="/limits">What this does not prove</Link></div></footer>
    </body></html>
  );
}
