import React from 'react';
import { Mistake } from '../types';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface MistakeBookProps {
  mistakes: Mistake[];
}

const MistakeBook: React.FC<MistakeBookProps> = ({ mistakes }) => {
  return (
    <div className="space-y-6">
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
                   
                   <div className="flex gap-8 mb-4">
                     <div className="text-red-600 bg-red-50 px-3 py-2 rounded">
                       <span className="text-xs uppercase font-bold block mb-1">学生答案</span>
                       <span className="font-mono">{mistake.studentAnswer}</span>
                     </div>
                     <div className="text-green-600 bg-green-50 px-3 py-2 rounded">
                       <span className="text-xs uppercase font-bold block mb-1">正确答案</span>
                       <span className="font-mono">{mistake.correctAnswer}</span>
                     </div>
                   </div>
                 </div>

                 <div className="md:w-1/3 bg-slate-50 p-4 rounded-lg">
                   <h4 className="text-sm font-bold text-slate-700 flex items-center gap-2 mb-2">
                     <AlertTriangle size={16} className="text-amber-500" />
                     AI 诊断
                   </h4>
                   <p className="text-sm text-slate-600 mb-4">{mistake.reason}</p>
                   
                   <button className="w-full flex items-center justify-center gap-2 bg-white border border-slate-200 text-slate-700 py-2 rounded hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-colors text-sm font-medium">
                     <RotateCcw size={16} />
                     生成举一反三
                   </button>
                 </div>
               </div>
             </div>
           ))
         )}
       </div>
    </div>
  );
};

export default MistakeBook;