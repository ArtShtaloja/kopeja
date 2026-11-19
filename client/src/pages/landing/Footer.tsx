import { Link } from 'react-router-dom';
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
            <p className="mt-4 leading-relaxed">Menaxhimi i fermës për lopët dhe pulat tuaja, në një vend.</p>
          </div>
          <nav aria-label="Lidhjet në fund të faqes" className="grid grid-cols-2 gap-x-12 gap-y-1 sm:grid-cols-3">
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
              Hyr
            </Link>
          </nav>
        </div>
        <p className="mt-10 border-t border-white/10 pt-6 text-sm text-cream-100/55">
          © {new Date().getFullYear()} Kopeja. Të gjitha të drejtat e rezervuara.
        </p>
      </Container>
    </footer>
  );
}
