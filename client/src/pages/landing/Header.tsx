import { useEffect, useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { sq } from '@kopeja/shared';
import { Button } from '@/components/ui/button';
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { Container } from './Container';
import { Logo } from './Logo';
import { NAV_LINKS } from './content';
import { prefersReducedMotion } from './useReveal';

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /** Scrolls after the mobile sheet has closed (the sheet locks body scroll while open). */
  const goTo = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    setMenuOpen(false);
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start',
      });
    }, 220);
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-40 w-full transition-[background-color,box-shadow,border-color] duration-300',
        scrolled
          ? 'border-b border-border/80 bg-cream-100/90 shadow-[0_6px_24px_-16px_oklch(0.3_0.05_150/0.35)] backdrop-blur-md'
          : 'border-b border-transparent bg-cream-100/0',
      )}
    >
      <Container className="flex h-16 items-center justify-between gap-4 sm:h-[4.5rem]">
        <a href="#top" aria-label={sq.landing.header.homeLabel} className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/60">
          <Logo />
        </a>

        <nav aria-label={sq.landing.header.navLabel} className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((l) => (
            <a
              key={l.id}
              href={`#${l.id}`}
              className="rounded-lg px-3.5 py-2 text-[0.95rem] font-medium text-forest-900/80 transition-colors outline-none hover:bg-forest-100 hover:text-forest-900 focus-visible:ring-3 focus-visible:ring-ring/60"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Button asChild className="px-6">
            <Link to="/hyr">{sq.landing.header.login}</Link>
          </Button>

          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label={sq.landing.header.openMenu}>
                <Menu className="size-6" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" showCloseButton={false} className="w-[86%] max-w-sm gap-0 bg-cream-50 p-0">
              <SheetHeader className="flex-row items-center justify-between border-b border-border p-4">
                <SheetTitle className="sr-only">{sq.landing.header.menuTitle}</SheetTitle>
                <SheetDescription className="sr-only">{sq.landing.header.menuDescription}</SheetDescription>
                <Logo />
                <SheetClose asChild>
                  <Button variant="ghost" size="icon" aria-label={sq.landing.header.closeMenu}>
                    <X className="size-6" />
                  </Button>
                </SheetClose>
              </SheetHeader>
              <nav aria-label={sq.landing.header.navLabel} className="flex flex-col p-3">
                {NAV_LINKS.map((l) => (
                  <a
                    key={l.id}
                    href={`#${l.id}`}
                    onClick={(e) => goTo(e, l.id)}
                    className="flex h-14 items-center rounded-xl px-4 font-heading text-xl font-medium text-forest-900 transition-colors outline-none hover:bg-forest-100 focus-visible:ring-3 focus-visible:ring-ring/60"
                  >
                    {l.label}
                  </a>
                ))}
              </nav>
              <div className="mt-auto p-5 pb-safe">
                <Button asChild size="lg" className="w-full">
                  <Link to="/hyr">{sq.landing.header.login}</Link>
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </Container>
    </header>
  );
}
