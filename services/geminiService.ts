
import { GoogleGenAI, Type } from "@google/genai";
import { GradingResult, Question } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Constants for Models
const MODEL_TEXT = 'gemini-2.5-flash';
const MODEL_VISION = 'gemini-2.5-flash'; 

export const generateWorksheetQuestions = async (topic: string, count: number = 3): Promise<Question[]> => {
  try {
    const prompt = `
      你是中国顶尖的小学奥数教练。请为一名深圳的二年级学生（培优水平）出 ${count} 道每日一练数学题。
      日期：2025年12月3日
      
      当前知识点: ${topic}
      
      要求：
      1. **必须有图**：每道题必须生成 'visualInfo'。小学生不爱看纯文字。
      2. **视觉参数简洁**：
         - 颜色使用柔和的卡通色 (blue, pink, orange, green)。
         - 图形简单有趣。
      3. **题目类型多样**：
         - 几何/空间：描述形状、颜色。
         - 数感/代数：使用数轴、天平或物品（如苹果、无人机）。
         - 逻辑：使用简单的图表或网格。
      4. **深圳/科技元素**：融入大疆无人机、腾讯企鹅、深圳湾大桥等元素。
      5. **JSON格式**：
         - 不要返回 Markdown 代码块。
         - 直接返回 JSON 数组。
      
      VisualInfo 参数指南:
      - 'geometry': { shape: 'triangle'|'rectangle'|'circle'|'star', color: '#hex', label: string }
      - 'clock': { hour: number, minute: number }
      - 'fraction': { numerator: number, denominator: number }
      - 'balance': { left: string, right: string } (文字描述天平两端)
      - 'number_line': { start: number, end: number, highlight: number, label: string }
      - 'grid': { rows: number, cols: number, highlightCells: [[row,col],...] }
    `;

    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              text: { type: Type.STRING },
              type: { type: Type.STRING, enum: ['calculation', 'word', 'choice'] },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              visualInfo: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING, enum: ['geometry', 'clock', 'fraction', 'balance', 'number_line', 'grid'] },
                  params: { type: Type.OBJECT, properties: {}, description: "Flexible params" }
                }
              }
            },
            required: ['id', 'text', 'type', 'visualInfo'],
          },
        },
      },
    });

    if (response.text) {
      return JSON.parse(response.text) as Question[];
    }
    return [];
  } catch (error) {
    console.error("Gemini Gen Error:", error);
    // Fallback mock data with visuals
    return [
      { 
        id: '1', 
        text: `小明在深圳湾公园放无人机。无人机飞行的轨迹形成了一个长方形（如下图）。如果长是 5米，宽是 3米，它的周长是多少？`, 
        type: 'choice',
        options: ['15米', '16米', '12米', '18米'],
        visualInfo: { type: 'geometry', params: { shape: 'rectangle', width: 5, height: 3, label: '5m x 3m', color: '#bfdbfe' } }
      },
      { 
        id: '2', 
        text: `观察下面的数轴。如果小企鹅站在 0 的位置，向右跳了 3 格，又向左跳了 1 格，它现在在哪里？`, 
        type: 'calculation',
        visualInfo: { type: 'number_line', params: { start: 0, end: 10, highlight: 2, label: '?' } }
      },
      {
        id: '3',
        text: `天平左边有 3 个积木，右边有 1 个积木和 10g 的砝码，天平刚好平衡。一个积木重多少克？`, 
        type: 'word',
        visualInfo: { type: 'balance', params: { left: '3个积木', right: '1个积木 + 10g' } }
      }
    ];
  }
};

export const gradeWorksheetImage = async (base64Image: string, topic: string): Promise<GradingResult> => {
  try {
    const prompt = `
      你是一位资深的小学数学老师。请批改这张二年级学生的练习卷照片。
      当前考察主题: ${topic}。
      
      任务：
      1. 识别题目和学生手写答案。
      2. 批改对错。
      3. 分析错误原因（如：计算粗心、进位错误、概念混淆、审题不清）。
      4. 计算总分（0-100）。
      5. 给出建议：
         - 'accelerate' (95分以上): 建议挑战更高阶内容。
         - 'sustain' (70-95分): 基础不错，继续保持。
         - 'remedial' (70分以下): 需要针对性补习基础。
      6. 用中文给出简短的评语，语气要鼓励孩子。
    `;

    const response = await ai.models.generateContent({
      model: MODEL_VISION,
      contents: {
        parts: [
          { inlineData: { mimeType: "image/jpeg", data: base64Image } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            accuracy: { type: Type.NUMBER },
            feedback: { type: Type.STRING },
            suggestion: { type: Type.STRING, enum: ['accelerate', 'sustain', 'remedial'] },
            mistakes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  date: { type: Type.STRING },
                  questionText: { type: Type.STRING },
                  studentAnswer: { type: Type.STRING },
                  correctAnswer: { type: Type.STRING },
                  reason: { type: Type.STRING },
                  topic: { type: Type.STRING }
                }
              }
            }
          },
          required: ['accuracy', 'mistakes', 'suggestion', 'feedback']
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as GradingResult;
    }
    throw new Error("No response text");
  } catch (error) {
    console.error("Gemini Grading Error:", error);
    return {
      accuracy: 0,
      mistakes: [],
      feedback: "系统繁忙，无法批改，请检查网络或图片清晰度。",
      suggestion: 'sustain'
    };
  }
};

export const suggestLearningPathAdjustment = async (currentPerformance: GradingResult, currentTopic: string): Promise<string> => {
  try {
      const prompt = `
        学生在 "${currentTopic}" 上的得分是 ${currentPerformance.accuracy}%。
        AI诊断: ${currentPerformance.feedback}.
        系统建议: ${currentPerformance.suggestion}.
        
        请给深圳家长写一段简短的建议（50字以内）。
        如果是 'accelerate'，建议尝试下一阶段的奥数思维训练。
        如果是 'remedial'，建议回归课本基础练习。
        语气专业且亲切。
      `;
      
      const response = await ai.models.generateContent({
          model: MODEL_TEXT,
          contents: prompt
      });
      return response.text || "建议按原计划继续学习。";
  } catch (e) {
      return "根据近期表现，建议调整学习节奏。";
  }
}
