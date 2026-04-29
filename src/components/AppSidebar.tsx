import {
  FileText,
  BarChart3,
  ShoppingCart,
  Package,
  Factory,
  Receipt,
  Users,
  BookOpen,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarGroupLabel,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";

const navItems = [
  { title: "Financials", url: "/financial2", icon: FileText },
  { title: "KPI", url: "/kpi", icon: BarChart3 },
  { title: "Sales", url: "/sales", icon: ShoppingCart },
  { title: "Inventory", url: "/inventory", icon: Package },
  { title: "Production", url: "/production", icon: Factory },
  { title: "AR/AP", url: "/ar-ap", icon: Receipt },
  { title: "Labor", url: "/labor", icon: Users },
  { title: "ProWiki", url: "/prowiki", icon: BookOpen },
];

export function AppSidebar() {
  const { state, toggleSidebar } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();

  return (
    <Sidebar
      collapsible="icon"
      className="border-none"
    >
      <SidebarHeader className="bg-[#005596] p-2">
        <SidebarTrigger className="text-white hover:text-white/80 hover:bg-white/15" />
      </SidebarHeader>
      <SidebarContent className="bg-[#005596]">
        <SidebarGroup>
          {!collapsed && (
            <SidebarGroupLabel className="text-white/60 text-xs uppercase tracking-wider">
              Business Intelligence
            </SidebarGroupLabel>
          )}
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const isActive = location.pathname === item.url;
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      tooltip={item.title}
                      className={`text-white/80 hover:bg-white/15 hover:text-white ${
                        isActive ? "bg-white/20 text-white font-semibold" : ""
                      }`}
                    >
                      <NavLink to={item.url}>
                        <item.icon className="h-4 w-4" />
                        {!collapsed && <span>{item.title}</span>}
                      </NavLink>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          {!collapsed && (
            <SidebarGroupLabel className="text-white/60 text-xs uppercase tracking-wider">
              Process Tasks
            </SidebarGroupLabel>
          )}
          <SidebarGroupContent>
            <SidebarMenu />
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <button
        onClick={toggleSidebar}
        className="absolute right-0 translate-x-1/2 top-1/2 -translate-y-1/2 z-50 flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-md border border-gray-200 text-[#005596] hover:bg-gray-50 transition-colors"
      >
        {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
      </button>
    </Sidebar>
  );
}
