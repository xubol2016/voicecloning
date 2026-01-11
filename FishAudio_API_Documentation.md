# Fish Audio API 完整文档

> 文档来源: https://docs.fish.audio 及 https://fish.audio
> 更新时间: 2026-01-09

---

## 目录

1. [概述](#概述)
2. [快速入门](#快速入门)
3. [认证方式](#认证方式)
4. [定价与速率限制](#定价与速率限制)
5. [TTS API (文本转语音)](#tts-api-文本转语音)
6. [ASR API (语音转文字)](#asr-api-语音转文字)
7. [Model API (模型管理)](#model-api-模型管理)
8. [SDK 使用](#sdk-使用)

---

## 概述

Fish Audio 是一个强大的语音生成平台，提供以下核心功能：

- **文本转语音 (TTS)**: 高质量、低延迟的语音合成
- **语音克隆 (Voice Cloning)**: 从音频样本创建自定义声音模型
- **语音转文字 (ASR)**: 自动语音识别和转录
- **实时流式传输**: 支持 WebSocket 的实时音频流

**API 基础地址**: `https://api.fish.audio`

---

## 快速入门

### 1. 创建账户
访问 https://fish.audio/auth/signup 注册并验证邮箱

### 2. 获取 API Key
在 https://fish.audio/app/api-keys/ 创建新的 API 密钥

### 3. 发送首个请求

```bash
curl -X POST "https://api.fish.audio/v1/tts" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "text": "你好，这是一个测试。",
    "model": "s1"
  }' \
  --output output.mp3
```

---

## 认证方式

所有 API 请求都需要在 Header 中包含 Bearer Token：

```
Authorization: Bearer <YOUR_API_KEY>
```

**重要**: 请妥善保管您的 API 密钥，不要将其提交到版本控制系统中。

---

## 定价与速率限制

### TTS 定价

| 模型 | 价格 |
|------|------|
| speech-1.5 | $15.00 / 百万 UTF-8 字节 |
| speech-1.6 | $15.00 / 百万 UTF-8 字节 |
| s1 | $15.00 / 百万 UTF-8 字节 |

> 参考: 一百万 UTF-8 字节约等于 18 万英文单词或约 12 小时的语音

### ASR 定价

| 模型 | 价格 |
|------|------|
| transcribe-1 | $0.36 / 音频小时 |

### 并发请求限制

| 等级 | 条件 | 并发数 |
|------|------|--------|
| Starter | 累计付费 < $100 | 5 个并发请求 |
| Elevated | 累计付费 >= $100 | 15 个并发请求 |
| Enterprise | 联系商务 | 自定义 |

**注意**: API 访问无订阅费或最低消费要求。

---

## TTS API (文本转语音)

### 端点

```
POST https://api.fish.audio/v1/tts
```

### 请求头

| 头部 | 值 |
|------|-----|
| Authorization | Bearer <token> |
| Content-Type | application/json 或 application/msgpack |

### 请求参数

| 参数 | 类型 | 默认值 | 必填 | 描述 |
|------|------|--------|------|------|
| text | string | - | **是** | 要转换为语音的文本 |
| model | enum | s1 | 否 | TTS 模型: `s1` (推荐), `speech-1.6`, `speech-1.5` |
| reference_id | string | null | 否 | 声音模型 ID (用于声音克隆) |
| format | enum | mp3 | 否 | 输出格式: `wav`, `pcm`, `mp3`, `opus` |
| sample_rate | integer | null | 否 | 音频采样率 (Hz) |
| temperature | number | 0.7 | 否 | 控制表达力 (范围 0-1) |
| top_p | number | 0.7 | 否 | 核采样多样性控制 |
| latency | enum | normal | 否 | 延迟质量权衡: `low`, `balanced`, `normal` |
| chunk_length | integer | 300 | 否 | 文本分段大小 (100-300) |
| prosody | object | - | 否 | 语速和音量调整 |

### Prosody 对象

```json
{
  "speed": 1.0,    // 范围: 0.5-2.0
  "volume": 0      // 单位: dB
}
```

### 音频格式规格

| 格式 | 采样率 | 其他参数 |
|------|--------|----------|
| WAV/PCM | 8-44.1kHz | 16-bit 单声道 |
| MP3 | 32-44.1kHz | 64-192kbps 比特率 |
| Opus | 48kHz | -1000 (自动) 至 64kbps |

### 响应

- **200**: 成功，返回音频流
- **401**: 认证失败
- **402**: 余额不足
- **422**: 请求参数验证错误

### 示例请求

```python
import requests

url = "https://api.fish.audio/v1/tts"
headers = {
    "Authorization": "Bearer YOUR_API_KEY",
    "Content-Type": "application/json"
}
data = {
    "text": "你好，世界！",
    "model": "s1",
    "format": "mp3",
    "reference_id": "YOUR_VOICE_MODEL_ID"  # 可选
}

response = requests.post(url, headers=headers, json=data)

with open("output.mp3", "wb") as f:
    f.write(response.content)
```

---

## ASR API (语音转文字)

### 端点

```
POST https://api.fish.audio/v1/asr
```

### 请求参数 (multipart/form-data)

| 参数 | 类型 | 必填 | 描述 |
|------|------|------|------|
| audio | file | **是** | 要转录的音频文件 |
| language | string | 否 | 语音识别语言 |
| ignore_timestamps | boolean | 否 | 是否忽略时间戳 (默认: true)；对于 < 30 秒的音频，设为 false 会增加延迟 |

### 响应格式

```json
{
  "text": "转录的完整文本",
  "duration": 123.45,
  "segments": [
    {
      "text": "分段文本",
      "start": 0.0,
      "end": 5.2
    }
  ]
}
```

### 响应字段说明

| 字段 | 类型 | 描述 |
|------|------|------|
| text | string | 完整转录文本 |
| duration | number | 音频时长 (秒) |
| segments | array | 分段对象数组 |
| segments[].text | string | 分段文本 |
| segments[].start | number | 分段开始时间 (秒) |
| segments[].end | number | 分段结束时间 (秒) |

### 示例请求

```python
import requests

url = "https://api.fish.audio/v1/asr"
headers = {
    "Authorization": "Bearer YOUR_API_KEY"
}
files = {
    "audio": open("audio.mp3", "rb")
}
data = {
    "language": "zh",
    "ignore_timestamps": False
}

response = requests.post(url, headers=headers, files=files, data=data)
result = response.json()
print(result["text"])
```

---

## Model API (模型管理)

### 1. 列出模型

```
GET https://api.fish.audio/model
```

#### 查询参数

| 参数 | 类型 | 默认值 | 描述 |
|------|------|--------|------|
| page_size | integer | 10 | 每页结果数 |
| page_number | integer | 1 | 页码 |
| title | string | null | 按标题筛选 |
| tag | array/string | - | 按标签筛选 |
| self | boolean | false | 仅返回自己创建的模型 |
| author_id | string | null | 按作者 ID 筛选 |
| language | array/string | - | 按语言筛选 |
| sort_by | enum | score | 排序方式: `score`, `task_count`, `created_at` |

#### 响应

```json
{
  "total": 100,
  "items": [
    {
      "_id": "model_id",
      "type": "tts",
      "title": "模型名称",
      "description": "模型描述",
      "cover_image": "https://...",
      "state": "trained",
      "tags": ["tag1", "tag2"],
      "created_at": "2024-01-01T00:00:00Z",
      "visibility": "public",
      "like_count": 100,
      "task_count": 1000,
      "author": {
        "_id": "author_id",
        "nickname": "作者名",
        "avatar": "https://..."
      }
    }
  ]
}
```

---

### 2. 创建模型

```
POST https://api.fish.audio/model
```

**Content-Type**: `multipart/form-data`

#### 必填参数

| 参数 | 类型 | 描述 |
|------|------|------|
| type | enum | 模型类型，必须为 `tts` |
| title | string | 模型名称 |
| train_mode | enum | 必须为 `fast` (创建后立即可用) |
| voices | file[] | 用于训练的音频文件 |

#### 可选参数

| 参数 | 类型 | 默认值 | 描述 |
|------|------|--------|------|
| visibility | enum | public | 可见性: `public`, `unlist`, `private` |
| description | string | - | 模型描述 |
| cover_image | file | - | 封面图片 (公开模型必需) |
| texts | string[] | - | 与音频对应的文本转录 (若省略则自动 ASR) |
| tags | string[] | - | 分类标签 |
| enhance_audio_quality | boolean | false | 是否增强输出质量 |

#### 响应 (201)

```json
{
  "_id": "new_model_id",
  "title": "模型名称",
  "description": "模型描述",
  "state": "trained",
  "visibility": "public",
  "train_mode": "fast",
  "created_at": "2024-01-01T00:00:00Z"
}
```

---

### 3. 获取模型详情

```
GET https://api.fish.audio/model/{id}
```

#### 路径参数

| 参数 | 类型 | 描述 |
|------|------|------|
| id | string | 模型唯一标识符 |

#### 响应 (200)

```json
{
  "_id": "model_id",
  "type": "tts",
  "title": "模型名称",
  "description": "模型描述",
  "cover_image": "https://...",
  "state": "trained",
  "tags": ["tag1"],
  "visibility": "public",
  "train_mode": "fast",
  "samples": [
    {
      "title": "样本1",
      "text": "样本文本",
      "audio": "https://..."
    }
  ],
  "languages": ["zh", "en"],
  "author": {
    "_id": "author_id",
    "nickname": "作者名"
  }
}
```

---

### 4. 更新模型

```
PATCH https://api.fish.audio/model/{id}
```

#### 路径参数

| 参数 | 类型 | 描述 |
|------|------|------|
| id | string | 模型唯一标识符 |

#### 请求体参数 (均为可选)

| 参数 | 类型 | 描述 |
|------|------|------|
| title | string | 新标题 |
| description | string | 新描述 |
| cover_image | file | 新封面图片 |
| visibility | enum | 新可见性 |
| tags | string[] | 新标签 |

#### 响应

- **200**: 更新成功
- **401**: 认证失败
- **422**: 验证错误

---

### 5. 删除模型

```
DELETE https://api.fish.audio/model/{id}
```

#### 路径参数

| 参数 | 类型 | 描述 |
|------|------|------|
| id | string | 模型唯一标识符 |

#### 响应

- **200**: 删除成功
- **401**: 认证失败
- **422**: 验证错误

---

## SDK 使用

### Python SDK

#### 安装

```bash
pip install fish-audio-sdk
```

#### 基本使用

```python
from fish_audio_sdk import FishAudio

# 初始化客户端
client = FishAudio(api_key="YOUR_API_KEY")

# 文本转语音
audio = client.tts.convert(
    text="你好，世界！",
    voice_id="VOICE_MODEL_ID"  # 可选
)

# 保存音频
with open("output.mp3", "wb") as f:
    f.write(audio)
```

### JavaScript SDK

#### 安装

```bash
npm install fish-audio
```

#### 基本使用

```javascript
const { FishAudio } = require('fish-audio');

// 初始化客户端
const client = new FishAudio({ apiKey: 'YOUR_API_KEY' });

// 文本转语音
const audio = await client.textToSpeech.convert({
  text: '你好，世界！',
  voiceId: 'VOICE_MODEL_ID'  // 可选
});

// 保存音频
fs.writeFileSync('output.mp3', audio);
```

---

## 最佳实践

### 声音克隆建议

1. **音频质量**: 使用清晰、无背景噪音的录音
2. **时长**: 建议 10-30 秒的参考音频
3. **格式**: 支持常见音频格式 (WAV, MP3, M4A 等)
4. **文本**: 提供准确的文本转录可以提高克隆质量

### 性能优化

1. **使用 reference_id**: 预先创建模型并使用 reference_id 可以减少延迟
2. **选择合适的延迟模式**: 根据应用场景选择 `low`, `balanced`, 或 `normal`
3. **合理设置 chunk_length**: 较大的值可能提高质量但增加延迟

---

## 错误码说明

| 状态码 | 含义 |
|--------|------|
| 200 | 请求成功 |
| 201 | 创建成功 |
| 401 | 认证失败 (API Key 无效或缺失) |
| 402 | 余额不足 |
| 404 | 资源不存在 |
| 422 | 请求参数验证错误 |

---

## 相关链接

- **官方文档**: https://docs.fish.audio
- **API Keys 管理**: https://fish.audio/app/api-keys/
- **声音市场**: https://fish.audio
- **Discord 社区**: 可在官网找到链接

---

*本文档基于 Fish Audio 官方文档整理，如有更新请以官方文档为准。*
