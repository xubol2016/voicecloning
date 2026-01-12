"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Home, Mic, Volume2, History, LogOut, Plus } from "lucide-react";

const navigation = [
  { name: "首页", href: "/", icon: Home },
  { name: "声音模型", href: "/voices", icon: Mic, textClass: "text-red-500" },
  { name: "创建声音", href: "/voices/new", icon: Plus },
  { name: "文本转语音", href: "/tts", icon: Volume2 },
  { name: "历史记录", href: "/history", icon: History },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 border-r bg-card h-screen flex flex-col">
      <div className="p-6">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <Volume2 className="h-6 w-6 text-primary" />
          VoiceClone
        </h1>
      </div>

      <nav className="flex-1 px-4 space-y-1">
        {navigation.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link key={item.name} href={item.href}>
              <Button
                variant={isActive ? "secondary" : "ghost"}
                className={cn("w-full justify-start", isActive && "bg-secondary")}
              >
                <item.icon className="h-4 w-4 mr-3" />
                <span className={item.textClass}>{item.name}</span>
              </Button>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t">
        <Button
          variant="ghost"
          className="w-full justify-start text-muted-foreground hover:text-foreground"
          onClick={() => signOut({ callbackUrl: "/login" })}
        >
          <LogOut className="h-4 w-4 mr-3" />
          退出登录
        </Button>
      </div>
    </aside>
  );
}
