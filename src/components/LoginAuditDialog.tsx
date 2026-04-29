import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Users, Loader2, RefreshCw } from "lucide-react";
import { API_BASE_URL } from "@/config/api";

interface LoginRecord {
  email: string;
  name: string | null;
  login_time: string;
  ip_address: string | null;
  user_agent: string | null;
}

interface UniqueUser {
  email: string;
  name: string | null;
  last_login: string;
  login_count: number;
}

export function LoginAuditDialog() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [logins, setLogins] = useState<LoginRecord[]>([]);
  const [uniqueUsers, setUniqueUsers] = useState<UniqueUser[]>([]);
  const [days, setDays] = useState("30");
  const [viewMode, setViewMode] = useState<"all" | "unique">("all");

  const fetchLoginAudit = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/login-audit?days=${days}&limit=200`
      );
      if (response.ok) {
        const data = await response.json();
        setLogins(data.logins || []);
        setUniqueUsers(data.unique_users || []);
      }
    } catch (error) {
      console.error("Failed to fetch login audit:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchLoginAudit();
    }
  }, [open, days]);

  const formatDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
    } catch {
      return isoString;
    }
  };

  const parseBrowser = (userAgent: string | null): string => {
    if (!userAgent) return "Unknown";
    if (userAgent.includes("Chrome")) return "Chrome";
    if (userAgent.includes("Firefox")) return "Firefox";
    if (userAgent.includes("Safari")) return "Safari";
    if (userAgent.includes("Edge")) return "Edge";
    return "Other";
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Users className="h-4 w-4" />
          Login History
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Login Audit History
          </DialogTitle>
        </DialogHeader>

        <div className="flex items-center gap-4 mb-4">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Period:</span>
            <Select value={days} onValueChange={setDays}>
              <SelectTrigger className="w-[120px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="90">Last 90 days</SelectItem>
                <SelectItem value="365">Last year</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">View:</span>
            <Select value={viewMode} onValueChange={(v) => setViewMode(v as "all" | "unique")}>
              <SelectTrigger className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Logins</SelectItem>
                <SelectItem value="unique">Unique Users</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchLoginAudit}
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </Button>

          <div className="ml-auto text-sm text-muted-foreground">
            {viewMode === "all"
              ? `${logins.length} login${logins.length !== 1 ? "s" : ""}`
              : `${uniqueUsers.length} user${uniqueUsers.length !== 1 ? "s" : ""}`}
          </div>
        </div>

        <ScrollArea className="h-[400px] rounded-md border">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : viewMode === "all" ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Login Time</TableHead>
                  <TableHead>IP Address</TableHead>
                  <TableHead>Browser</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logins.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      No login records found
                    </TableCell>
                  </TableRow>
                ) : (
                  logins.map((login, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">
                        {login.name || "—"}
                      </TableCell>
                      <TableCell>{login.email}</TableCell>
                      <TableCell>{formatDate(login.login_time)}</TableCell>
                      <TableCell className="font-mono text-sm">
                        {login.ip_address || "—"}
                      </TableCell>
                      <TableCell>{parseBrowser(login.user_agent)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Last Login</TableHead>
                  <TableHead className="text-right">Login Count</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {uniqueUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground">
                      No users found
                    </TableCell>
                  </TableRow>
                ) : (
                  uniqueUsers.map((user, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">
                        {user.name || "—"}
                      </TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>{formatDate(user.last_login)}</TableCell>
                      <TableCell className="text-right font-medium">
                        {user.login_count}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
