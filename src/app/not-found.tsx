import Link from 'next/link';
export default function NotFound() {
  return (
    <main id="main-content" className="error-page">
      <h1>This page wandered off.</h1>
      <p>Let’s get you back to the barn.</p>
      <Link className="btn btn-primary" href="/dashboard">
        Go to overview
      </Link>
    </main>
  );
}
