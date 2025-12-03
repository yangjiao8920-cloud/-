
import React, { useState } from 'react';
import { LearningNode } from '../types';
import { CheckCircle2, Circle, Lock, Layers, X, BookOpen, Target, Lightbulb, Video, FileText, Download, Play } from 'lucide-react';

interface LearningPathProps {
  nodes: LearningNode[];
}

type PlanType = 'year' | 'quarter' | 'month' | 'week' | 'day';

const LearningPath: React.FC<LearningPathProps> = ({ nodes }) => {
  const [activeTab, setActiveTab] = useState<PlanType>('week');
  const [selectedNode, setSelectedNode] = useState<LearningNode | null>(null);

  const tabs: { id: PlanType; label: string }[] = [
    { id: 'year', label: '六年全景' },
    { id: 'quarter', label: '季度规划' },
    { id: 'month', label: '月度重点' },
    { id: 'week', label: '本周任务' },
    { id: 'day', label: '今日日程' },
  ];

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

  const filteredNodes = activeTab === 'year' ? nodes : getAllNodesByType(nodes, activeTab);

  // Group by grade/level
  const groupedNodes = React.useMemo<Record<string, LearningNode[]> | null>(() => {
    if (activeTab === 'year') return null;
    const groups: Record<string, LearningNode[]> = {};
    filteredNodes.forEach(node => {
        const yearMatch = node.id.match(/^y(\d+)/);
        const year = yearMatch ? `${yearMatch[1]}年级` : '其他';
        if (!groups[year]) groups[year] = [];
        groups[year].push(node);
    });
    return groups;
  }, [filteredNodes, activeTab]);

  // --- File Interaction Handlers ---
  const handleDownloadCourseware = (title: string) => {
    // Simulate downloading a file by creating a Blob
    const content = `这是【${title}】的模拟课件内容。\n包含数学概念、例题讲解和课后作业。\n\n未来数学家 AI 生成。`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title}_课件.txt`; // Using .txt for demo, could be .pdf in real app
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    alert("课件下载已开始（模拟）");
  };

  const handlePreviewVideo = (title: string) => {
    // Simulate opening a video player
    const width = 800;
    const height = 600;
    const left = (window.screen.width - width) / 2;
    const top = (window.screen.height - height) / 2;
    
    const w = window.open("", "_blank", `width=${width},height=${height},top=${top},left=${left}`);
    if(w) {
        w.document.write(`
            <html>
            <head><title>视频播放: ${title}</title></head>
            <body style="background:#000;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;margin:0;font-family:sans-serif;">
                <h1>▶ 播放视频</h1>
                <h2 style="color:#3b82f6">${title}</h2>
                <div style="width:640px;height:360px;background:#333;display:flex;align-items:center;justify-content:center;border-radius:12px;margin-top:20px;">
                    <span style="font-size:24px;">(此处为视频播放器占位符)</span>
                </div>
                <p style="margin-top:20px;color:#888;">未来数学家 AI 课程中心</p>
            </body>
            </html>
        `);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-100 min-h-[600px] flex flex-col relative">
      <div className="p-6 border-b border-slate-100">
        <div className="flex justify-between items-center mb-6">
          <div>
             <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
               <Layers className="text-blue-600" size={24}/>
               螺旋式进阶路径
             </h2>
             <p className="text-xs text-slate-400 mt-1">融合小学至高中核心思想 · 实时学情更新</p>
          </div>
        </div>
        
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
            {groupedNodes ? (
                Object.entries(groupedNodes).map(([grade, gNodes]) => (
                    <div key={grade}>
                        <div className="relative -left-[25px] mb-4 bg-slate-200 text-slate-600 px-3 py-1 rounded-r-full text-xs font-bold inline-block shadow-sm">
                            {grade}
                        </div>
                        <div className="space-y-6">
                            {(gNodes as LearningNode[]).map((node) => (
                                <NodeCard key={node.id} node={node} onClick={() => setSelectedNode(node)} />
                            ))}
                        </div>
                    </div>
                ))
            ) : (
                filteredNodes.map((node, idx) => (
                    <NodeCard key={`${node.id}-${idx}`} node={node} onClick={() => setSelectedNode(node)} />
                ))
            )}
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selectedNode && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/10 backdrop-blur-sm rounded-xl">
           <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-scale-in border border-slate-200 max-h-[90%] flex flex-col">
              <div className="p-6 border-b border-slate-100 flex justify-between items-start flex-shrink-0">
                 <div>
                    <h3 className="text-xl font-bold text-slate-800">{selectedNode.title}</h3>
                    <p className="text-slate-500 text-sm mt-1">{selectedNode.level} · {selectedNode.category}</p>
                 </div>
                 <button onClick={() => setSelectedNode(null)} className="p-1 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600">
                    <X size={20} />
                 </button>
              </div>
              <div className="p-6 space-y-6 overflow-y-auto">
                 <div>
                    <h4 className="font-semibold text-slate-700 flex items-center gap-2 mb-2">
                      <BookOpen size={18} className="text-blue-500"/> 核心概念
                    </h4>
                    <p className="text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-100">
                      {selectedNode.description}
                    </p>
                 </div>
                 
                 {/* Courseware Section */}
                 {selectedNode.planType === 'day' && (
                   <div>
                      <h4 className="font-semibold text-slate-700 flex items-center gap-2 mb-3">
                        <Video size={18} className="text-red-500"/> 配套课件资源
                      </h4>
                      <div className="space-y-3">
                         <div className="flex items-center justify-between p-3 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer group">
                            <div className="flex items-center gap-3">
                               <div className="w-10 h-10 bg-red-100 text-red-500 rounded-lg flex items-center justify-center">
                                  <Play size={20} />
                               </div>
                               <div>
                                  <p className="font-medium text-slate-700 text-sm group-hover:text-blue-600">概念精讲视频：{selectedNode.title.split(' ')[0]}</p>
                                  <p className="text-xs text-slate-400">12分钟 · 深圳名师录制</p>
                                </div>
                            </div>
                            <button onClick={() => handlePreviewVideo(selectedNode.title)} className="text-slate-400 hover:text-blue-600 bg-white border border-slate-200 px-3 py-1 rounded text-xs">在线观看</button>
                         </div>
                         <div className="flex items-center justify-between p-3 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer group">
                            <div className="flex items-center gap-3">
                               <div className="w-10 h-10 bg-blue-100 text-blue-500 rounded-lg flex items-center justify-center">
                                  <FileText size={20} />
                               </div>
                               <div>
                                  <p className="font-medium text-slate-700 text-sm group-hover:text-blue-600">互动课件与习题.pdf</p>
                                  <p className="text-xs text-slate-400">含详细解析</p>
                                </div>
                            </div>
                            <button onClick={() => handleDownloadCourseware(selectedNode.title)} className="text-slate-400 hover:text-blue-600 bg-white border border-slate-200 px-3 py-1 rounded text-xs flex items-center gap-1">
                                <Download size={12}/> 下载
                            </button>
                         </div>
                      </div>
                   </div>
                 )}

                 <div>
                    <h4 className="font-semibold text-slate-700 flex items-center gap-2 mb-2">
                      <Target size={18} className="text-purple-500"/> 教学目标
                    </h4>
                    <ul className="list-disc list-inside text-slate-600 space-y-1 text-sm pl-2">
                       <li>理解该数学概念的本质意义。</li>
                       <li>能够将该概念应用于解决简单的实际问题。</li>
                       <li>建立与高阶数学思想（如{selectedNode.tags?.[0] || '代数思维'}）的联系。</li>
                    </ul>
                 </div>

                 {selectedNode.tags && (
                   <div>
                     <h4 className="font-semibold text-slate-700 flex items-center gap-2 mb-2">
                       <Lightbulb size={18} className="text-amber-500"/> 升维思考
                     </h4>
                     <div className="flex flex-wrap gap-2">
                       {selectedNode.tags.map(t => (
                         <span key={t} className="px-3 py-1 bg-amber-50 text-amber-700 rounded-full text-xs font-medium border border-amber-100">{t}</span>
                       ))}
                     </div>
                   </div>
                 )}
              </div>
              <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end flex-shrink-0">
                 <button onClick={() => setSelectedNode(null)} className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-lg hover:bg-slate-50 font-medium text-sm">
                   关闭
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

const NodeCard: React.FC<{node: LearningNode, onClick: () => void}> = ({node, onClick}) => {
    const isCompleted = node.status === 'completed';
    const isActive = node.status === 'active';
    
    return (
      <div className="relative pl-8 animate-fade-in mb-6">
        <div className={`absolute -left-[9px] top-6 w-4 h-4 rounded-full border-2 z-10
          ${isCompleted ? 'bg-green-500 border-green-500' : isActive ? 'bg-blue-500 border-blue-500 shadow-[0_0_0_4px_rgba(59,130,246,0.2)]' : 'bg-white border-slate-300'}`}>
        </div>

        <div 
          onClick={onClick}
          className={`group relative p-5 rounded-xl border transition-all duration-200 cursor-pointer
          ${isActive ? 'border-blue-200 bg-white shadow-md transform scale-[1.01]' : 'border-slate-100 bg-white hover:border-slate-200 hover:shadow-sm'}`}
        >
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                 <span className="text-xs font-bold text-slate-400 flex items-center gap-1 uppercase tracking-wider">
                  {node.level}
                </span>
                <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border
                  ${node.category === 'Algebra' ? 'bg-purple-50 text-purple-700 border-purple-100' : 
                    node.category === 'Geometry' ? 'bg-teal-50 text-teal-700 border-teal-100' : 
                    'bg-gray-50 text-gray-700 border-gray-100'}`}>
                  {node.category}
                </span>
              </div>
              <h3 className={`font-bold text-lg ${isActive ? 'text-blue-800' : 'text-slate-800'}`}>
                {node.title}
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed line-clamp-2">{node.description}</p>
              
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
        </div>
      </div>
    )
}

export default LearningPath;
