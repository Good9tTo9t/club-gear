import Link from "next/link";

const credit = "font-semibold hover:text-primary transition-colors";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-border">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <Link className="text-xl tracking-tight text-gray-900" href="/">
            CLUB<span className="text-primary">GEAR</span>
          </Link>
          <p className="mt-2 text-sm text-muted-foreground max-w-sm">
            Class project for Web Programming, Fall 2026. The equipment and loans shown are sample
            data.
          </p>
        </div>
        <p className="text-sm text-muted-foreground">
          Template by{" "}
          <a href="https://github.com/bloomtpl" target="_blank" rel="noopener" className={credit}>
            Bloomtpl
          </a>
          , distributed by{" "}
          <a href="https://themewagon.com" target="_blank" rel="noopener" className={credit}>
            ThemeWagon
          </a>
          . Photos from{" "}
          <a href="https://unsplash.com" target="_blank" rel="noopener" className={credit}>
            Unsplash
          </a>
          .
        </p>
      </div>
    </footer>
  );
}
