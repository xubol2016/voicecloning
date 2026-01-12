"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Mic, Volume2, History, Plus, ArrowRight } from "lucide-react";

interface Stats {
  voiceCount: number;
  historyCount: number;
}

export default function HomePage() {
  const [stats, setStats] = useState<Stats>({ voiceCount: 0, historyCount: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [voicesRes, historyRes] = await Promise.all([
          fetch("/api/voices"),
          fetch("/api/history?limit=1"),
        ]);

        const voices = await voicesRes.json();
        const history = await historyRes.json();

        setStats({
          voiceCount: Array.isArray(voices) ? voices.length : 0,
          historyCount: history.pagination?.total || 0,
        });
      } catch (error) {
        console.error("Failed to fetch stats:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">欢迎使用 VoiceClone</h1>
        <p className="text-muted-foreground mt-2">
          个人声音克隆和文本转语音工具
        </p>
      </div>

      {/* 统计卡片 */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-red-500">声音模型</CardTitle>
            <Mic className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? "-" : stats.voiceCount}
            </div>
            <p className="text-xs text-muted-foreground">已创建的克隆声音</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">生成记录</CardTitle>
            <History className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? "-" : stats.historyCount}
            </div>
            <p className="text-xs text-muted-foreground">TTS 生成历史</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">API 状态</CardTitle>
            <Volume2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">在线</div>
            <p className="text-xs text-muted-foreground">Fish Audio API</p>
          </CardContent>
        </Card>
      </div>

      {/* 快捷操作 */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">快捷操作</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-primary" />
                <CardTitle className="text-lg">创建声音克隆</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">
                上传音频样本，创建专属的声音模型
              </p>
              <Link href="/voices/new">
                <Button>
                  开始创建
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Volume2 className="h-5 w-5 text-primary" />
                <CardTitle className="text-lg">文本转语音</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4">
                输入文本，使用克隆声音生成语音
              </p>
              <Link href="/tts">
                <Button>
                  开始生成
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
