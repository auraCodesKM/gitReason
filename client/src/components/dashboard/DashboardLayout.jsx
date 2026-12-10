// Frame shared by the Dashboard and Settings pages: sidebar + header + page content.
//
// Props: `children` is whatever the page puts between <DashboardLayout> and
// </DashboardLayout>; the other props are passed on to the sidebar and header.
import { Sidebar } from "./Sidebar";
import { DashboardHeader } from "./DashboardHeader";
import { useSidebarOpen } from "../../hooks/useSidebarOpen";
import "./dashboard-layout.css";

export function DashboardLayout({ heading, subheading, hasCodebases = false, children }) {
  // "Lifting state up": both Sidebar and DashboardHeader need this, so their parent owns it.
  const [sidebarOpen, setSidebarOpen] = useSidebarOpen();
  const toggleSidebar = () => setSidebarOpen((isOpen) => !isOpen);

  return (
    <div className="dashboard-page">
      <div className="grain" />
      <div className="dashboard-shell">
        <Sidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onToggle={toggleSidebar}
          hasContent={hasCodebases}
        />
        <div className="dashboard-main">
          <DashboardHeader
            heading={heading}
            subheading={subheading}
            hasCodebases={hasCodebases}
            onToggleSidebar={toggleSidebar}
          />
          <div className="dashboard-main-content">{children}</div>
        </div>
      </div>
    </div>
  );
}
