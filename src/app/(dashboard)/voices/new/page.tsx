"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useDropzone } from "react-dropzone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Upload, X, FileAudio, Loader2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import Link from "next/link";

export default function NewVoicePage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [transcript, setTranscript] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback((acceptedFiles: File[], rejectedFiles: unknown[]) => {
    setError(null);

    if (Array.isArray(rejectedFiles) && rejectedFiles.length > 0) {
      const rejection = rejectedFiles[0] as { errors?: Array<{ code?: string }> };
      if (rejection.errors?.[0]?.code === "file-too-large") {
        setError("文件大小超过 50MB 限制");
      } else if (rejection.errors?.[0]?.code === "file-invalid-type") {
        setError("不支持的文件格式");
      }
      return;
    }

    if (acceptedFiles.length > 0) {
      setFile(acceptedFiles[0]);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "audio/wav": [".wav"],
      "audio/mp3": [".mp3"],
      "audio/mpeg": [".mp3"],
      "audio/m4a": [".m4a"],
      "audio/ogg": [".ogg"],
    },
    maxSize: 50 * 1024 * 1024,
    multiple: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!file) {
      toast.error("请上传音频文件");
      return;
    }

    if (!title.trim()) {
      toast.error("请输入声音名称");
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("audio", file);
      formData.append("title", title.trim());
      if (description.trim()) {
        formData.append("description", description.trim());
      }
      if (transcript.trim()) {
        formData.append("transcript", transcript.trim());
      }

      const response = await fetch("/api/voices", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "创建失败");
      }

      toast.success("声音模型创建成功");
      router.push("/voices");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "创建失败");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/voices">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">创建声音克隆</h1>
          <p className="text-muted-foreground">上传音频样本创建声音模型</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">上传音频</CardTitle>
          </CardHeader>
          <CardContent>
            {file ? (
              <div className="flex items-center gap-4 p-4 border rounded-lg bg-muted/50">
                <FileAudio className="h-10 w-10 text-primary" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{file.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setFile(null)}
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
            ) : (
              <div>
                <div
                  {...getRootProps()}
                  className={cn(
                    "border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors",
                    isDragActive
                      ? "border-primary bg-primary/5"
                      : "border-muted-foreground/25 hover:border-primary/50"
                  )}
                >
                  <input {...getInputProps()} />
                  <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-lg font-medium">
                    {isDragActive ? "释放文件" : "拖放音频文件到这里"}
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    或点击选择文件 (最大 50MB)
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    支持 WAV, MP3, M4A, OGG 格式
                  </p>
                </div>
                {error && (
                  <p className="text-sm text-destructive mt-2">{error}</p>
                )}
              </div>
            )}

            <div className="mt-4 p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-2">音频建议</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• 使用清晰、无背景噪音的录音</li>
                <li>• 建议时长 10-30 秒</li>
                <li>• 单一说话人的音频效果最佳</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">基本信息</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">声音名称 *</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="给这个声音起个名字"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">描述</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="简单描述一下这个声音的特点"
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="transcript">音频文本 (可选)</Label>
              <Textarea
                id="transcript"
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="如果知道音频中说的内容，可以填写在这里，有助于提高克隆质量"
                rows={3}
              />
              <p className="text-xs text-muted-foreground">
                留空则由系统自动识别
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-4">
          <Link href="/voices" className="flex-1">
            <Button type="button" variant="outline" className="w-full">
              取消
            </Button>
          </Link>
          <Button type="submit" className="flex-1" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                创建中...
              </>
            ) : (
              "创建声音"
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
