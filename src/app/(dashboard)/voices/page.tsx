"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Mic, Plus, MoreVertical, Trash2, Volume2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { zhCN } from "date-fns/locale";
import type { VoiceModel } from "@/lib/db/schema";

export default function VoicesPage() {
  const [voices, setVoices] = useState<VoiceModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchVoices = async () => {
    try {
      const response = await fetch("/api/voices");
      if (!response.ok) throw new Error("Failed to fetch");
      const data = await response.json();
      setVoices(data);
    } catch (error) {
      console.error("Failed to fetch voices:", error);
      toast.error("获取声音模型失败");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVoices();
  }, []);

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);

    try {
      const response = await fetch(`/api/voices/${deleteId}`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Failed to delete");

      toast.success("删除成功");
      setVoices(voices.filter((v) => v.id !== deleteId));
    } catch (error) {
      console.error("Failed to delete voice:", error);
      toast.error("删除失败");
    } finally {
      setDeleting(false);
      setDeleteId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "trained":
        return <Badge>可用</Badge>;
      case "pending":
        return <Badge variant="secondary">训练中</Badge>;
      case "failed":
        return <Badge variant="destructive">失败</Badge>;
      default:
        return <Badge variant="outline">未知</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">声音模型</h1>
          <p className="text-muted-foreground">管理你的克隆声音</p>
        </div>
        <Link href="/voices/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            创建声音
          </Button>
        </Link>
      </div>

      {voices.length === 0 ? (
        <Card className="p-12 text-center">
          <Mic className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">暂无声音模型</h3>
          <p className="text-muted-foreground mb-4">
            创建你的第一个声音克隆
          </p>
          <Link href="/voices/new">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              创建声音
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {voices.map((voice) => (
            <Card key={voice.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <Mic className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold truncate">{voice.title}</h3>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <Link href={`/tts?voice=${voice.id}`}>
                        <DropdownMenuItem disabled={voice.status !== "trained"}>
                          <Volume2 className="h-4 w-4 mr-2" />
                          使用此声音
                        </DropdownMenuItem>
                      </Link>
                      <DropdownMenuItem
                        onClick={() => setDeleteId(voice.id)}
                        className="text-destructive"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        删除
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent className="pb-2">
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {voice.description || "暂无描述"}
                </p>
              </CardContent>
              <CardFooter className="flex justify-between items-center pt-2">
                {getStatusBadge(voice.status)}
                <span className="text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(voice.createdAt), {
                    addSuffix: true,
                    locale: zhCN,
                  })}
                </span>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除这个声音模型吗？此操作将同时删除 Fish Audio
              上的模型，且无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? "删除中..." : "删除"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
