import { Link } from 'react-router-dom';
import { ArrowRight, Home } from 'lucide-react';
import { DocumentHead } from '../components/seo/DocumentHead';

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-subtle px-4 py-16 text-ink">
      <DocumentHead
        title="Page Not Found | MoneyEstate"
        description="The page you are looking for could not be found on MoneyEstate."
      />

      <div className="apple-card w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center sm:p-10">
        <p className="apple-eyebrow text-accent">404</p>
        <h1 className="apple-title-1 mt-2 text-ink">Page Not Found</h1>
        <p className="mt-3 text-base leading-relaxed text-muted">
          The page you requested may have moved or no longer exists.
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            to="/"
            className="apple-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-accent px-6 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            <Home className="h-4 w-4" />
            Go Home
          </Link>
          <Link
            to="/listings"
            className="apple-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-line bg-surface px-6 py-2.5 text-sm font-semibold text-ink hover:bg-subtle"
          >
            Browse Listings
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
