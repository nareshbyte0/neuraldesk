import { useState } from "react";
import LeftRail from "./LeftRail.jsx";
import TopBar from "./TopBar.jsx";

export default function AppShell({ breadcrumbs, rightSlot, children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary overflow-x-hidden">
      <LeftRail
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          breadcrumbs={breadcrumbs}
          onToggleRail={() => setCollapsed((c) => !c)}
          onOpenMobileRail={() => setMobileOpen(true)}
          rightSlot={rightSlot}
        />
        <div className="flex-1 min-w-0 w-full flex min-h-0 relative">{children}</div>
      </div>
    </div>
  );
}
