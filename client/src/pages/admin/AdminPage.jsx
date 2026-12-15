import { useCallback, useEffect, useState } from "react";
import { LuLogOut, LuMap } from "react-icons/lu";
import { Link, NavLink, useParams } from "react-router-dom";
import { logout, me } from "../../api/admin";
import LoginForm from "../../components/admin/LoginForm";
import Overview from "../../components/admin/Overview";
import DatasetAdmin from "../../components/admin/DatasetAdmin";
import { DATASETS } from "../../components/admin/datasets";
import StationAdmin from "../../components/admin/StationAdmin";
import AppHeader from "../../components/layout/AppHeader";

// the sidebar on desktop; on phones the same links are a row that scrolls sideways
const NAV = [
  { items: [["", "Dashboard"]] },
  { heading: "Map", items: [["ev", "EV stations"], ["gas", "Gas stations"]] },
  { heading: "AutoDoctor", items: [["car-values", "Car values"], ["repairs", "Repair prices"], ["garages", "Garages"]] },
];
const pill =
  "flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full bg-white px-3 text-sm font-semibold text-ink no-underline hover:bg-primaryTint md:h-10 md:px-4";

// /admin, /admin/ev, /admin/gas. The server checks the sign-in on every request; this page only decides what to show.
export default function AdminPage() {
  const { section = "" } = useParams();
  const [user, setUser] = useState(undefined); // undefined while checking, null when signed out

  useEffect(() => {
    let active = true;
    me()
      .then((u) => active && setUser(u))
      .catch(() => active && setUser(null));
    return () => {
      active = false;
    };
  }, []);

  // a session that ran out sends the admin back to the sign-in form
  const onError = useCallback((e) => e.status === 401 && setUser(null), []);

  const signOut = () => logout().finally(() => setUser(null));

  return (
    <div className="min-h-dvh bg-paper font-instrumentsans text-ink">
      <div className="mx-auto w-full max-w-6xl">
        <AppHeader>
          <Link to="/map" className={pill} aria-label="View map">
            <LuMap size={18} aria-hidden="true" /> <span className="hidden sm:inline">View map</span>
          </Link>
          {user && (
            <button onClick={signOut} className={pill} title={user.email} aria-label="Sign out">
              <LuLogOut size={18} aria-hidden="true" /> <span className="hidden sm:inline">Sign out</span>
            </button>
          )}
        </AppHeader>
      </div>

      <main className="mx-auto w-full max-w-6xl space-y-3 px-3 pb-6 md:px-6">
        {user === undefined && <p className="text-sm text-muted">Checking your sign-in…</p>}
        {user === null && <LoginForm onSignedIn={setUser} />}
        {user && (
          <div className="space-y-3 md:grid md:grid-cols-[13rem_minmax(0,1fr)] md:items-start md:gap-4 md:space-y-0">
            <nav
              aria-label="Admin sections"
              className="sticky top-2 z-10 flex gap-1 overflow-x-auto rounded-full bg-white p-1 shadow-sm md:top-4 md:flex-col md:gap-0.5 md:overflow-visible md:rounded-[28px] md:p-3 md:shadow-none"
            >
              {NAV.map((group, i) => (
                <div key={i} className="flex gap-1 md:flex-col md:gap-0.5">
                  {group.heading && <p className="hidden px-3 pb-1 pt-3 text-xs font-semibold text-muted md:block">{group.heading}</p>}
                  {group.items.map(([path, label]) => (
                    <NavLink
                      key={path}
                      to={path ? `/admin/${path}` : "/admin"}
                      end
                      className={({ isActive }) =>
                        `flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-full px-4 text-sm font-semibold text-ink no-underline md:min-h-11 ${
                          isActive ? "bg-primaryTint" : "hover:bg-paper"
                        }`
                      }
                    >
                      {label}
                    </NavLink>
                  ))}
                </div>
              ))}
            </nav>
            <div className="min-w-0">
              {section === "ev" || section === "gas" ? (
                <StationAdmin key={section} kind={section} onError={onError} />
              ) : Object.hasOwn(DATASETS, section) ? (
                <DatasetAdmin key={section} set={section} onError={onError} />
              ) : (
                <Overview onError={onError} />
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
