import { useLocation } from "wouter";
import { Link } from "wouter";
import {
  SidebarProvider,
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarTrigger,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
} from "@/components/ui/sidebar";
import {
  Brain,
  LayoutDashboard,
  Users,
  Calendar,
  Video,
  LogOut,
  Settings,
  ChevronDown,
  BarChart3,
  Pill,
  Microscope,
} from "lucide-react";
import { getInitials } from "@/lib/utils";
import { Badge } from "./ui/badge";
import { useAuth } from "@/hooks/useAuth";

const navItems = [
  {
    title: "Dashboard",
    path: "/",
    icon: LayoutDashboard,
  },
  {
    title: "Patients",
    path: "/patients",
    icon: Users,
  },
  {
    title: "Visits",
    path: "/visits",
    icon: Calendar,
  },
  {
    title: "Tele-Consults",
    path: "/tele-consults",
    icon: Video,
  },
  {
    title: "Analytics",
    path: "/analytics",
    icon: BarChart3,
    doctorOnly: true,
  },
  {
    title: "Medications",
    path: "/medications",
    icon: Pill,
    doctorOnly: true,
  },
  {
    title: "Tests",
    path: "/tests",
    icon: Microscope,
    doctorOnly: true,
  },
];

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const { user } = useAuth();
  const [location] = useLocation();

  const userName = user?.firstName && user?.lastName
    ? `${user.firstName} ${user.lastName}`
    : user?.email || "User";

  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "4rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <Sidebar>
          <SidebarHeader className="p-4 border-b border-sidebar-border">
            <Link href="/" className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
                <Brain className="w-6 h-6 text-primary-foreground" />
              </div>
              <div className="hidden group-data-[collapsible=icon]:hidden">
                <div className="font-bold">NeuroClinic</div>
                <div className="text-xs text-muted-foreground">Dr. Pandey</div>
              </div>
            </Link>
          </SidebarHeader>

          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Navigation</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {navItems.map((item: any) => {
                    if (item.doctorOnly && user?.role !== "doctor") {
                      return null;
                    }
                    return (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton asChild isActive={location === item.path}>
                          <Link href={item.path}>
                            <item.icon className="w-4 h-4" />
                            <span>{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          <SidebarFooter className="border-t border-sidebar-border p-4">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <Link href="/settings">
                    <Settings className="w-4 h-4" />
                    <span>Settings</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <a href="/api/logout">
                    <LogOut className="w-4 h-4" />
                    <span>Logout</span>
                  </a>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
            
            <div className="mt-4 pt-4 border-t border-sidebar-border">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                  {getInitials(userName)}
                </div>
                <div className="hidden group-data-[collapsible=icon]:hidden min-w-0">
                  <p className="text-sm font-medium truncate">{userName}</p>
                  <Badge variant="outline" className="text-xs">
                    {user?.role === "doctor" ? "Doctor" : "Staff"}
                  </Badge>
                </div>
              </div>
            </div>
          </SidebarFooter>
        </Sidebar>

        <div className="flex flex-col flex-1 overflow-hidden">
          <header className="border-b bg-background sticky top-0 z-10">
            <div className="flex items-center justify-between p-4">
              <SidebarTrigger data-testid="button-sidebar-toggle" />
              <div className="flex items-center gap-4"></div>
            </div>
          </header>
          <main className="flex-1 overflow-auto">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
