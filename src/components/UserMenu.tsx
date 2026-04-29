import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Settings, LogOut, User, Shield, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useAdminCheck, clearAdminCache } from "@/hooks/useAdminCheck";
import { AdminSettingsDialog } from "./AdminSettingsDialog";
import { AUTH_BYPASS } from "@/config/authBypass";
import { APP_BUILD_TIME } from "@/config/buildInfo";

export function UserMenu() {
  const { user, isAuthenticated, logout } = useAuth();
  const { isAdmin, isGlobalAdmin, role, isLoading: adminLoading } = useAdminCheck();
  const [adminDialogOpen, setAdminDialogOpen] = useState(false);

  if (!isAuthenticated || !user) {
    return null;
  }

  // Get user initials for avatar
  const getInitials = () => {
    const name = user.name || user.username || "";
    const parts = name.split(" ");
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  // Get display name and first name
  const displayName = user.name || user.username?.split("@")[0] || "User";
  const firstName = displayName.split(" ")[0];
  const email = user.username || "";

  const handleLogout = async () => {
    clearAdminCache();
    await logout();
  };

  const handleAdminSettings = () => {
    setAdminDialogOpen(true);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className="relative flex items-center gap-2 h-10 px-3 hover:bg-accent"
          >
            <User className="h-5 w-5 text-muted-foreground" />
            <span className="text-sm font-medium">{firstName}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-64" align="end" forceMount>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-2">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <p className="text-sm font-medium leading-none">{displayName}</p>
              </div>
              <p className="text-xs text-muted-foreground truncate">{email}</p>
              {adminLoading ? (
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Checking status...
                </div>
              ) : isAdmin && (
                <Badge
                  variant="outline"
                  className={`w-fit text-xs ${
                    isGlobalAdmin
                      ? "border-amber-500 text-amber-600 bg-amber-50"
                      : "border-blue-500 text-blue-600 bg-blue-50"
                  }`}
                >
                  <Shield className="h-3 w-3 mr-1" />
                  {isGlobalAdmin ? "Global Admin" : "Admin"}
                </Badge>
              )}
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          
          {(isAdmin || AUTH_BYPASS) && (
            <>
              <DropdownMenuItem onClick={handleAdminSettings} className="cursor-pointer">
                <Settings className="mr-2 h-4 w-4" />
                Admin Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          )}
          
          <DropdownMenuItem
            onClick={handleLogout}
            className="cursor-pointer text-destructive focus:text-destructive"
          >
            <LogOut className="mr-2 h-4 w-4" />
            Logout
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <p
            className="px-2 py-1.5 text-[10px] text-muted-foreground font-mono leading-tight select-all"
            title="Baked in at npm run build — use to confirm production received a new bundle"
          >
            UI build: {APP_BUILD_TIME}
          </p>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Admin Settings Dialog - opened from menu */}
      <AdminSettingsDialog open={adminDialogOpen} onOpenChange={setAdminDialogOpen} />
    </>
  );
}
