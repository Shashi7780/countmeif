'use client';
// No details are shown or sent anywhere: an error text could hold something private.
export default function Broken({ reset }: { reset: () => void }) { return <div className="wrap narrow stack" role="alert"><h1 className="calm">This page stopped working</h1><p>We do not know why. Nothing new was sent. What you already sent is safe on BNB Testnet.</p><button onClick={reset}>Load it again</button></div>; }
