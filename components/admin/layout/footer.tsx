const link =
  "font-semibold text-brand transition-colors hover:text-brand/80 hover:underline";

// The DropX Admin licence requires this credit and its link to stay visible.
export function Footer() {
  return (
    <footer className="mt-8 flex flex-col gap-2 border-t border-border/80 pt-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
      <span>ClubGear, Web Programming class project, Fall 2026</span>
      <p>
        Admin template designed &amp; developed by{" "}
        <a href="https://datadropx.net" target="_blank" rel="noopener" className={link}>
          DataDropX
        </a>
        , distributed by{" "}
        <a href="https://themewagon.com" target="_blank" rel="noopener" className={link}>
          ThemeWagon
        </a>
      </p>
    </footer>
  );
}
