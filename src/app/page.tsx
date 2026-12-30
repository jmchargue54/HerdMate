import Link from 'next/link';
import {
  ArrowUpRight,
  Leaf,
  PiggyBank,
  ChartNoAxesCombined,
  ShieldCheck,
  ArrowRight,
  Check,
} from 'lucide-react';
import { isConfigured } from '@/lib/supabase/config';
export default function Home() {
  return (
    <div className="landing">
      <header>
        <Link className="brand" href="/">
          <span className="brand-mark">
            <Leaf size={24} />
          </span>
          <span>
            Breed & Show<span className="brand-pro">PRO</span>
          </span>
        </Link>
        <nav>
          <Link href="/sign-in">Sign in</Link>
          <Link href="/sign-in" className="btn btn-primary">
            Get started <ArrowUpRight size={15} />
          </Link>
        </nav>
      </header>
      <main id="main-content">
        <section className="landing-hero">
          <div className="hero-copy">
            <span className="landing-pill">
              <span className="online-dot" />
              FROM THE BARN TO THE SHOW RING
            </span>
            <h1>
              Raise with care.
              <br />
              Show with <em>confidence.</em>
            </h1>
            <p>
              One thoughtful home for your herd records, your animals’ progress, and the season
              ahead.
            </p>
            <div className="flex gap-3 flex-wrap">
              <Link className="btn btn-primary" href={isConfigured() ? '/sign-in' : '/dashboard'}>
                {isConfigured() ? 'Start your farm' : 'Explore the demo'}
                <ArrowRight size={17} />
              </Link>
              <Link className="btn btn-outline" href="#built-for-you">
                Find your fit
              </Link>
            </div>
            <small>
              <Check size={14} />
              Designed for breeders. Built for growing exhibitors.
            </small>
          </div>
          <div className="hero-preview">
            <div className="preview-top">
              <span>
                <Leaf size={17} />
                Cedar Creek Farm
              </span>
              <span>YOUR FARM, CONNECTED</span>
            </div>
            <div className="preview-title">
              A good day to grow.
              <Leaf size={35} />
            </div>
            <div className="preview-stats">
              <div>
                Active animals<strong>08</strong>
              </div>
              <div>
                Growing steadily
                <strong>
                  +2.0 <small>lb/day</small>
                </strong>
              </div>
            </div>
            <div className="preview-animal">
              <span className="animal-avatar avatar-large tone-1">
                <PiggyBank size={65} strokeWidth={1} />
              </span>
              <div>
                <small>READY FOR THE NEXT CHAPTER</small>
                <h3>Meet Scout.</h3>
                <p>Crossbred · BS-104</p>
                <span className="status status-assigned">
                  <span />
                  Show season ahead
                </span>
              </div>
            </div>
            <div className="preview-chart" aria-hidden="true">
              <span style={{ height: '24%' }} />
              <span style={{ height: '33%' }} />
              <span style={{ height: '47%' }} />
              <span style={{ height: '56%' }} />
              <span style={{ height: '67%' }} />
              <span style={{ height: '79%' }} />
              <span style={{ height: '93%' }} />
            </div>
            <div className="preview-caption">
              A little progress, every day.<span>Weight & growth ↗</span>
            </div>
          </div>
        </section>
        <section id="built-for-you" className="audience-section">
          <span className="eyebrow">DIFFERENT ROLES. ONE SHARED STORY.</span>
          <h2>Good records bring us together.</h2>
          <div className="audience-grid">
            <article>
              <PiggyBank size={30} />
              <h3>Manage your herd.</h3>
              <p>
                Keep identities, lineage, health records, and the details that make every animal
                unique in one place.
              </p>
              <Link href="/dashboard">
                For breeders <ArrowUpRight size={16} />
              </Link>
            </article>
            <article>
              <ChartNoAxesCombined size={30} />
              <h3>Prepare for your show.</h3>
              <p>
                Track weight, understand growth, and work toward show day with a clear plan and your
                breeder beside you.
              </p>
              <Link href="/growth">
                For exhibitors <ArrowUpRight size={16} />
              </Link>
            </article>
          </div>
        </section>
        <section className="privacy-banner">
          <ShieldCheck size={32} />
          <div>
            <h3>Your animals. Your records. Clear permissions.</h3>
            <p>
              Farm records stay within the farm. Exhibitors see assigned animals. This initial pilot
              is for adults; messaging remains disabled while youth safeguards are developed.
            </p>
          </div>
        </section>
      </main>
      <footer>
        <span>© {new Date().getFullYear()} HerdMate</span>
        <span>Early development · Adult pilot</span>
        <Link href="/settings">Data & privacy settings</Link>
      </footer>
    </div>
  );
}
