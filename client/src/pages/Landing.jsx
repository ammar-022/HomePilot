import { Link } from 'react-router-dom';
import Logo from '../components/Logo';
import ImageWithFallback from '../components/ImageWithFallback';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  { icon: 'bi-cash-coin', title: 'Income & expenses', text: 'Record what comes in and what goes out, by category and by family member.', img: '/images/feat-income.jpg' },
  { icon: 'bi-bag', title: 'Purchases', text: 'Keep track of what you buy for the home, with store, quantity and price.', img: '/images/feat-purchases.jpg' },
  { icon: 'bi-box-seam', title: 'Household inventory', text: 'Know what is in your pantry and get alerted before something runs out or expires.', img: '/images/feat-inventory.jpg' },
  { icon: 'bi-piggy-bank', title: 'Savings goals', text: 'Set a target, add money over time and see how far you have come.', img: '/images/feat-savings.jpg' },
  { icon: 'bi-bar-chart-line', title: 'Clear reports', text: 'Monthly charts, category breakdowns and printable summaries from your own records.', img: '/images/feat-reports.jpg' },
  { icon: 'bi-lightbulb', title: 'Practical advice', text: 'Simple recommendations based on your real spending, stock and goals.', img: '/images/feat-advice.jpg' },
];

const TILES = [
  { img: '/images/tile-kitchen.jpg', title: 'Kitchen', text: 'Bills, groceries and supplies' },
  { img: '/images/tile-pantry.jpg', title: 'Pantry', text: 'Stock levels and expiry dates' },
  { img: '/images/tile-produce.jpg', title: 'Fresh food', text: 'Plan what you need to buy' },
  { img: '/images/tile-dining.jpg', title: 'Family', text: 'Everyone in one household' },
];

export default function Landing() {
  const { user } = useAuth();
  return (
    <div className="hp-landing">
      <div className="hp-landing-top">
        <header className="hp-landing-nav">
          <Logo />
          <nav className="hp-landing-links">
            {user ? (
              <Link to="/home" className="btn-hp btn-hp-primary">Open Home</Link>
            ) : (
              <>
                <Link to="/login" className="btn-hp btn-hp-secondary">Login</Link>
                <Link to="/register" className="btn-hp btn-hp-primary">Register</Link>
              </>
            )}
          </nav>
        </header>

        <section className="hp-hero">
          <div className="hp-hero-text">
            <p className="hp-eyebrow">Household management</p>
            <h1>Manage Your Home, The Smarter Way.</h1>
            <p className="hp-hero-lead">
              HomePilot keeps your family's money, shopping and household supplies in one place.
              Track income and expenses, watch your pantry, save towards goals and see exactly where
              your month is going.
            </p>
            <div className="hp-hero-buttons">
              <Link to="/register" className="btn-hp btn-hp-primary btn-hp-lg">Get started</Link>
              <Link to="/login" className="btn-hp btn-hp-secondary btn-hp-lg">Login</Link>
            </div>
          </div>
          <div className="hp-hero-image">
            <ImageWithFallback src="/images/landing-hero-living.jpg" alt="Bright modern sunlit living room" />
          </div>
        </section>
      </div>

      <section className="hp-section">
        <h2>Everything your household needs</h2>
        <div className="row g-3">
          {FEATURES.map((f) => (
            <div className="col-12 col-md-6 col-lg-4" key={f.title}>
              <div className="hp-feature" style={{ '--img': `url('${f.img}')` }}>
                <i className={`bi ${f.icon}`} aria-hidden="true" />
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="hp-section hp-gallery">
        <div className="row g-3 align-items-stretch">
          <div className="col-12 col-md-6">
            <ImageWithFallback src="/images/landing-kitchen.jpg" alt="Modern kitchen with natural sunlight" className="hp-gallery-img" />
          </div>
          <div className="col-12 col-md-6">
            <div className="hp-gallery-text">
              <h2>From the pantry to the budget</h2>
              <p>
                Add the items you keep at home and set a minimum amount for each. When the stock
                gets low, HomePilot tells you, and suggests what to restock.
              </p>
              <ul>
                <li>One household, with every family member included</li>
                <li>Totals always calculated from your saved records</li>
                <li>Runs on your own computer, no paid services</li>
              </ul>
              <Link to="/register" className="btn-hp btn-hp-primary">Create your household</Link>
            </div>
          </div>
        </div>
        <div className="hp-photo-grid mt-3">
          {TILES.map((t) => (
            <div className="hp-photo-tile" key={t.title} style={{ '--img': `url('${t.img}')` }}>
              <div><h3>{t.title}</h3><p>{t.text}</p></div>
            </div>
          ))}
        </div>
        <div className="hp-cta-band">
          <h2>Ready to take control of your home?</h2>
          <p>Create an account and set up your household in a minute.</p>
          <Link to="/register" className="btn-hp btn-hp-primary btn-hp-lg">Register free</Link>
        </div>
      </section>

      <footer className="hp-footer">
        <Logo size="sm" />
        <span>Manage Your Home, The Smarter Way.</span>
        <span className="hp-footer-small">HomePilot - Web Technologies semester project</span>
      </footer>
    </div>
  );
}
