import { CSSProperties, ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { UserMenu } from "@/components/UserMenu";
import { ScrollNavigation } from "@/components/ScrollNavigation";

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  return (
    <SidebarProvider
      defaultOpen={false}
      style={{ "--sidebar-width": "11rem" } as CSSProperties}
    >
      <div
        className="h-screen flex w-full overflow-hidden"
        style={{ "--sidebar-width-icon": "3rem" } as CSSProperties}
      >
        <AppSidebar />

        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          {/* Top bar */}
          <header className="flex-shrink-0 h-14 flex items-center justify-between border-b bg-white px-4 z-50">
            <div className="flex items-center gap-3">
              <NavLink to="/" className="flex-shrink-0">
                <img
                  src="/proactive-logo.png"
                  alt="ProActive Solutions USA, LLC"
                  className="h-9 w-auto"
                />
              </NavLink>
            </div>
            <UserMenu />
          </header>

          {/* Main content */}
          <main className="flex-1 overflow-y-auto bg-white">
            {children}
          </main>
        </div>
      </div>
      <ScrollNavigation />
    </SidebarProvider>
  );
}
