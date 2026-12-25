import { NavLink, useNavigate } from "react-router-dom";
import { useTheme } from "../../context/ThemeContext.jsx";
import { useAuth } from "../../context/AuthContext.jsx";

const NAV_ITEMS = [
  { to: "/dashboard", icon: "grid_view", label: "Dashboard" },
  { to: "/workspaces", icon: "workspaces", label: "Workspaces" },
  { to: "/documents", icon: "folder_open", label: "Documents" },
  { to: "/chat", icon: "chat_bubble", label: "AI Chat" },
  { to: "/search", icon: "manage_search", label: "Semantic Search" },
  { to: "/study-tools", icon: "school", label: "Study Tools" },
];

export default function LeftRail({ collapsed, mobileOpen, onCloseMobile }) {
  const { dark, toggleTheme } = useTheme();
  const { user, activeWorkspace, logout } = useAuth();
  const navigate = useNavigate();

  const initials = (user?.name || "ND")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      {mobileOpen && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-xs lg:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 lg:static ${
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        } ${
          collapsed ? "lg:w-rail-collapsed" : "w-rail-width"
        } min-h-screen shrink-0 bg-light-surface dark:bg-dark-surface border-r border-light-border dark:border-dark-border flex flex-col justify-between transition-all duration-200 ease-out`}
      >
        <div className="flex flex-col overflow-y-auto">
          <div className="h-topbar-height px-lg border-b border-light-border dark:border-dark-border flex items-center justify-between gap-sm shrink-0">
            <NavLink to="/dashboard" onClick={onCloseMobile} className="flex items-center gap-sm min-w-0">
              <div className="w-7 h-7 rounded-control bg-light-primary/10 dark:bg-dark-primary/15 flex items-center justify-center shrink-0">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-light-primary dark:text-dark-primary">
                  <rect x="2" y="2" width="20" height="20" rx="4" stroke="currentColor" strokeWidth="2" />
                  <path d="M7 16V8L13 16V8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="17" cy="12" r="1.5" fill="currentColor" />
                </svg>
              </div>
              {!collapsed && (
                <span className="font-section text-[15px] font-semibold tracking-tight">NeuralDesk</span>
              )}
            </NavLink>
            <div className="flex items-center gap-xs">
              {!collapsed && (
                <span className="font-mono text-[11px] font-medium px-sm py-0.5 rounded-full bg-light-primary-tint dark:bg-dark-primary-tint text-light-on-primary-tint dark:text-dark-on-primary-tint">
                  v2.0
                </span>
              )}
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation"
                className="lg:hidden w-7 h-7 rounded-control hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted flex items-center justify-center text-light-text-secondary"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
          </div>

          {!collapsed && (
            <div className="p-md border-b border-light-border dark:border-dark-border">
              <NavLink
                to="/workspaces"
                onClick={onCloseMobile}
                className="w-full px-md py-sm rounded-control bg-light-canvas dark:bg-dark-canvas border border-light-border dark:border-dark-border hover:border-light-primary dark:hover:border-dark-primary flex items-center justify-between gap-sm text-left transition-colors shadow-xs"
              >
                <div className="min-w-0">
                  <div className="font-label text-[12px] font-semibold truncate">
                    {activeWorkspace?.name || "Select Workspace"}
                  </div>
                  <div className="font-mono text-[11px] text-light-text-tertiary tabular-nums mt-0.5">
                    {activeWorkspace ? `${activeWorkspace.docCount || 0} docs · ${activeWorkspace.collectionCount || 0} collections` : "No workspace yet"}
                  </div>
                </div>
                <span className="material-symbols-outlined text-[16px] text-light-text-tertiary shrink-0">
                  unfold_more
                </span>
              </NavLink>
            </div>
          )}

          <nav aria-label="Primary" className="p-md flex flex-col gap-xs">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onCloseMobile}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `flex items-center ${
                    collapsed ? "lg:justify-center" : ""
                  } gap-md px-md py-sm rounded-control font-label text-[13px] font-medium transition-all duration-150 ${
                    isActive
                      ? "bg-light-primary-tint dark:bg-dark-primary-tint text-light-on-primary-tint dark:text-dark-on-primary-tint shadow-xs"
                      : "text-light-text-secondary dark:text-dark-text-secondary hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-text-primary dark:hover:text-dark-text-primary"
                  }`
                }
              >
                <span className="material-symbols-outlined text-[18px] shrink-0">{item.icon}</span>
                <span className={`${collapsed ? "lg:hidden" : ""} truncate`}>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="p-md border-t border-light-border dark:border-dark-border flex flex-col gap-xs shrink-0">
          <NavLink
            to="/history"
            onClick={onCloseMobile}
            className={({ isActive }) =>
              `flex items-center ${collapsed ? "lg:justify-center" : ""} gap-md px-md py-sm rounded-control font-label text-[13px] font-medium ${
                isActive
                  ? "bg-light-primary-tint dark:bg-dark-primary-tint text-light-on-primary-tint dark:text-dark-on-primary-tint"
                  : "text-light-text-secondary dark:text-dark-text-secondary hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted"
              }`
            }
          >
            <span className="material-symbols-outlined text-[18px] shrink-0">history</span>
            <span className={collapsed ? "lg:hidden" : ""}>History</span>
          </NavLink>
          <NavLink
            to="/settings"
            onClick={onCloseMobile}
            className={({ isActive }) =>
              `flex items-center ${collapsed ? "lg:justify-center" : ""} gap-md px-md py-sm rounded-control font-label text-[13px] font-medium ${
                isActive
                  ? "bg-light-primary-tint dark:bg-dark-primary-tint text-light-on-primary-tint dark:text-dark-on-primary-tint"
                  : "text-light-text-secondary dark:text-dark-text-secondary hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted"
              }`
            }
          >
            <span className="material-symbols-outlined text-[18px] shrink-0">settings</span>
            <span className={collapsed ? "lg:hidden" : ""}>Settings &amp; Usage</span>
          </NavLink>

          <div className="mt-xs pt-sm border-t border-light-border dark:border-dark-border flex items-center justify-between gap-sm px-xs">
            <NavLink to="/profile" onClick={onCloseMobile} className="flex items-center gap-sm min-w-0 group">
              <div className="w-8 h-8 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shrink-0 font-label text-[12px] font-semibold shadow-xs">
                {initials}
              </div>
              <div className={`${collapsed ? "lg:hidden" : ""} min-w-0`}>
                <div className="font-label text-[13px] font-medium truncate group-hover:text-light-primary">
                  {user?.name || "User"}
                </div>
                <div className="font-mono text-[11px] text-light-text-tertiary truncate">
                  {user?.role || "Researcher"}
                </div>
              </div>
            </NavLink>
            <div className="flex items-center gap-xs shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle dark mode"
                className="w-8 h-8 rounded-control bg-light-canvas dark:bg-dark-canvas border border-light-border dark:border-dark-border flex items-center justify-center text-light-text-secondary"
              >
                <span className="material-symbols-outlined text-[16px]">
                  {dark ? "light_mode" : "dark_mode"}
                </span>
              </button>
              {!collapsed && (
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate("/auth");
                  }}
                  title="Sign out"
                  aria-label="Sign out"
                  className="w-8 h-8 rounded-control bg-light-canvas dark:bg-dark-canvas border border-light-border dark:border-dark-border hover:text-error flex items-center justify-center text-light-text-secondary"
                >
                  <span className="material-symbols-outlined text-[16px]">logout</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
