import { useNavigate } from "react-router-dom";

export default function TopBar({ breadcrumbs = [], onToggleRail, onOpenMobileRail, rightSlot = null }) {
  const navigate = useNavigate();

  return (
    <header className="h-topbar-height shrink-0 bg-light-surface/90 dark:bg-dark-surface/90 backdrop-blur-md border-b border-light-border dark:border-dark-border px-md lg:px-lg flex items-center justify-between gap-sm sm:gap-md sticky top-0 z-20">
      <div className="flex items-center gap-sm min-w-0">
        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={onOpenMobileRail}
          aria-label="Open navigation menu"
          className="lg:hidden w-8 h-8 rounded-control hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted flex items-center justify-center text-light-text-secondary dark:text-dark-text-secondary shrink-0"
        >
          <span className="material-symbols-outlined text-[20px]">menu</span>
        </button>

        {/* Desktop Collapse Button */}
        <button
          type="button"
          onClick={onToggleRail}
          aria-label="Collapse sidebar"
          className="hidden lg:flex w-8 h-8 rounded-control hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted items-center justify-center text-light-text-secondary dark:text-dark-text-secondary transition-colors shrink-0"
        >
          <span className="material-symbols-outlined text-[18px]">side_navigation</span>
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-xs sm:gap-sm min-w-0">
          {breadcrumbs.map((crumb, idx) => (
            <span
              key={crumb}
              className={`${
                idx < breadcrumbs.length - 1 ? "hidden sm:flex" : "flex"
              } items-center gap-xs sm:gap-sm min-w-0`}
            >
              {idx > 0 && (
                <span className="hidden sm:inline text-light-text-tertiary dark:text-dark-text-secondary text-[12px]">
                  /
                </span>
              )}
              <span
                className={`font-label truncate ${
                  idx === breadcrumbs.length - 1
                    ? "text-[14px] font-semibold text-light-text-primary dark:text-dark-text-primary"
                    : "text-[13px] font-medium text-light-text-tertiary dark:text-dark-text-secondary"
                }`}
              >
                {crumb}
              </span>
            </span>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-xs sm:gap-sm shrink-0">
        <button
          type="button"
          onClick={() => navigate("/search")}
          aria-label="Search knowledge"
          className="px-sm sm:px-md py-xs rounded-control bg-light-canvas dark:bg-dark-canvas hover:border-light-primary dark:hover:border-dark-primary border border-light-border dark:border-dark-border flex items-center gap-sm sm:gap-lg text-light-text-secondary dark:text-dark-text-secondary transition-colors"
        >
          <span className="flex items-center gap-xs">
            <span className="material-symbols-outlined text-[16px]">search</span>
            <span className="hidden sm:inline font-label text-[12px] font-medium">Search knowledge...</span>
          </span>
          <kbd className="hidden md:inline font-mono text-[11px] px-xs py-0.5 rounded-citation bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border">
            ⌘K
          </kbd>
        </button>

        <button
          type="button"
          onClick={() => navigate("/documents")}
          className="inline-flex items-center justify-center gap-xs px-sm sm:px-md py-xs rounded-control bg-light-surface dark:bg-dark-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted text-light-text-primary dark:text-dark-text-primary border border-light-border dark:border-dark-border font-label text-[12px] font-medium transition-colors shadow-xs"
        >
          <span className="material-symbols-outlined text-[16px]">upload_file</span>
          <span className="hidden md:inline">Upload</span>
        </button>

        <button
          type="button"
          onClick={() => navigate("/chat")}
          className="inline-flex items-center justify-center gap-xs px-sm sm:px-md py-xs rounded-control bg-light-primary dark:bg-dark-primary hover:bg-light-primary-hover dark:hover:bg-dark-primary-hover text-light-on-primary dark:text-dark-on-primary font-label text-[12px] font-medium transition-colors shadow-xs"
        >
          <span className="material-symbols-outlined text-[16px]">add</span>
          <span className="hidden sm:inline">New chat</span>
        </button>

        {rightSlot}
      </div>
    </header>
  );
}
