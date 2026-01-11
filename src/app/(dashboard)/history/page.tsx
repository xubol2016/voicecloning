"use client";

import { useEffect, useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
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
import {
  Play,
  Pause,
  Download,
  Trash2,
  FileAudio,
  Loader2,
  History,
} from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { zhCN } from "date-fns/locale";
import type { TtsHistory } from "@/lib/db/schema";

interface HistoryResponse {
  items: TtsHistory[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export default function HistoryPage() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [history, setHistory] = useState<TtsHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  const [playingId, setPlayingId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchHistory = async (page = 1) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/history?page=${page}&limit=20`);
      if (!response.ok) throw new Error("Failed to fetch");
      const data: HistoryResponse = await response.json();
      setHistory(data.items);
      setPagination(data.pagination);
    } catch (error) {
      console.error("Failed to fetch history:", error);
      toast.error("获取历史记录失败");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handlePlay = async (item: TtsHistory) => {
    if (!item.isSaved || !item.audioFileName) {
      toast.error("音频文件不存在");
      return;
    }

    if (playingId === item.id) {
      // 停止播放
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
      }
      setPlayingId(null);
      return;
    }

    // 播放新音频
    try {
      const response = await fetch(`/api/history/${item.id}?download=true`);
      if (!response.ok) throw new Error("Failed to fetch audio");

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      if (audioRef.current) {
        audioRef.current.src = url;
        audioRef.current.play();
        setPlayingId(item.id);

        audioRef.current.onended = () => {
          setPlayingId(null);
          URL.revokeObjectURL(url);
        };
      }
    } catch (error) {
      console.error("Failed to play audio:", error);
      toast.error("播放失败");
    }
  };

  const handleDownload = async (item: TtsHistory) => {
    if (!item.isSaved || !item.audioFileName) {
      toast.error("音频文件不存在");
      return;
    }

    try {
      const response = await fetch(`/api/history/${item.id}?download=true`);
      if (!response.ok) throw new Error("Failed to download");

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = item.audioFileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Failed to download:", error);
      toast.error("下载失败");
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);

    try {
      const response = await fetch(`/api/history/${deleteId}`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Failed to delete");

      toast.success("删除成功");
      setHistory(history.filter((h) => h.id !== deleteId));
      setPagination((prev) => ({ ...prev, total: prev.total - 1 }));
    } catch (error) {
      console.error("Failed to delete:", error);
      toast.error("删除失败");
    } finally {
      setDeleting(false);
      setDeleteId(null);
    }
  };

  const formatSize = (bytes: number | null) => {
    if (!bytes) return "-";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  };

  if (loading && history.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <audio ref={audioRef} className="hidden" />

      <div>
        <h1 className="text-2xl font-bold">历史记录</h1>
        <p className="text-muted-foreground">
          查看 TTS 生成历史 ({pagination.total} 条)
        </p>
      </div>

      {history.length === 0 ? (
        <Card className="p-12 text-center">
          <History className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">暂无历史记录</h3>
          <p className="text-muted-foreground">生成语音后会显示在这里</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {history.map((item) => (
            <Card
              key={item.id}
              className="p-4 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start gap-4">
                <div className="flex-shrink-0">
                  <FileAudio className="h-10 w-10 text-muted-foreground" />
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm line-clamp-2">{item.inputText}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-muted-foreground">
                    {item.voiceModelTitle && (
                      <Badge variant="outline" className="text-xs">
                        {item.voiceModelTitle}
                      </Badge>
                    )}
                    <span>{item.format?.toUpperCase()}</span>
                    <span>{formatSize(item.audioSize)}</span>
                    <span>
                      {formatDistanceToNow(new Date(item.createdAt), {
                        addSuffix: true,
                        locale: zhCN,
                      })}
                    </span>
                    {!item.isSaved && (
                      <Badge variant="secondary" className="text-xs">
                        未保存
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  {item.isSaved && (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handlePlay(item)}
                      >
                        {playingId === item.id ? (
                          <Pause className="h-4 w-4" />
                        ) : (
                          <Play className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDownload(item)}
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                    </>
                  )}

                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setDeleteId(item.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}

          {pagination.totalPages > 1 && (
            <div className="flex justify-center gap-2">
              <Button
                variant="outline"
                disabled={pagination.page <= 1}
                onClick={() => fetchHistory(pagination.page - 1)}
              >
                上一页
              </Button>
              <span className="flex items-center px-4 text-sm text-muted-foreground">
                {pagination.page} / {pagination.totalPages}
              </span>
              <Button
                variant="outline"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => fetchHistory(pagination.page + 1)}
              >
                下一页
              </Button>
            </div>
          )}
        </div>
      )}

      <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除这条历史记录吗？此操作无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground"
            >
              {deleting ? "删除中..." : "删除"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
