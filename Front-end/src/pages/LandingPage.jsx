import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Heart,
  Home,
  PackageCheck,
  ShieldCheck,
  Shirt,
} from "lucide-react";
import { Link } from "react-router-dom";
import Brand from "../components/Brand.jsx";
import PublicImpactStats from "../components/PublicImpactStats.jsx";

const steps = [
  {
    icon: Shirt,
    title: "Share what you can",
    description: "Tell us what you’re ready to pass on and when pickup works.",
  },
  {
    icon: ShieldCheck,
    title: "Choose a verified partner",
    description: "Find a trusted local NGO or community beneficiary.",
  },
  {
    icon: PackageCheck,
    title: "Follow every handoff",
    description: "Track collection updates from your door to its next home.",
  },
];

export default function LandingPage() {
  return (
    <div className="landing">
      <header className="site-header">
        <div className="site-header__inner">
          <Brand />
          <nav className="site-nav" aria-label="Main navigation">
            <a href="#how-it-works">How it works</a>
            <a href="#our-promise">Our promise</a>
            <Link to="/partners">Community partners</Link>
            <Link to="/ngo/login">NGO portal</Link>
          </nav>
          <div className="site-header__actions">
            <Link className="button button--quiet" to="/auth?mode=login">
              Sign in
            </Link>
            <Link className="button button--primary button--header" to="/auth?mode=register">
              Start donating <ArrowUpRight size={16} />
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="hero page-width">
          <div className="hero__copy">
            <span className="eyebrow"><span className="eyebrow__dot" />A kinder way to pass things on</span>
            <h1>Good things deserve <em>another round.</em></h1>
            <p className="hero__lead">
              Rekindly brings your useful clothes and home essentials to
              verified community partners—with doorstep pickup and updates you
              can follow.
            </p>
            <div className="hero__actions">
              <Link className="button button--primary button--large" to="/auth?mode=register">
                Make your first donation <ArrowRight size={18} />
              </Link>
              <Link className="text-link" to="/partners">
                Explore verified partners <ArrowRight size={16} />
              </Link>
              <Link className="text-link" to="/ngo/register">
                Register your NGO <ArrowRight size={16} />
              </Link>
            </div>
            <div className="hero__trust">
              <div className="avatar-stack" aria-hidden="true">
                <span>R</span><span>A</span><span>M</span><span><Heart size={13} /></span>
              </div>
              <p><strong>Good items, good neighbors.</strong><br />Every pickup has a clear next step.</p>
            </div>
          </div>

          <div className="hero-art" aria-label="Illustration of donated household items ready for collection">
            <div className="hero-art__sun" />
            <div className="hero-art__note hero-art__note--top">
              <span className="hero-art__note-icon"><ShieldCheck size={18} /></span>
              <span><strong>Verified partners</strong><small>Community first</small></span>
            </div>
            <div className="hero-art__circle">
              <div className="hero-art__plant hero-art__plant--one" />
              <div className="hero-art__plant hero-art__plant--two" />
              <div className="hero-art__box">
                <span className="hero-art__box-fold" />
                <Shirt className="hero-art__shirt" size={88} strokeWidth={1.15} />
                <span className="hero-art__box-label">READY FOR A<br />NEW HOME</span>
              </div>
              <div className="hero-art__house"><Home size={21} /></div>
            </div>
            <div className="hero-art__note hero-art__note--bottom">
              <span className="hero-art__check"><Check size={15} /></span>
              <span><strong>Pickup scheduled</strong><small>Your impact, in the loop</small></span>
            </div>
            <span className="hero-art__spark hero-art__spark--one">✳</span>
            <span className="hero-art__spark hero-art__spark--two">✳</span>
          </div>

          <div className="hero__foot">
            <span>Clothing</span><i /><span>Household items</span><i /><span>More life, less waste</span>
          </div>
        </section>

        <section className="promise-strip" id="our-promise">
          <div className="page-width promise-strip__inner">
            <p><ShieldCheck size={19} /> <strong>People over stuff.</strong> Verified recipients are at the heart of every handoff.</p>
            <Link to="/auth?mode=register">Join your local reuse circle <ArrowUpRight size={16} /></Link>
          </div>
        </section>

        <PublicImpactStats />

        <section className="how-section page-width" id="how-it-works">
          <div className="section-heading">
            <span className="eyebrow">From your home to a new one</span>
            <h2>Three small steps.<br /><em>A lot of good.</em></h2>
            <p>We make it simple to give useful things a second life—and easy to see where they go.</p>
          </div>
          <div className="steps-grid">
            {steps.map(({ icon: Icon, title, description }, index) => (
              <article className="step-card" key={title}>
                <div className="step-card__top">
                  <span className="step-card__icon"><Icon size={22} /></span>
                  <span className="step-card__number">0{index + 1}</span>
                </div>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
          <div className="closing-cta">
            <div>
              <span className="eyebrow">Ready when you are</span>
              <h2>Pass it on with care.</h2>
            </div>
            <Link className="button button--light button--large" to="/auth?mode=register">
              Get started <ArrowUpRight size={17} />
            </Link>
          </div>
        </section>
      </main>

      <footer className="site-footer page-width">
        <Brand />
        <p>Less waste. More good in circulation.</p>
        <span>© Rekindly</span>
      </footer>
    </div>
  );
}
