import {
  FileText,
  History,
  LayoutDashboard,
  MessageSquare,
  Settings,
  Upload,
} from "lucide-react";

export const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/documents", label: "Documentation Library", icon: FileText },
  { href: "/documents/upload", label: "Document Upload", icon: Upload },
  { href: "/chat", label: "AI Chat Assistant", icon: MessageSquare },
  { href: "/history", label: "Chat History", icon: History },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;
