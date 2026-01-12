"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Volume2,
  Play,
  Pause,
  Download,
  Loader2,
  VolumeX,
  Volume1,
} from "lucide-react";
import { toast } from "sonner";
import type { VoiceModel } from "@/lib/db/schema";

function TTSContent() {
  const searchParams = useSearchParams();
  const audioRef = useRef<HTMLAudioElement>(null);

  const [voices, setVoices] = useState<VoiceModel[]>([]);
  const [loading, setLoading] = useState(true);

  // Form state
  const [text, setText] = useState("");
  const [voiceId, setVoiceId] = useState(searchParams.get("voice") || "");
  const [format, setFormat] = useState("mp3");
  const [speed, setSpeed] = useState(1.0);
  const [saveToLocal, setSaveToLocal] = useState(false);

  // Audio state
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string>("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);

  useEffect(() => {
    const fetchVoices = async () => {
      try {
        const response = await fetch("/api/voices");
        if (response.ok) {
          const data = await response.json();
          setVoices(data.filter((v: VoiceModel) => v.status === "trained"));
        }
      } catch (error) {
        console.error("Failed to fetch voices:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchVoices();
  }, []);

  useEffect(() => {
    if (audioBlob) {
      const url = URL.createObjectURL(audioBlob);
      setAudioUrl(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [audioBlob]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleLoadedMetadata = () => setDuration(audio.duration);
    const handleEnded = () => setIsPlaying(false);

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("loadedmetadata", handleLoadedMetadata);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [audioUrl]);

  const handleGenerate = async () => {
    if (!text.trim()) {
      toast.error("请输入文本内容");
      return;
    }

    setIsGenerating(true);
    setAudioBlob(null);

    try {
      const response = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: text.trim(),
          voiceModelId: voiceId ? parseInt(voiceId) : undefined,
          format,
          speed,
          saveToLocal,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "生成失败");
      }

      const blob = await response.blob();
      setAudioBlob(blob);
      toast.success("语音生成成功");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "生成失败");
    } finally {
      setIsGenerating(false);
    }
  };

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
    } else {
      audio.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleSeek = (value: number[]) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = value[0];
    setCurrentTime(value[0]);
  };

  const handleVolumeChange = (value: number[]) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = value[0];
    setVolume(value[0]);
  };

  const handleDownload = () => {
    if (!audioBlob) return;
    const url = URL.createObjectURL(audioBlob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tts-${Date.now()}.${format}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  };

  const VolumeIcon = volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">文本转语音</h1>
        <p className="text-muted-foreground">输入文本，生成语音</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">文本内容</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="输入要转换的文本..."
            className="min-h-[150px] resize-y"
            maxLength={5000}
          />
          <p className="text-sm text-muted-foreground mt-2">
            {text.length} / 5000 字符
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">生成设置</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>选择声音</Label>
            <Select value={voiceId || "default"} onValueChange={(v) => setVoiceId(v === "default" ? "" : v)}>
              <SelectTrigger>
                <SelectValue placeholder="默认声音" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">默认声音</SelectItem>
                {loading ? (
                  <SelectItem value="_loading" disabled>
                    加载中...
                  </SelectItem>
                ) : (
                  voices.map((voice) => (
                    <SelectItem key={voice.id} value={String(voice.id)}>
                      {voice.title}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">
              选择一个克隆的声音模型，或使用默认声音
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>输出格式</Label>
              <Select value={format} onValueChange={setFormat}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mp3">MP3</SelectItem>
                  <SelectItem value="wav">WAV</SelectItem>
                  <SelectItem value="opus">Opus</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>语速: {speed.toFixed(1)}x</Label>
              <Slider
                min={0.5}
                max={2.0}
                step={0.1}
                value={[speed]}
                onValueChange={(v) => setSpeed(v[0])}
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label className="text-base">保存到本地</Label>
              <p className="text-sm text-muted-foreground">
                将生成的音频保存到服务器，可在历史记录中查看
              </p>
            </div>
            <Switch checked={saveToLocal} onCheckedChange={setSaveToLocal} />
          </div>
        </CardContent>
      </Card>

      {audioUrl && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">生成结果</CardTitle>
          </CardHeader>
          <CardContent>
            <audio ref={audioRef} src={audioUrl} />
            <div className="flex items-center gap-4 p-4 bg-muted rounded-lg">
              <Button variant="ghost" size="icon" onClick={togglePlay}>
                {isPlaying ? (
                  <Pause className="h-5 w-5" />
                ) : (
                  <Play className="h-5 w-5" />
                )}
              </Button>

              <span className="text-sm text-muted-foreground w-12">
                {formatTime(currentTime)}
              </span>

              <Slider
                value={[currentTime]}
                max={duration || 100}
                step={0.1}
                onValueChange={handleSeek}
                className="flex-1"
              />

              <span className="text-sm text-muted-foreground w-12">
                {formatTime(duration)}
              </span>

              <Button variant="ghost" size="icon">
                <VolumeIcon className="h-5 w-5" />
              </Button>

              <Slider
                value={[volume]}
                max={1}
                step={0.01}
                onValueChange={handleVolumeChange}
                className="w-24"
              />

              <Button variant="ghost" size="icon" onClick={handleDownload}>
                <Download className="h-5 w-5" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Button
        onClick={handleGenerate}
        disabled={isGenerating || !text.trim()}
        className="w-full"
        size="lg"
      >
        {isGenerating ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            生成中...
          </>
        ) : (
          <>
            <Volume2 className="mr-2 h-4 w-4" />
            生成语音
          </>
        )}
      </Button>
    </div>
  );
}

export default function TTSPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      }
    >
      <TTSContent />
    </Suspense>
  );
}
