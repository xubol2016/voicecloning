import { ProxyAgent, fetch as undiciFetch, FormData as UndiciFormData } from "undici";

const FISH_AUDIO_BASE_URL = "https://api.fish.audio";

// 获取代理配置
function getProxyAgent(): ProxyAgent | undefined {
  const proxyUrl = process.env.HTTPS_PROXY || process.env.HTTP_PROXY;
  if (proxyUrl) {
    return new ProxyAgent(proxyUrl);
  }
  return undefined;
}

// 使用代理的 fetch
async function proxyFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const agent = getProxyAgent();
  if (agent) {
    return undiciFetch(url, {
      ...options,
      dispatcher: agent,
    } as Parameters<typeof undiciFetch>[1]) as unknown as Response;
  }
  return fetch(url, options);
}

interface TTSOptions {
  text: string;
  model?: "s1" | "speech-1.6" | "speech-1.5";
  referenceId?: string;
  format?: "wav" | "pcm" | "mp3" | "opus";
  sampleRate?: number;
  temperature?: number;
  topP?: number;
  latency?: "low" | "balanced" | "normal";
  chunkLength?: number;
  prosody?: {
    speed?: number;
    volume?: number;
  };
}

interface CreateModelOptions {
  title: string;
  description?: string;
  audioFile: File | Blob;
  audioFileName?: string;
  transcript?: string;
  visibility?: "public" | "unlist" | "private";
  enhanceAudioQuality?: boolean;
}

interface ListModelsOptions {
  pageSize?: number;
  pageNumber?: number;
  title?: string;
  self?: boolean;
  sortBy?: "score" | "task_count" | "created_at";
}

interface ModelResponse {
  _id: string;
  type: string;
  title: string;
  description?: string;
  cover_image?: string;
  state: string;
  visibility: string;
  created_at: string;
  updated_at?: string;
  tags?: string[];
  like_count?: number;
  task_count?: number;
  author?: {
    _id: string;
    nickname: string;
    avatar?: string;
  };
}

interface ListModelsResponse {
  total: number;
  items: ModelResponse[];
}

class FishAudioClient {
  private apiKey: string;

  constructor() {
    this.apiKey = process.env.FISH_AUDIO_API_KEY || "";
    if (!this.apiKey) {
      console.warn("FISH_AUDIO_API_KEY is not set");
    }
  }

  private getHeaders(contentType?: string): HeadersInit {
    const headers: HeadersInit = {
      Authorization: `Bearer ${this.apiKey}`,
    };
    if (contentType) {
      headers["Content-Type"] = contentType;
    }
    return headers;
  }

  // 文本转语音
  async tts(options: TTSOptions): Promise<ArrayBuffer> {
    const {
      text,
      model = "s1",
      referenceId,
      format = "mp3",
      sampleRate,
      temperature = 0.7,
      topP = 0.7,
      latency = "normal",
      chunkLength = 300,
      prosody,
    } = options;

    const body: Record<string, unknown> = {
      text,
      model,
      format,
      temperature,
      top_p: topP,
      latency,
      chunk_length: chunkLength,
    };

    if (referenceId) {
      body.reference_id = referenceId;
    }
    if (sampleRate) {
      body.sample_rate = sampleRate;
    }
    if (prosody) {
      body.prosody = prosody;
    }

    const response = await proxyFetch(`${FISH_AUDIO_BASE_URL}/v1/tts`, {
      method: "POST",
      headers: this.getHeaders("application/json"),
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`TTS failed: ${response.status} - ${error}`);
    }

    return response.arrayBuffer();
  }

  // 创建声音模型
  async createModel(options: CreateModelOptions): Promise<ModelResponse> {
    const {
      title,
      description,
      audioFile,
      audioFileName = "audio.mp3",
      transcript,
      visibility = "private",
      enhanceAudioQuality = false,
    } = options;

    const agent = getProxyAgent();

    // 将 Blob/File 转换为 Buffer
    const arrayBuffer = await audioFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (agent) {
      // 使用 undici 的 FormData
      const formData = new UndiciFormData();
      formData.append("type", "tts");
      formData.append("title", title);
      formData.append("train_mode", "fast");
      formData.append("visibility", visibility);
      formData.append("voices", new Blob([buffer]), audioFileName);

      if (description) {
        formData.append("description", description);
      }
      if (transcript) {
        formData.append("texts", transcript);
      }
      if (enhanceAudioQuality) {
        formData.append("enhance_audio_quality", "true");
      }

      const response = await undiciFetch(`${FISH_AUDIO_BASE_URL}/model`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: formData,
        dispatcher: agent,
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`Create model failed: ${response.status} - ${error}`);
      }

      return response.json() as Promise<ModelResponse>;
    }

    // 不使用代理时，使用原生 FormData
    const formData = new FormData();
    formData.append("type", "tts");
    formData.append("title", title);
    formData.append("train_mode", "fast");
    formData.append("visibility", visibility);
    formData.append("voices", audioFile, audioFileName);

    if (description) {
      formData.append("description", description);
    }
    if (transcript) {
      formData.append("texts", transcript);
    }
    if (enhanceAudioQuality) {
      formData.append("enhance_audio_quality", "true");
    }

    const response = await fetch(`${FISH_AUDIO_BASE_URL}/model`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Create model failed: ${response.status} - ${error}`);
    }

    return response.json();
  }

  // 列出模型
  async listModels(
    options: ListModelsOptions = {}
  ): Promise<ListModelsResponse> {
    const {
      pageSize = 50,
      pageNumber = 1,
      title,
      self = false,
      sortBy = "created_at",
    } = options;

    const params = new URLSearchParams({
      page_size: pageSize.toString(),
      page_number: pageNumber.toString(),
      sort_by: sortBy,
    });

    if (self) {
      params.append("self", "true");
    }
    if (title) {
      params.append("title", title);
    }

    const response = await proxyFetch(
      `${FISH_AUDIO_BASE_URL}/model?${params.toString()}`,
      {
        method: "GET",
        headers: this.getHeaders(),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`List models failed: ${response.status} - ${error}`);
    }

    return response.json();
  }

  // 获取模型详情
  async getModel(modelId: string): Promise<ModelResponse> {
    const response = await proxyFetch(`${FISH_AUDIO_BASE_URL}/model/${modelId}`, {
      method: "GET",
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Get model failed: ${response.status} - ${error}`);
    }

    return response.json();
  }

  // 删除模型
  async deleteModel(modelId: string): Promise<void> {
    const response = await proxyFetch(`${FISH_AUDIO_BASE_URL}/model/${modelId}`, {
      method: "DELETE",
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Delete model failed: ${response.status} - ${error}`);
    }
  }
}

export const fishAudio = new FishAudioClient();
