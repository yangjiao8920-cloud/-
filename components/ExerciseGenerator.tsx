
import React, { useState } from 'react';
import { generateWorksheetQuestions } from '../services/geminiService';
import { Worksheet, Question, VisualInfo } from '../types';
import { Printer, RefreshCw, Sparkles, BookOpen, History, ChevronRight, Calendar, CheckCircle2, ChevronLeft, Zap } from 'lucide-react';

interface ExerciseGeneratorProps {
  currentTopic: string;
  worksheets: Worksheet[];
  onGenerate: (worksheet: Worksheet) => void;
}

// --- Visual Renderer Engine (SVG) ---
const VisualRenderer: React.FC<{ info?: VisualInfo }> = ({ info }) => {
  if (!info) return null;

  const { type, params } = info;
  
  // Safety check: ensure params exists to prevent destructuring errors
  if (!params) return null;

  const containerClass = "my-4 p-4 bg-white/50 border-2 border-dashed border-slate-200 rounded-xl flex justify-center items-center relative overflow-hidden min-h-[120px]";

  // Helper to safely extract label string from potential object (Recursive)
  const getSafeLabel = (val: any): string => {
    if (typeof val === 'string') return val;
    if (typeof val === 'number') return String(val);
    if (typeof val === 'object' && val !== null) {
      // Try common keys, recursive check to ensure we get a primitive
      const inner = val.label || val.text || val.value;
      if (inner !== undefined && inner !== val) {
        return getSafeLabel(inner);
      }
      return ''; // Cannot render complex object
    }
    return '';
  };

  switch (type) {
    case 'geometry':
      // Basic shapes
      const { shape, color = '#3b82f6', label, width = 100, height = 100 } = params;
      const safeLabel = getSafeLabel(label);

      return (
        <div className={containerClass}>
          <svg width="200" height="150" viewBox="0 0 200 150" className="drop-shadow-sm">
             {shape === 'rectangle' && <rect x="50" y="25" width={width * 10} height={height * 10} fill={color} stroke="#334155" strokeWidth="2" />}
             {shape === 'square' && <rect x="75" y="25" width="100" height="100" fill={color} stroke="#334155" strokeWidth="2" />}
             {shape === 'circle' && <circle cx="100" cy="75" r="40" fill={color} stroke="#334155" strokeWidth="2" />}
             {shape === 'triangle' && <polygon points="100,25 150,125 50,125" fill={color} stroke="#334155" strokeWidth="2" />}
             {safeLabel && <text x="100" y="145" textAnchor="middle" className="text-sm font-bold fill-slate-600">{safeLabel}</text>}
          </svg>
        </div>
      );

    case 'number_line':
      const { start = 0, end = 10, highlight, label: nlLabel } = params;
      const safeNlLabel = getSafeLabel(nlLabel);
      const step = 200 / (Math.max(1, end - start));

      return (
        <div className={containerClass}>
          <div className="flex flex-col items-center w-full">
            <svg width="240" height="60">
              <line x1="10" y1="30" x2="230" y2="30" stroke="#334155" strokeWidth="2" markerEnd="url(#arrow)" />
              <defs>
                <marker id="arrow" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
                  <path d="M0,0 L0,6 L9,3 z" fill="#334155" />
                </marker>
              </defs>
              {Array.from({ length: end - start + 1 }).map((_, i) => {
                 const val = start + i;
                 const x = 20 + i * step;
                 if (x > 220) return null;
                 return (
                   <g key={i}>
                     <line x1={x} y1="25" x2={x} y2="35" stroke="#334155" strokeWidth="2" />
                     <text x={x} y="50" textAnchor="middle" fontSize="12" fill="#475569">{val}</text>
                     {highlight === val && (
                        <circle cx={x} cy="30" r="4" fill="#ef4444" />
                     )}
                   </g>
                 )
              })}
            </svg>
            {safeNlLabel && <span className="text-xs text-slate-500 font-medium">{safeNlLabel}</span>}
          </div>
        </div>
      );

    case 'grid':
      const { rows = 3, cols = 3, highlightCells = [] } = params;
      return (
        <div className={containerClass}>
          <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
            {Array.from({ length: rows * cols }).map((_, i) => {
              const r = Math.floor(i / cols);
              const c = i % cols;
              const isHighlighted = highlightCells.some((cell: any) => Array.isArray(cell) && cell[0] === r && cell[1] === c);
              return (
                <div 
                  key={i} 
                  className={`w-10 h-10 border-2 rounded flex items-center justify-center text-sm font-bold
                    ${isHighlighted ? 'bg-orange-100 border-orange-400 text-orange-600' : 'bg-white border-slate-200 text-slate-400'}`}
                >
                  {isHighlighted ? '★' : ''}
                </div>
              );
            })}
          </div>
        </div>
      );

    case 'balance':
        const { left, right } = params;
        const safeLeft = getSafeLabel(left);
        const safeRight = getSafeLabel(right);
        return (
          <div className={containerClass}>
             <div className="flex flex-col items-center w-full">
                <div className="flex justify-between items-end w-48 border-b-4 border-slate-700 pb-1 mb-2 relative">
                   <div className="w-20 bg-blue-100/50 rounded p-2 text-center text-xs font-bold text-blue-800 border-2 border-blue-200 absolute bottom-0 left-0 -mb-1 transform -translate-x-2">
                      {safeLeft}
                   </div>
                   <div className="absolute left-1/2 bottom-[-14px] transform -translate-x-1/2 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-b-[12px] border-b-slate-700"></div>
                   <div className="w-20 bg-green-100/50 rounded p-2 text-center text-xs font-bold text-green-800 border-2 border-green-200 absolute bottom-0 right-0 -mb-1 transform translate-x-2">
                      {safeRight}
                   </div>
                </div>
                <p className="text-xs text-slate-400 mt-4">天平保持平衡</p>
             </div>
          </div>
        );
        
    case 'clock':
        const { hour = 12, minute = 0 } = params;
        const hourAngle = (hour % 12) * 30 + minute * 0.5;
        const minuteAngle = minute * 6;
        return (
            <div className={containerClass}>
                <svg width="120" height="120" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="45" fill="white" stroke="#334155" strokeWidth="3" />
                    {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(deg => (
                        <line 
                            key={deg}
                            x1={50 + 40 * Math.sin(deg * Math.PI / 180)} 
                            y1={50 - 40 * Math.cos(deg * Math.PI / 180)}
                            x2={50 + 35 * Math.sin(deg * Math.PI / 180)} 
                            y2={50 - 35 * Math.cos(deg * Math.PI / 180)}
                            stroke="#94a3b8" strokeWidth="2"
                        />
                    ))}
                    <line x1="50" y1="50" x2={50 + 25 * Math.sin(hourAngle * Math.PI / 180)} y2={50 - 25 * Math.cos(hourAngle * Math.PI / 180)} stroke="#1e293b" strokeWidth="4" strokeLinecap="round" />
                    <line x1="50" y1="50" x2={50 + 35 * Math.sin(minuteAngle * Math.PI / 180)} y2={50 - 35 * Math.cos(minuteAngle * Math.PI / 180)} stroke="#ef4444" strokeWidth="2" strokeLinecap="round" />
                    <circle cx="50" cy="50" r="2" fill="#ef4444" />
                </svg>
            </div>
        )

    default:
      return null;
  }
};

const ExerciseGenerator: React.FC<ExerciseGeneratorProps> = ({ currentTopic, worksheets, onGenerate }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeWorksheet, setActiveWorksheet] = useState<Worksheet | null>(worksheets.length > 0 ? worksheets[0] : null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Sync active worksheet if new one is added
  React.useEffect(() => {
    if (worksheets.length > 0 && !activeWorksheet) {
        setActiveWorksheet(worksheets[0]);
    }
  }, [worksheets]);

  const handleGenerate = async () => {
    setIsGenerating(true);
    // Request 10 questions
    const questions = await generateWorksheetQuestions(currentTopic, 10);
    
    const newWorksheet: Worksheet = {
      id: Date.now().toString(),
      topic: currentTopic,
      theme: 'AI 探索之旅',
      date: new Date().toLocaleDateString('zh-CN'),
      questions: questions,
      status: 'generated'
    };

    onGenerate(newWorksheet);
    setActiveWorksheet(newWorksheet);
    setIsGenerating(false);
  };

  const handlePrint = () => {
    window.print();
  };

  // Safe Text Renderer for Options (Recursive)
  const renderSafeText = (content: any): string => {
    if (typeof content === 'string') return content;
    if (typeof content === 'number') return String(content);
    if (typeof content === 'object' && content !== null) {
      const val = content.label || content.text || content.value;
      if (val !== undefined && val !== content) {
        return renderSafeText(val);
      }
      return JSON.stringify(content);
    }
    return '';
  };

  return (
    <div className="flex h-[calc(100vh-100px)] gap-6">
      {/* Inject robust print styles directly into component */}
      <style>{`
        @media print {
          @page { size: A4; margin: 0; }
          body * { visibility: hidden; }
          #printable-area, #printable-area * { visibility: visible; }
          #printable-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 20px;
            background: white !important;
            z-index: 9999;
          }
          .no-print { display: none !important; }
        }
      `}</style>
      
      {/* Sidebar - History */}
      <div className={`transition-all duration-300 ease-in-out flex flex-col bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden no-print
        ${sidebarOpen ? 'w-64' : 'w-0 opacity-0 md:w-0'}`}>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-700 flex items-center gap-2">
            <History size={18} /> 练习记录
          </h3>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-2">
           {worksheets.length === 0 ? (
             <div className="text-center p-4 text-slate-400 text-sm">暂无练习记录</div>
           ) : (
             worksheets.map((ws) => (
               <div 
                 key={ws.id}
                 onClick={() => setActiveWorksheet(ws)}
                 className={`p-3 rounded-lg cursor-pointer transition-colors text-left group
                   ${activeWorksheet?.id === ws.id ? 'bg-blue-50 border border-blue-200' : 'hover:bg-slate-50 border border-transparent'}`}
               >
                 <div className="flex justify-between items-start mb-1">
                    <span className="text-xs font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">{ws.date}</span>
                 </div>
                 <p className={`text-sm font-medium line-clamp-1 ${activeWorksheet?.id === ws.id ? 'text-blue-700' : 'text-slate-700'}`}>
                   {ws.topic}
                 </p>
                 <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                   <CheckCircle2 size={10} /> {ws.questions.length} 题
                 </p>
               </div>
             ))
           )}
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
         {/* Top Bar */}
         <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
            <div className="flex items-center gap-4">
                <button 
                  onClick={() => setSidebarOpen(!sidebarOpen)}
                  className="p-2 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-500"
                >
                  {sidebarOpen ? <ChevronLeft size={20}/> : <ChevronRight size={20}/>}
                </button>
                <div>
                   <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                      <BookOpen className="text-blue-600" /> {/* Straight Icon */}
                      每日培优
                   </h2>
                   <p className="text-sm text-slate-500">今日主题: <span className="font-semibold text-blue-600">{currentTopic}</span></p>
                </div>
            </div>

            <div className="flex gap-3">
               <button 
                 onClick={handleGenerate}
                 disabled={isGenerating}
                 className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-lg shadow-md font-semibold flex items-center gap-2 transition-all transform hover:scale-105 active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
               >
                 {isGenerating ? <RefreshCw className="animate-spin" /> : <Sparkles />}
                 {isGenerating ? "AI 出题中..." : "生成今日练习"}
               </button>
               {activeWorksheet && (
                 <button 
                   type="button"
                   onClick={handlePrint}
                   className="px-4 py-2.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg font-medium flex items-center gap-2 shadow-sm"
                 >
                   <Printer size={18} /> 打印
                 </button>
               )}
            </div>
         </div>

         {/* Worksheet Preview Area (Printable) */}
         <div className="flex-1 bg-slate-50/50 rounded-xl border border-slate-200 overflow-y-auto p-4 md:p-8">
            {activeWorksheet ? (
              <div id="printable-area" className="max-w-4xl mx-auto bg-white shadow-lg p-8 min-h-[800px] print:shadow-none print:w-full">
                {/* Header */}
                <div className="border-b-2 border-slate-800 pb-4 mb-8 flex justify-between items-end">
                   <div>
                      <h1 className="text-3xl font-bold text-slate-800 tracking-tight font-serif">未来数学家 · 培优练习</h1>
                      <div className="flex items-center gap-4 mt-2 text-slate-600">
                         <span className="flex items-center gap-1"><Calendar size={14}/> {activeWorksheet.date}</span>
                         <span className="px-2 py-0.5 bg-slate-100 rounded text-xs font-bold uppercase tracking-wider">{activeWorksheet.topic}</span>
                      </div>
                   </div>
                   <div className="text-right">
                      <div className="text-sm text-slate-400 mb-1">姓名: ______________</div>
                      <div className="text-sm text-slate-400">成绩: ______ / 100</div>
                   </div>
                </div>

                {/* Questions */}
                <div className="space-y-8">
                   {activeWorksheet.questions.map((q, idx) => (
                     <div key={q.id} className="break-inside-avoid">
                        <div className="flex gap-4">
                           <div className={`w-8 h-8 rounded-full text-white flex items-center justify-center font-bold flex-shrink-0 mt-1
                             ${q.difficulty === 'basic' ? 'bg-green-500' : q.difficulty === 'advanced' ? 'bg-blue-500' : 'bg-purple-600'}`}>
                              {idx + 1}
                           </div>
                           <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded border
                                  ${q.difficulty === 'basic' ? 'bg-green-50 text-green-700 border-green-200' : 
                                    q.difficulty === 'advanced' ? 'bg-blue-50 text-blue-700 border-blue-200' : 
                                    'bg-purple-50 text-purple-700 border-purple-200'}`}>
                                  {q.difficulty === 'basic' ? '基础' : q.difficulty === 'advanced' ? '进阶' : '深度思考'}
                                </span>
                              </div>
                              <p className="text-lg text-slate-800 font-medium leading-relaxed font-serif">
                                {q.text}
                              </p>
                              
                              <VisualRenderer info={q.visualInfo} />

                              <div className="mt-4">
                                 {q.type === 'choice' && q.options && (
                                    <div className="grid grid-cols-2 gap-4">
                                       {q.options.map((opt, i) => (
                                          <div key={i} className="border border-slate-200 rounded-lg p-3 text-slate-700 flex items-center gap-3">
                                             <div className="w-5 h-5 rounded-full border border-slate-300"></div>
                                             {renderSafeText(opt)}
                                          </div>
                                       ))}
                                    </div>
                                 )}
                                 {q.type === 'calculation' && (
                                    <div className="border-b border-dashed border-slate-300 h-12 w-1/2"></div>
                                 )}
                                 {q.type === 'word' && (
                                    <div className="border border-slate-100 bg-slate-50 rounded-lg h-24 p-2 text-xs text-slate-400">
                                       解：
                                    </div>
                                 )}
                              </div>
                           </div>
                        </div>
                     </div>
                   ))}
                </div>

                <div className="mt-16 pt-8 border-t border-slate-100 text-center text-slate-400 text-xs flex justify-between">
                   <span>家长签名: ________________</span>
                   <span>未来数学家 AI 生成</span>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-4">
                 <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center">
                    <Zap className="text-slate-300" size={32} />
                 </div>
                 <p>点击上方“生成今日练习”开始挑战！</p>
              </div>
            )}
         </div>
      </div>
    </div>
  );
};

export default ExerciseGenerator;
