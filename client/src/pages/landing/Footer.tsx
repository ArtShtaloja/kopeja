import { Link } from 'react-router-dom';
import { sq } from '@kopeja/shared';
import { Container } from './Container';
import { Logo } from './Logo';
import { NAV_LINKS } from './content';

export default function Footer() {
  return (
    <footer className="bg-forest-950 py-12 text-cream-100/75">
      <Container>
        <div className="flex flex-col gap-10 md:flex-row md:items-start md:justify-between">
          <div className="max-w-xs">
            <Logo tone="light" />
            <p className="mt-4 leading-relaxed">{sq.landing.footer.tagline}</p>
          </div>
          <nav aria-label={sq.landing.footer.navLabel} className="grid grid-cols-2 gap-x-12 gap-y-1 sm:grid-cols-3">
            {NAV_LINKS.map((l) => (
              <a
                key={l.id}
                href={`#${l.id}`}
                className="flex min-h-11 items-center rounded-md transition-colors outline-none hover:text-cream-50 focus-visible:ring-3 focus-visible:ring-forest-300"
              >
                {l.label}
              </a>
            ))}
            <Link
              to="/hyr"
              className="flex min-h-11 items-center rounded-md font-semibold text-cream-50 outline-none focus-visible:ring-3 focus-visible:ring-forest-300"
            >
              {sq.landing.footer.login}
            </Link>
          </nav>
        </div>
        <p className="mt-10 border-t border-white/10 pt-6 text-sm text-cream-100/55">
          {sq.landing.footer.rights(new Date().getFullYear())}
        </p>
      </Container>
    </footer>
  );
}
