
import React, { useState } from 'react';
import { Settings, Cpu, Key, Globe, Database, Sparkles, AlertCircle, Save, Check, CheckCircle } from 'lucide-react';
import { LLMConfig, LLMProvider } from '../types';
import { generateCustomCurriculum } from '../services/geminiService';

interface ConfigPageProps {
  config: LLMConfig;
  onUpdateConfig: (cfg: LLMConfig) => void;
  onUpdatePath: (path: any[]) => void;
}

const ConfigPage: React.FC<ConfigPageProps> = ({ config, onUpdateConfig, onUpdatePath }) => {
  const [localConfig, setLocalConfig] = useState<LLMConfig>(config);
  const [isSaved, setIsSaved] = useState(false);
  
  // Custom Curriculum State
  const [childDesc, setChildDesc] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [genStatus, setGenStatus] = useState<'idle'|'success'|'error'>('idle');

  const providers: { id: LLMProvider; name: string }[] = [
    { id: 'gemini', name: 'Google Gemini' },
    { id: 'openai', name: 'OpenAI (GPT-4)' },
    { id: 'deepseek', name: 'DeepSeek (深度求索)' },
    { id: 'custom', name: 'Custom (OpenAI Compatible)' },
  ];

  const handleSave = () => {
    onUpdateConfig(localConfig);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const handleGenerateCurriculum = async () => {
    if (!childDesc.trim()) return;
    setIsGenerating(true);
    setGenStatus('idle');
    try {
      const newPath = await generateCustomCurriculum(childDesc);
      onUpdatePath(newPath);
      setGenStatus('success');
    } catch (e) {
      console.error(e);
      setGenStatus('error');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center gap-4">
        <div className="p-3 bg-slate-100 text-slate-600 rounded-full">
          <Settings size={24} />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-800">系统配置</h2>
          <p className="text-slate-500 text-sm">管理大模型接口与个性化课程设置</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* 1. LLM API Configuration */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex flex-col">
          <h3 className="font-bold text-slate-700 mb-6 flex items-center gap-2 border-b border-slate-100 pb-4">
            <Cpu size={18} className="text-blue-500"/> 模型接口配置
          </h3>
          
          <div className="space-y-5 flex-1">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">供应商 (Provider)</label>
              <div className="grid grid-cols-2 gap-3">
                {providers.map(p => (
                  <button
                    key={p.id}
                    onClick={() => setLocalConfig({ 
                      ...localConfig, 
                      provider: p.id,
                      // Set default models when switching
                      modelName: p.id === 'gemini' ? 'gemini-2.5-flash' : 
                                 p.id === 'openai' ? 'gpt-4o' : 
                                 p.id === 'deepseek' ? 'deepseek-chat' : ''
                    })}
                    className={`px-3 py-2.5 rounded-lg text-sm font-medium border text-left flex items-center gap-2 transition-all
                      ${localConfig.provider === p.id 
                        ? 'bg-blue-50 border-blue-500 text-blue-700 ring-1 ring-blue-500' 
                        : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'}`}
                  >
                    <div className={`w-2 h-2 rounded-full ${localConfig.provider === p.id ? 'bg-blue-500' : 'bg-slate-300'}`} />
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1">
                <Key size={14} /> API Key
              </label>
              <input 
                type="password" 
                value={localConfig.apiKey}
                onChange={(e) => setLocalConfig({...localConfig, apiKey: e.target.value})}
                placeholder={`输入 ${localConfig.provider} API Key`}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-shadow"
              />
              <p className="text-xs text-slate-400 mt-1">密钥仅保存在本地浏览器中，不会上传至服务器。</p>
            </div>

            {localConfig.provider !== 'gemini' && (
              <div className="animate-fade-in">
                <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1">
                  <Globe size={14} /> Base URL (选填)
                </label>
                <input 
                  type="text" 
                  value={localConfig.baseUrl || ''}
                  onChange={(e) => setLocalConfig({...localConfig, baseUrl: e.target.value})}
                  placeholder={localConfig.provider === 'deepseek' ? 'https://api.deepseek.com' : 'https://api.openai.com/v1'}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1">
                <Database size={14} /> 模型名称
              </label>
              <input 
                type="text" 
                value={localConfig.modelName}
                onChange={(e) => setLocalConfig({...localConfig, modelName: e.target.value})}
                placeholder="例如: gemini-2.5-flash, gpt-4o"
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-slate-100">
            <button 
              onClick={handleSave}
              className={`w-full py-2.5 rounded-lg font-bold flex items-center justify-center gap-2 transition-all
                ${isSaved ? 'bg-green-500 text-white' : 'bg-slate-800 text-white hover:bg-slate-900'}`}
            >
              {isSaved ? <Check size={18} /> : <Save size={18} />}
              {isSaved ? '配置已保存' : '保存配置'}
            </button>
          </div>
        </div>

        {/* 2. Custom Curriculum Generator */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex flex-col">
          <h3 className="font-bold text-slate-700 mb-6 flex items-center gap-2 border-b border-slate-100 pb-4">
            <Sparkles size={18} className="text-purple-500"/> 个性化课程重构
          </h3>

          <div className="space-y-4 flex-1">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-100">
              <div className="flex gap-2">
                <AlertCircle className="text-blue-600 flex-shrink-0" size={18} />
                <p className="text-sm text-blue-800 leading-relaxed">
                  AI 可以根据孩子的兴趣和特点，为您重新设计全套 6 年的学习路径。
                  <br/>注意：这将覆盖当前的“学习路径”数据。
                </p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">孩子特点描述</label>
              <textarea 
                value={childDesc}
                onChange={(e) => setChildDesc(e.target.value)}
                placeholder="例如：孩子对几何图形特别感兴趣，喜欢画画，但对枯燥的数字计算比较抗拒。希望能通过图形结合的方式多安排一些逻辑推理的内容，并提前渗透一些初中的几何证明思想。"
                className="w-full h-40 border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
              />
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-slate-100">
            <button 
              onClick={handleGenerateCurriculum}
              disabled={isGenerating || !childDesc.trim()}
              className="w-full py-2.5 bg-purple-600 text-white rounded-lg font-bold shadow-md hover:bg-purple-700 disabled:opacity-50 flex items-center justify-center gap-2 transition-all"
            >
              {isGenerating ? <Settings className="animate-spin" size={18}/> : <Sparkles size={18} />}
              {isGenerating ? 'AI 正在设计课程 (约30秒)...' : '生成专属课程体系'}
            </button>
            {genStatus === 'success' && (
              <p className="text-green-600 text-sm text-center mt-3 flex items-center justify-center gap-1">
                <CheckCircle size={14} /> 课程已更新！请前往“学习路径”查看。
              </p>
            )}
            {genStatus === 'error' && (
              <p className="text-red-500 text-sm text-center mt-3">
                生成失败，请检查网络或 API 配置。
              </p>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default ConfigPage;
