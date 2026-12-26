import { useState } from "react";
import LeftRail from "./LeftRail.jsx";
import TopBar from "./TopBar.jsx";

export default function AppShell({ breadcrumbs, rightSlot, children, fixedHeight = false }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className={`${fixedHeight ? "h-dvh overflow-hidden" : "min-h-screen"} flex bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary overflow-x-hidden`}>
      <LeftRail
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="flex-1 min-w-0 min-h-0 flex flex-col">
        <TopBar
          breadcrumbs={breadcrumbs}
          onToggleRail={() => setCollapsed((c) => !c)}
          onOpenMobileRail={() => setMobileOpen(true)}
          rightSlot={rightSlot}
        />
        <div className="flex-1 min-w-0 min-h-0 w-full flex relative">{children}</div>
      </div>
    </div>
  );
}
