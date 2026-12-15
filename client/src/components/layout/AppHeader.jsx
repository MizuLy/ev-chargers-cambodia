import { Link } from "react-router-dom";

// the same top bar on every page: logo back home, page actions on the right
export default function AppHeader({ children }) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-2 px-3 md:h-16 md:gap-3 md:px-6">
      <Link to="/" aria-label="Home" className="flex shrink-0 items-center">
        <img src="/ppi-logo.png" alt="People & Partners Insurance PLC" className="h-10 w-auto md:h-12" />
      </Link>
      <div className="flex min-w-0 items-center justify-end gap-2">{children}</div>
    </header>
  );
}
