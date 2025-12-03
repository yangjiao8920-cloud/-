
import React, { useState } from 'react';
import { LearningNode } from '../types';
import { CheckCircle2, Circle, Lock, Calendar, Target, Flag, BookOpen, Layers } from 'lucide-react';

interface LearningPathProps {
  nodes: LearningNode[];
}

type PlanType = 'year' | 'quarter' | 'month' | 'week' | 'day';

const LearningPath: React.FC<LearningPathProps> = ({ nodes }) => {
  const [activeTab, setActiveTab] = useState<PlanType>('week');

  const tabs: { id: PlanType; label: string }[] = [
    { id: 'year', label: '六年全景' },
    { id: 'quarter', label: '季度规划' },
    { id: 'month', label: '月度重点' },
    { id: 'week', label: '本周任务' },
    { id: 'day', label: '今日日程' },
  ];

  // Recursively extract all nodes of a specific type from the tree
  const getAllNodesByType = (nodes: LearningNode[], type: PlanType): LearningNode[] => {
    let results: LearningNode[] = [];
    nodes.forEach(node => {
      if (node.planType === type) {
        results.push(node);
      }
      if (node.children) {
        results = results.concat(getAllNodesByType(node.children, type));
      }
    });
    return results;
  };

  // Logic: 
  // If Year tab: Show top level nodes.
  // If Quarter tab: Traverse Years -> Get Quarters.
  // ... and so on.
  const filteredNodes = activeTab === 'year' ? nodes : getAllNodesByType(nodes, activeTab);

  // If showing all quarters/months, limit to current active Year/Quarter to avoid overwhelming list? 
  // Requirement says "Full knowledge points", so we show all, but maybe focused.
  // For this demo, we show all to demonstrate the "spiral" nature.

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 min-h-[600px] flex flex-col">
      <div className="p-6 border-b border-slate-100">
        <div className="flex justify-between items-center mb-6">
          <div>
             <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
               <Layers className="text-blue-600" size={24}/>
               螺旋式进阶路径
             </h2>
             <p className="text-xs text-slate-400 mt-1">融合小学至高中核心思想 · 2025年12月3日</p>
          </div>
        </div>
        
        {/* Tabs */}
        <div className="flex space-x-2 overflow-x-auto no-scrollbar pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors flex-shrink-0
                ${activeTab === tab.id 
                  ? 'bg-blue-600 text-white shadow-md' 
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
      
      <div className="p-6 flex-1 bg-slate-50/30 overflow-y-auto max-h-[800px]">
        {filteredNodes.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-400">
            <Target size={48} className="mb-4 opacity-20" />
            <p>该维度下暂无计划内容</p>
          </div>
        ) : (
          <div className="relative border-l-2 border-slate-200 ml-4 space-y-8 pb-8">
            {filteredNodes.map((node, idx) => {
              const isCompleted = node.status === 'completed';
              const isActive = node.status === 'active';
              
              return (
                <div key={`${node.id}-${idx}`} className="relative pl-8 animate-fade-in">
                  {/* Dot on Timeline */}
                  <div className={`absolute -left-[9px] top-6 w-4 h-4 rounded-full border-2 z-10
                    ${isCompleted ? 'bg-green-500 border-green-500' : isActive ? 'bg-blue-500 border-blue-500 shadow-[0_0_0_4px_rgba(59,130,246,0.2)]' : 'bg-white border-slate-300'}`}>
                  </div>

                  {/* Content Card */}
                  <div className={`group relative p-5 rounded-xl border transition-all duration-200 
                    ${isActive ? 'border-blue-200 bg-white shadow-md transform scale-[1.01]' : 'border-slate-100 bg-white hover:border-slate-200'}`}>
                    
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                           <span className="text-xs font-bold text-slate-400 flex items-center gap-1 uppercase tracking-wider">
                            {node.level}
                          </span>
                          <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border
                            ${node.category === 'Algebra' ? 'bg-purple-50 text-purple-700 border-purple-100' : 
                              node.category === 'Geometry' ? 'bg-teal-50 text-teal-700 border-teal-100' : 
                              node.category === 'Calculus' ? 'bg-rose-50 text-rose-700 border-rose-100' :
                              node.category === 'Probability' ? 'bg-orange-50 text-orange-700 border-orange-100' :
                              'bg-gray-50 text-gray-700 border-gray-100'}`}>
                            {node.category === 'Algebra' ? '代数' : 
                             node.category === 'Geometry' ? '几何' :
                             node.category === 'Calculus' ? '微积分初步' :
                             node.category === 'Probability' ? '概率统计' : 
                             node.category === 'Logic' ? '数理逻辑' :
                             node.category === 'NumberTheory' ? '数论' : '综合计算'}
                          </span>
                        </div>
                        <h3 className={`font-bold text-lg ${isActive ? 'text-blue-800' : 'text-slate-800'}`}>
                          {node.title}
                        </h3>
                        <p className="text-sm text-slate-600 mt-2 leading-relaxed">{node.description}</p>
                        
                        {/* Tags for Spiral Mapping */}
                        {node.tags && node.tags.length > 0 && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {node.tags.map((tag, idx) => (
                              <span key={idx} className="text-[10px] bg-slate-100 text-slate-500 px-2 py-1 rounded-sm">
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      
                      <div className="text-slate-400 ml-4 flex-shrink-0">
                        {isCompleted && <CheckCircle2 className="text-green-500" size={24} />}
                        {isActive && <Circle className="text-blue-500 animate-pulse" size={24} />}
                        {node.status === 'locked' && <Lock size={20} className="opacity-50" />}
                      </div>
                    </div>

                    {/* Children preview for 'Year' view only to save space, or if active */}
                    {isActive && activeTab === 'year' && node.children && (
                      <div className="mt-4 border-t border-slate-100 pt-3">
                        <p className="text-xs font-semibold text-blue-700 mb-2 uppercase tracking-wide">关键子任务</p>
                        <ul className="space-y-2">
                          {node.children.slice(0, 3).map((child) => (
                            <li key={child.id} className="flex items-start text-sm text-slate-700">
                              <div className="w-1.5 h-1.5 bg-blue-400 rounded-full mr-2 mt-1.5 flex-shrink-0"></div>
                              <span>{child.title}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default LearningPath;
