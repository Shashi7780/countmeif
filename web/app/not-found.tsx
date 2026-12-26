import Link from 'next/link';
export default function NotFound() { return <div className="wrap narrow stack"><h1 className="calm">This page does not exist</h1><p>The link may be wrong or cut off.</p><Link className="button" href="/">Go to the start</Link></div>; }
