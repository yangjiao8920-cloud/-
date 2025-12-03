
import React, { useState } from 'react';
import { Mistake, Question } from '../types';
import { AlertTriangle, RotateCcw, Image as ImageIcon, Loader2, X } from 'lucide-react';
import { generateSimilarQuestions } from '../services/geminiService';

interface MistakeBookProps {
  mistakes: Mistake[];
}

const MistakeBook: React.FC<MistakeBookProps> = ({ mistakes }) => {
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [similarQuestionsMap, setSimilarQuestionsMap] = useState<Record<string, Question[]>>({});
  const [activeModal, setActiveModal] = useState<string | null>(null); // 'image' | 'practice'
  const [selectedMistake, setSelectedMistake] = useState<Mistake | null>(null);

  const handleGenerateSimilar = async (mistake: Mistake) => {
    setGeneratingId(mistake.id);
    try {
      const questions = await generateSimilarQuestions(mistake.questionText, mistake.reason);
      setSimilarQuestionsMap(prev => ({ ...prev, [mistake.id]: questions }));
      setSelectedMistake(mistake);
      setActiveModal('practice');
    } catch (e) {
      console.error(e);
      alert("生成失败，请重试");
    } finally {
      setGeneratingId(null);
    }
  };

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
    <div className="space-y-6 relative">
       <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex justify-between items-center">
         <div>
           <h2 className="text-xl font-bold text-slate-800">智能错题本</h2>
           <p className="text-slate-500">复习错题是巩固知识最快的方法。</p>
         </div>
         <div className="bg-red-50 text-red-600 px-4 py-2 rounded-lg font-semibold">
           共 {mistakes.length} 道错题
         </div>
       </div>

       <div className="grid grid-cols-1 gap-4">
         {mistakes.length === 0 ? (
           <div className="text-center py-12 text-slate-400">
             <p>太棒了！目前没有错题记录。</p>
           </div>
         ) : (
           mistakes.map((mistake) => (
             <div key={mistake.id} className="bg-white p-6 rounded-xl shadow-sm border border-l-4 border-l-red-500 border-slate-100">
               <div className="flex flex-col md:flex-row gap-6">
                 <div className="flex-1">
                   <div className="flex items-center gap-2 mb-3">
                     <span className="text-xs font-bold text-slate-500 uppercase tracking-wider bg-slate-100 px-2 py-1 rounded">
                       {mistake.topic}
                     </span>
                     <span className="text-xs text-slate-400">{mistake.date}</span>
                   </div>
                   
                   <p className="text-lg font-medium text-slate-800 mb-4 font-serif">
                     {mistake.questionText}
                   </p>
                   
                   <div className="flex gap-4 mb-4">
                     {mistake.sourceImageUrl && (
                        <div 
                          className="w-24 h-24 bg-slate-100 rounded-lg border border-slate-200 flex items-center justify-center cursor-pointer hover:opacity-80 relative overflow-hidden group"
                          onClick={() => { setSelectedMistake(mistake); setActiveModal('image'); }}
                        >
                           <img src={mistake.sourceImageUrl} alt="Source" className="w-full h-full object-cover blur-[1px] group-hover:blur-0 transition-all" />
                           <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-transparent">
                             <ImageIcon className="text-white drop-shadow-md" />
                           </div>
                           <span className="absolute bottom-1 right-1 text-[10px] text-white bg-black/50 px-1 rounded">原卷</span>
                        </div>
                     )}
                     <div className="flex-1 flex flex-col gap-2">
                        <div className="text-red-600 bg-red-50 px-3 py-2 rounded text-sm">
                           <span className="uppercase font-bold block text-[10px] opacity-70 mb-0.5">学生答案</span>
                           <span className="font-mono">{mistake.studentAnswer}</span>
                        </div>
                        <div className="text-green-600 bg-green-50 px-3 py-2 rounded text-sm">
                           <span className="uppercase font-bold block text-[10px] opacity-70 mb-0.5">正确答案</span>
                           <span className="font-mono">{mistake.correctAnswer}</span>
                        </div>
                     </div>
                   </div>
                 </div>

                 <div className="md:w-1/3 bg-slate-50 p-4 rounded-lg flex flex-col justify-between">
                   <div>
                      <h4 className="text-sm font-bold text-slate-700 flex items-center gap-2 mb-2">
                        <AlertTriangle size={16} className="text-amber-500" />
                        AI 诊断
                      </h4>
                      <p className="text-sm text-slate-600 mb-4 leading-relaxed">{mistake.reason}</p>
                   </div>
                   
                   <button 
                     onClick={() => handleGenerateSimilar(mistake)}
                     disabled={generatingId === mistake.id}
                     className="w-full flex items-center justify-center gap-2 bg-white border border-slate-200 text-slate-700 py-2.5 rounded-lg hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-colors text-sm font-medium shadow-sm disabled:opacity-70"
                   >
                     {generatingId === mistake.id ? <Loader2 className="animate-spin" size={16}/> : <RotateCcw size={16} />}
                     {generatingId === mistake.id ? '生成中...' : '生成举一反三'}
                   </button>
                 </div>
               </div>
             </div>
           ))
         )}
       </div>

       {/* Modal for Image View */}
       {activeModal === 'image' && selectedMistake && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fade-in" onClick={() => setActiveModal(null)}>
             <div className="relative max-w-4xl max-h-[90vh] bg-white rounded-xl overflow-hidden shadow-2xl" onClick={e => e.stopPropagation()}>
                <button className="absolute top-2 right-2 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 z-10" onClick={() => setActiveModal(null)}>
                  <X size={20} />
                </button>
                <img src={selectedMistake.sourceImageUrl} alt="Source" className="max-w-full max-h-[85vh] object-contain" />
             </div>
          </div>
       )}

       {/* Modal for Practice View */}
       {activeModal === 'practice' && selectedMistake && similarQuestionsMap[selectedMistake.id] && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm animate-fade-in" onClick={() => setActiveModal(null)}>
             <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]" onClick={e => e.stopPropagation()}>
                <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-blue-50">
                   <div>
                     <h3 className="font-bold text-slate-800 text-lg">举一反三 · 强化练习</h3>
                     <p className="text-xs text-slate-500">针对“{selectedMistake.topic}”的变式训练</p>
                   </div>
                   <button className="p-1 hover:bg-white rounded-full text-slate-400 hover:text-slate-600" onClick={() => setActiveModal(null)}>
                     <X size={20} />
                   </button>
                </div>
                <div className="p-6 overflow-y-auto space-y-6">
                   {similarQuestionsMap[selectedMistake.id].map((q, i) => (
                      <div key={i} className="border border-slate-200 rounded-xl p-4 hover:shadow-sm transition-shadow">
                         <div className="flex gap-3">
                            <div className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0">{i + 1}</div>
                            <div>
                               <p className="text-slate-800 font-medium mb-3">{q.text}</p>
                               {q.options ? (
                                  <div className="grid grid-cols-2 gap-2">
                                     {q.options.map((opt, k) => (
                                        <div key={k} className="text-sm border border-slate-200 rounded px-3 py-2 text-slate-600">
                                            {renderSafeText(opt)}
                                        </div>
                                     ))}
                                  </div>
                               ) : (
                                  <div className="h-12 border-b border-dashed border-slate-300 w-full"></div>
                               )}
                            </div>
                         </div>
                      </div>
                   ))}
                </div>
                <div className="p-4 border-t border-slate-100 bg-slate-50 text-center">
                   <button className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700" onClick={() => window.print()}>
                      打印练习
                   </button>
                </div>
             </div>
          </div>
       )}
    </div>
  );
};

export default MistakeBook;
