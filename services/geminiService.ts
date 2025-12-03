
import { GoogleGenAI, Type } from "@google/genai";
import { GradingResult, Question, LLMConfig, LearningNode } from "../types";

// Default Config (Env fallback)
const DEFAULT_GEMINI_KEY = process.env.API_KEY || '';

// --- Helper: Get Configuration ---
const getConfig = (): LLMConfig => {
  try {
    const stored = localStorage.getItem('fm_llm_config');
    if (stored) return JSON.parse(stored);
  } catch (e) {
    console.warn("Failed to load config", e);
  }
  return {
    provider: 'gemini',
    apiKey: DEFAULT_GEMINI_KEY,
    modelName: 'gemini-2.5-flash'
  };
};

// --- Helper: Generic Chat Completion ---
const callLLM = async (systemPrompt: string, userPrompt: string, jsonMode: boolean = true): Promise<string> => {
  const config = getConfig();

  // 1. Google Gemini (via SDK)
  if (config.provider === 'gemini') {
    // If no key configured, try to use process.env, otherwise fail gracefully
    const apiKey = config.apiKey || DEFAULT_GEMINI_KEY;
    if (!apiKey) throw new Error("Missing Gemini API Key");

    const ai = new GoogleGenAI({ apiKey });
    const modelId = config.modelName || 'gemini-2.5-flash';
    
    try {
      const response = await ai.models.generateContent({
        model: modelId,
        contents: userPrompt,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: jsonMode ? "application/json" : "text/plain",
        }
      });
      return response.text || "";
    } catch (error) {
      console.error("Gemini API Error:", error);
      throw error;
    }
  } 
  
  // 2. OpenAI / DeepSeek / Custom (via Fetch)
  else {
    const apiKey = config.apiKey;
    const baseUrl = config.baseUrl || (config.provider === 'openai' ? 'https://api.openai.com/v1' : 'https://api.deepseek.com/v1');
    const model = config.modelName || (config.provider === 'deepseek' ? 'deepseek-chat' : 'gpt-4o');

    if (!apiKey) throw new Error(`Missing API Key for ${config.provider}`);

    try {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ],
          response_format: jsonMode ? { type: "json_object" } : undefined,
          temperature: 0.7
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`API Error ${response.status}: ${errText}`);
      }

      const data = await response.json();
      return data.choices?.[0]?.message?.content || "";
    } catch (error) {
      console.error(`${config.provider} API Error:`, error);
      throw error;
    }
  }
};

// --- 1. Generate Questions ---
export const generateWorksheetQuestions = async (topic: string, count: number = 10): Promise<Question[]> => {
  const systemPrompt = `
    你是中国顶尖的小学奥数教练。请为一名深圳的二年级学生（培优水平）出题。
    
    【重要】题目结构要求（共10题）：
    1. **基础巩固 (3题)**: 考察基本概念和计算，建立信心。难度: basic。
    2. **进阶提升 (4题)**: 结合生活场景的应用题或简单的逻辑推理。难度: advanced。
    3. **深度思考 (3题)**: 奥数思维题，如逆向思维、数形结合、复杂逻辑。难度: deep。
    
    通用要求：
    1. **必须有图**：每道题必须生成 'visualInfo'。
    2. **视觉参数简洁**：颜色柔和 (blue, pink, orange, green)，图形简单。
    3. **深圳/科技元素**：适当融入大疆无人机、腾讯企鹅、深圳湾、地铁等元素。
    4. **JSON格式**：直接返回 JSON 数组。
    
    VisualInfo 指南:
    - 'geometry': { shape: 'triangle'|'rectangle'|'circle'|'star', color: '#hex', label: string }
    - 'clock': { hour: number, minute: number }
    - 'fraction': { numerator: number, denominator: number }
    - 'balance': { left: string, right: string }
    - 'number_line': { start: number, end: number, highlight: number, label: string }
    - 'grid': { rows: number, cols: number, highlightCells: [[row,col],...] }
  `;

  const userPrompt = `
    日期：2025年12月3日
    当前知识点: ${topic}
    请生成 ${count} 道题目，返回纯 JSON 数组格式。
    Example JSON format:
    [
      { "id": "1", "text": "...", "type": "choice", "difficulty": "basic", "options": ["A","B"], "visualInfo": {...} }
    ]
  `;

  try {
    const rawText = await callLLM(systemPrompt, userPrompt, true);
    // Clean markdown code blocks if present
    const jsonStr = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(jsonStr) as Question[];
  } catch (error) {
    console.error("Gen Question Error:", error);
    // Return Fallback Data
    return getFallbackQuestions();
  }
};

// --- 2. Grade Worksheet ---
export const gradeWorksheetImage = async (base64Image: string, topic: string): Promise<GradingResult> => {
  const config = getConfig();
  
  if (config.provider !== 'gemini') {
    console.warn("Vision grading is optimized for Gemini. Using Text-Only simulation for others.");
    return {
      accuracy: 0,
      mistakes: [],
      feedback: "当前配置的模型不支持或未适配图片批改功能，请切换回 Gemini。",
      suggestion: 'sustain'
    };
  }

  try {
     const apiKey = config.apiKey || DEFAULT_GEMINI_KEY;
     if (!apiKey) throw new Error("Missing Gemini Key");
     
     const ai = new GoogleGenAI({ apiKey });
     const prompt = `
      你是一位资深的小学数学老师。请批改这张二年级学生的练习卷照片。
      当前考察主题: ${topic}。
      任务：识别题目和手写答案，批改对错，分析错误原因，计算总分（0-100）。
      返回JSON格式：{ accuracy: number, feedback: string, suggestion: 'accelerate'|'sustain'|'remedial', mistakes: [...] }
      
      Mistake对象结构: { questionText: string, studentAnswer: string, correctAnswer: string, reason: string, topic: string }
    `;

    const response = await ai.models.generateContent({
      model: config.modelName || 'gemini-2.5-flash',
      contents: {
        parts: [
          { inlineData: { mimeType: "image/jpeg", data: base64Image } },
          { text: prompt }
        ]
      },
      config: { responseMimeType: "application/json" }
    });

    if (response.text) return JSON.parse(response.text) as GradingResult;
    throw new Error("No response");
  } catch (error) {
    console.error("Grading Error:", error);
    return { accuracy: 0, mistakes: [], feedback: "批改失败，请重试。", suggestion: 'sustain' };
  }
};

// --- 3. Custom Curriculum Generation ---
export const generateCustomCurriculum = async (profileDescription: string): Promise<LearningNode[]> => {
  const systemPrompt = `
    你是课程设计专家。请根据家长的描述，重新设计小学1-6年级的“螺旋式数学课程体系”。
    必须包含所有小学知识点，并渗透初高中思想（代数、几何、数论、组合）。
    
    返回格式要求：
    JSON数组，包含6个对象（1-6年级），每个年级包含4个季度(quarters)，每个季度包含3个月份(children)。
    结构参考：
    [
      {
        "id": "y1", "title": "一年级：主题", "planType": "year", "children": [
           { "id": "y1-q1", "title": "Q1...", "planType": "quarter", "children": [...] }
        ]
      }
    ]
  `;
  
  const userPrompt = `家长描述：${profileDescription}。请生成完整的JSON课程数据。`;

  try {
    const rawText = await callLLM(systemPrompt, userPrompt, true);
    const jsonStr = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(jsonStr) as LearningNode[];
  } catch (error) {
    console.error("Curriculum Gen Error:", error);
    throw error;
  }
};

// --- 4. Generate Similar Questions (Remedial) ---
export const generateSimilarQuestions = async (originalQuestion: string, reason: string): Promise<Question[]> => {
    const systemPrompt = `
      你是一位小学数学辅导老师。学生在以下题目上犯了错误，原因为：${reason}。
      请生成 3 道"举一反三"的变式练习题，帮助学生巩固该知识点。
      题目难度应与原题相当或略低，侧重于概念理解。
      
      返回格式：Question JSON数组。包含 visualInfo。
    `;
    const userPrompt = `原题：${originalQuestion}。请生成3道变式题。`;

    try {
        const rawText = await callLLM(systemPrompt, userPrompt, true);
        const jsonStr = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(jsonStr) as Question[];
    } catch (error) {
        console.error("Similar Q Gen Error:", error);
        return getFallbackQuestions().slice(0, 3);
    }
};

// --- Fallback Data ---
const getFallbackQuestions = (): Question[] => [
  { 
    id: '1', 
    text: `【基础】小明在深圳湾公园放无人机。无人机飞行的轨迹形成了一个长方形（如下图）。如果长是 5米，宽是 3米，它的周长是多少？`, 
    type: 'choice',
    difficulty: 'basic',
    options: ['15米', '16米', '12米', '18米'],
    visualInfo: { type: 'geometry', params: { shape: 'rectangle', width: 5, height: 3, label: '5m x 3m', color: '#bfdbfe' } }
  },
  { 
    id: '2', 
    text: `【基础】地铁11号线列车原有 45 人，到站后下车 12 人，上车 8 人。现在车上有多少人？`, 
    type: 'calculation',
    difficulty: 'basic',
    visualInfo: { type: 'grid', params: { rows: 2, cols: 5, highlightCells: [[0,0],[0,1]] } }
  },
  { 
    id: '3', 
    text: `【基础】现在是下午 3:30，小红开始做作业，做了一个小时。作业做完时是几点？`, 
    type: 'choice',
    difficulty: 'basic',
    options: ['4:00', '4:30', '5:00', '5:30'],
    visualInfo: { type: 'clock', params: { hour: 4, minute: 30 } }
  },
  { 
    id: '4', 
    text: `【进阶】观察下面的数轴。如果小企鹅站在 0 的位置，向右跳了 3 格，又向左跳了 1 格，它现在在哪里？`, 
    type: 'calculation',
    difficulty: 'advanced',
    visualInfo: { type: 'number_line', params: { start: 0, end: 10, highlight: 2, label: '?' } }
  },
  { 
    id: '5', 
    text: `【进阶】一个正方形的边长增加 2 厘米，周长会增加多少厘米？`, 
    type: 'choice',
    difficulty: 'advanced',
    options: ['2厘米', '4厘米', '8厘米', '16厘米'],
    visualInfo: { type: 'geometry', params: { shape: 'square', width: 4, height: 4, label: '+2cm', color: '#bbf7d0' } }
  },
  { 
    id: '6', 
    text: `【进阶】把一根木头锯成 4 段需要 12 分钟。如果锯成 6 段需要多少分钟？（假设锯每次时间相同）`, 
    type: 'choice',
    difficulty: 'advanced',
    options: ['16分钟', '18分钟', '20分钟', '24分钟'],
    visualInfo: { type: 'number_line', params: { start: 0, end: 6, highlight: 4, label: '段数' } }
  },
  { 
    id: '7', 
    text: `【进阶】简单的逻辑推理：A、B、C 三人赛跑。A 说：“我不是第一。” B 说：“我是第二。” C 说：“我不跑最后。” 请问第一名是谁？`, 
    type: 'choice',
    difficulty: 'advanced',
    options: ['A', 'B', 'C'],
    visualInfo: { type: 'grid', params: { rows: 1, cols: 3, highlightCells: [] } }
  },
  {
    id: '8',
    text: `【深度】天平左边有 3 个积木，右边有 1 个积木和 10g 的砝码，天平刚好平衡。一个积木重多少克？`, 
    type: 'word',
    difficulty: 'deep',
    visualInfo: { type: 'balance', params: { left: '3个积木', right: '1个积木 + 10g' } }
  },
  {
    id: '9',
    text: `【深度】定义新运算：a ⊕ b = a + b + a × b。求 2 ⊕ 3 的值。`, 
    type: 'calculation',
    difficulty: 'deep',
    visualInfo: { type: 'grid', params: { rows: 2, cols: 2, highlightCells: [[0,0],[1,1]] } }
  },
  {
    id: '10',
    text: `【深度】鸡兔同笼，共有头 10 个，脚 28 只。问鸡和兔各有多少只？`, 
    type: 'word',
    difficulty: 'deep',
    visualInfo: { type: 'geometry', params: { shape: 'circle', color: '#fcd34d', label: '10个头' } }
  }
];
