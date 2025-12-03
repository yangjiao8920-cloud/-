
import React, { useState, createContext, useContext, useEffect } from 'react';
import { HashRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { UserProfile, LearningNode, Mistake, GradingResult, AppContextType, Worksheet } from './types';
import Dashboard from './components/Dashboard';
import LearningPath from './components/LearningPath';
import ExerciseGenerator from './components/ExerciseGenerator';
import MistakeBook from './components/MistakeBook';
import { gradeWorksheetImage, suggestLearningPathAdjustment } from './services/geminiService';
import { 
  LayoutDashboard, 
  Map, 
  Dumbbell, 
  BookX, 
  Camera, 
  Upload, 
  CheckCircle,
  Loader2,
  ChevronRight,
  Edit2,
  Save,
  X
} from 'lucide-react';

// --- Default Data (Localized for Shenzhen, China, Dec 2025) ---

const defaultProfile: UserProfile = {
  name: "乐乐",
  grade: 2,
  accuracyHistory: [
    { date: '2025-11-28', accuracy: 85 },
    { date: '2025-11-29', accuracy: 92 },
    { date: '2025-11-30', accuracy: 78 },
    { date: '2025-12-01', accuracy: 88 },
    { date: '2025-12-02', accuracy: 95 },
  ],
  weakPoints: ["应用题（乘法）", "逻辑推理"]
};

// --- Full Spiral Curriculum Generator ---
// Generates a 6-year recursive structure mapping advanced concepts to primary levels.

const generateFullSpiralCurriculum = (): LearningNode[] => {
  const curriculumMap = [
    { 
      grade: 1, 
      theme: '数感与符号起源 (集合论)', 
      quarters: [
        { title: 'Q1: 分类与集合', focus: 'Logic', desc: '集合论启蒙：韦恩图与分类' },
        { title: 'Q2: 一一对应', focus: 'NumberTheory', desc: '映射概念：数字与物体的关系' },
        { title: 'Q3: 加减互逆', focus: 'Arithmetic', desc: '群论基础：逆运算的概念' },
        { title: 'Q4: 几何形状', focus: 'Geometry', desc: '拓扑初步：闭合图形与边界' }
      ]
    },
    { 
      grade: 2, 
      theme: '变换与平衡 (代数基础)', 
      quarters: [
        { title: 'Q1: 乘法矩阵', focus: 'Arithmetic', desc: '线性代数启蒙：行列模型' },
        { title: 'Q2: 平移与旋转', focus: 'Geometry', desc: '变换几何：刚体运动' },
        { title: 'Q3: 等式天平', focus: 'Algebra', desc: '方程思想：寻找未知的X' },
        { title: 'Q4: 混合运算', focus: 'Logic', desc: '逻辑顺序：运算优先级' }
      ]
    },
    { 
      grade: 3, 
      theme: '关系与模型 (函数思维)', 
      quarters: [
        { title: 'Q1: 分数本质', focus: 'NumberTheory', desc: '有理数域：部分与整体' },
        { title: 'Q2: 面积与周长', focus: 'Geometry', desc: '微积分萌芽：累积量与边缘' },
        { title: 'Q3: 时间与周期', focus: 'NumberTheory', desc: '模运算：时钟背后的数学' },
        { title: 'Q4: 输入输出机', focus: 'Algebra', desc: '函数定义：黑盒子模型' }
      ]
    },
    { 
      grade: 4, 
      theme: '逻辑与结构 (公理化)', 
      quarters: [
        { title: 'Q1: 线与角', focus: 'Geometry', desc: '欧氏几何公理：平行与垂直' },
        { title: 'Q2: 大数与统计', focus: 'Probability', desc: '数据科学：信息压缩与表达' },
        { title: 'Q3: 运算律证明', focus: 'Algebra', desc: '代数结构：分配律的几何证明' },
        { title: 'Q4: 优化问题', focus: 'Logic', desc: '运筹学初步：统筹安排' }
      ]
    },
    { 
      grade: 5, 
      theme: '变化与极限 (微积分)', 
      quarters: [
        { title: 'Q1: 小数体系', focus: 'NumberTheory', desc: '实数完备性：无限逼近' },
        { title: 'Q2: 多边形面积', focus: 'Geometry', desc: '积分思想：割补法求面积' },
        { title: 'Q3: 因数倍数', focus: 'NumberTheory', desc: '数论核心：质数分布与加密' },
        { title: 'Q4: 速度与路程', focus: 'Calculus', desc: '导数原型：变化率的研究' }
      ]
    },
    { 
      grade: 6, 
      theme: '不确定性与综合 (概统)', 
      quarters: [
        { title: 'Q1: 比例与相似', focus: 'Geometry', desc: '分形几何：自相似性' },
        { title: 'Q2: 圆与极限', focus: 'Calculus', desc: '极限论：割圆术求Pi' },
        { title: 'Q3: 概率模型', focus: 'Probability', desc: '大数定律：不确定中的确定' },
        { title: 'Q4: 逻辑推理', focus: 'Logic', desc: '形式逻辑：充分必要条件' }
      ]
    }
  ];

  return curriculumMap.map(yearPlan => {
    const isCurrentYear = yearPlan.grade === 2; // Fixed to Year 2 for this demo
    
    return {
      id: `y${yearPlan.grade}`,
      title: `${yearPlan.grade}年级：${yearPlan.theme}`,
      description: `全景规划 - ${yearPlan.theme}`,
      category: 'Algebra', // Default category
      status: yearPlan.grade < 2 ? 'completed' : yearPlan.grade === 2 ? 'active' : 'locked',
      level: `${yearPlan.grade}年级`,
      planType: 'year',
      children: yearPlan.quarters.map((q, idx) => {
        const qNum = idx + 1;
        const isCurrentQ = isCurrentYear && qNum === 4; // December is in Q4
        
        // Generate Months for this Quarter
        const startMonth = (qNum - 1) * 3 + 1;
        const months = [];
        for (let m = 0; m < 3; m++) {
            const monthNum = startMonth + m;
            const isCurrentMonth = isCurrentQ && monthNum === 12;
            
            // Generate Weeks for current month (Deepest granularity for demo)
            const weeks = [];
            if (isCurrentMonth) {
                weeks.push(
                    { id: `w1`, title: '第1周：天平与等式 (12.1-12.7)', description: '通过物理天平理解数学等号。', category: 'Algebra', status: 'active', level: '12月第1周', planType: 'week', children: [
                        { id: 'd1', title: '周一 (12.1)', description: '什么是平衡？', category: 'Algebra', status: 'completed', level: '12-01', planType: 'day' },
                        { id: 'd2', title: '周二 (12.2)', description: '寻找不变量', category: 'Logic', status: 'completed', level: '12-02', planType: 'day' },
                        { id: 'd3', title: '周三 (12.3)', description: '图形代数码 (今日)', category: 'Algebra', status: 'active', level: '12-03', planType: 'day', children: [] },
                        { id: 'd4', title: '周四 (12.4)', description: '简单的符号方程', category: 'Algebra', status: 'locked', level: '12-04', planType: 'day' },
                        { id: 'd5', title: '周五 (12.5)', description: '数独挑战', category: 'Logic', status: 'locked', level: '12-05', planType: 'day' },
                    ]}
                );
            }

            months.push({
                id: `y${yearPlan.grade}-m${monthNum}`,
                title: `${monthNum}月重点：${q.desc.split('：')[0]}`,
                description: q.desc,
                category: q.focus as any,
                status: yearPlan.grade < 2 ? 'completed' : (isCurrentMonth ? 'active' : 'locked'),
                level: `${monthNum}月`,
                planType: 'month',
                children: weeks
            });
        }

        return {
          id: `y${yearPlan.grade}-q${qNum}`,
          title: q.title,
          description: q.desc,
          category: q.focus as any,
          status: yearPlan.grade < 2 ? 'completed' : (isCurrentQ ? 'active' : 'locked'),
          level: `Q${qNum}`,
          planType: 'quarter',
          children: months
        };
      })
    };
  });
};

// --- Context ---

const AppContext = createContext<AppContextType | null>(null);

const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // --- Persistence Logic ---
  const [profile, setProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem('fm_profile');
      return saved ? JSON.parse(saved) : defaultProfile;
    } catch { return defaultProfile; }
  });

  const [path, setPath] = useState<LearningNode[]>(() => {
     // Always regenerate path structure to ensure logic updates are reflected.
     return generateFullSpiralCurriculum();
  });

  const [mistakes, setMistakes] = useState<Mistake[]>(() => {
    try {
      const saved = localStorage.getItem('fm_mistakes');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const [worksheets, setWorksheets] = useState<Worksheet[]>(() => {
    try {
      const saved = localStorage.getItem('fm_worksheets');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  // Save effects
  useEffect(() => { localStorage.setItem('fm_profile', JSON.stringify(profile)); }, [profile]);
  useEffect(() => { localStorage.setItem('fm_mistakes', JSON.stringify(mistakes)); }, [mistakes]);
  useEffect(() => { localStorage.setItem('fm_worksheets', JSON.stringify(worksheets)); }, [worksheets]);


  const addMistakes = (newMistakes: Mistake[]) => {
    setMistakes(prev => [...newMistakes, ...prev]);
  };

  const addWorksheet = (ws: Worksheet) => {
    setWorksheets(prev => [ws, ...prev]);
  };

  const updateAccuracy = (acc: number) => {
    const today = new Date().toISOString().split('T')[0];
    setProfile(prev => ({
      ...prev,
      accuracyHistory: [...prev.accuracyHistory, { date: today, accuracy: acc }]
    }));
  };

  const updateProfile = (name: string, grade: number) => {
    setProfile(prev => ({ ...prev, name, grade }));
  };

  return (
    <AppContext.Provider value={{ profile, path, mistakes, worksheets, addMistakes, addWorksheet, updateAccuracy, updateProfile }}>
      {children}
    </AppContext.Provider>
  );
};

const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error("useAppContext must be used within AppProvider");
  return context;
};

// --- Upload/Grade Page Component ---

const UploadPage: React.FC = () => {
  const { addMistakes, updateAccuracy } = useAppContext();
  const [image, setImage] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<GradingResult | null>(null);
  const [aiAdvice, setAiAdvice] = useState<string>("");

  const activeTopic = "每日培优：图形代数"; 

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        setResult(null); 
      };
      reader.readAsDataURL(file);
    }
  };

  const processImage = async () => {
    if (!image) return;
    setAnalyzing(true);
    
    // Remove data:image/... base64 prefix for API
    const base64Data = image.split(',')[1];
    
    const grading = await gradeWorksheetImage(base64Data, activeTopic);
    setResult(grading);
    
    if (grading.mistakes.length > 0) {
      addMistakes(grading.mistakes);
    }
    updateAccuracy(grading.accuracy);
    
    // Get advice based on result
    const advice = await suggestLearningPathAdjustment(grading, activeTopic);
    setAiAdvice(advice);

    setAnalyzing(false);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-fade-in">
      <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-100 text-center">
        {!image ? (
           <div className="border-2 border-dashed border-slate-300 rounded-xl p-12 bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer relative">
             <input type="file" accept="image/*" onChange={handleFileChange} className="absolute inset-0 opacity-0 cursor-pointer" />
             <Camera className="mx-auto text-slate-400 mb-4" size={48} />
             <h3 className="text-lg font-semibold text-slate-700">上传练习照片</h3>
             <p className="text-slate-500">拍照上传孩子完成的作业纸</p>
           </div>
        ) : (
          <div className="space-y-6">
            <div className="relative rounded-xl overflow-hidden shadow-md max-h-96 inline-block">
               <img src={image} alt="Upload" className="max-h-96 object-contain" />
               <button onClick={() => setImage(null)} className="absolute top-2 right-2 bg-black/50 text-white p-1 rounded-full hover:bg-black/70">
                 <X size={16} /> 
               </button>
            </div>
            
            {!result && (
              <button 
                onClick={processImage} 
                disabled={analyzing}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold shadow-md flex justify-center items-center gap-2"
              >
                {analyzing ? <Loader2 className="animate-spin" /> : <CheckCircle />}
                {analyzing ? "AI 智能批改中..." : "开始批改"}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Results View */}
      {result && (
        <div className="animate-fade-in space-y-6">
           {/* Summary Card */}
           <div className={`p-6 rounded-xl border-l-8 shadow-sm bg-white
             ${result.suggestion === 'accelerate' ? 'border-l-purple-500' : 
               result.suggestion === 'remedial' ? 'border-l-orange-500' : 'border-l-green-500'}`}>
             
             <div className="flex justify-between items-start mb-4">
               <div>
                  <h2 className="text-2xl font-bold text-slate-800">
                    得分: <span className={`${result.accuracy >= 90 ? 'text-green-600' : result.accuracy < 70 ? 'text-orange-500' : 'text-blue-600'}`}>{result.accuracy}</span>
                  </h2>
                  <p className="text-slate-500 mt-1">{result.feedback}</p>
               </div>
               <div className="bg-slate-100 px-3 py-1 rounded text-sm font-semibold text-slate-600 uppercase">
                 {result.suggestion === 'accelerate' ? '提速' : result.suggestion === 'remedial' ? '巩固' : '保持'} 模式
               </div>
             </div>

             <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
               <h3 className="font-semibold text-slate-700 flex items-center gap-2">
                 <Loader2 size={16} className="text-blue-500" /> AI 领航建议:
               </h3>
               <p className="text-slate-600 mt-2 italic">"{aiAdvice}"</p>
             </div>
           </div>

           {/* Quick Mistake Review */}
           {result.mistakes.length > 0 && (
             <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
               <h3 className="text-lg font-bold text-slate-800 mb-4">发现错题</h3>
               <ul className="space-y-3">
                 {result.mistakes.map((m, i) => (
                   <li key={i} className="flex gap-4 p-3 bg-red-50 rounded-lg">
                     <span className="font-bold text-red-400">{i+1}.</span>
                     <div>
                       <p className="font-medium text-slate-800">{m.questionText}</p>
                       <p className="text-sm text-red-600">学生: {m.studentAnswer} <span className="text-slate-400 mx-2">|</span> 正确: {m.correctAnswer}</p>
                       <p className="text-xs text-slate-500 mt-1">诊断: {m.reason}</p>
                     </div>
                   </li>
                 ))}
               </ul>
             </div>
           )}
           
           <div className="flex justify-center">
             <Link to="/mistakes" className="text-blue-600 font-medium hover:underline flex items-center gap-1">
               查看完整错题本 <ChevronRight size={16}/>
             </Link>
           </div>
        </div>
      )}
    </div>
  );
};

// --- Layout & Navigation ---

const NavItem: React.FC<{ to: string; icon: React.ReactNode; label: string }> = ({ to, icon, label }) => {
  const location = useLocation();
  const isActive = location.pathname === to;
  return (
    <Link 
      to={to} 
      className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors
        ${isActive ? 'bg-blue-50 text-blue-700 font-medium' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'}`}
    >
      {icon}
      <span>{label}</span>
    </Link>
  );
};

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { profile, updateProfile } = useAppContext();
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(profile.name);
  const [editGrade, setEditGrade] = useState(profile.grade);

  const handleSaveProfile = () => {
    updateProfile(editName, editGrade);
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setEditName(profile.name);
    setEditGrade(profile.grade);
    setIsEditing(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 fixed h-full z-10 hidden md:block no-print">
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-center gap-2 text-blue-700 font-bold text-xl">
             <Map />
             <span>未来数学家</span>
          </div>
          <p className="text-xs text-slate-400 mt-1">AI 领航员 · 2025</p>
        </div>
        <nav className="p-4 space-y-2">
          <NavItem to="/" icon={<LayoutDashboard size={20} />} label="学情看板" />
          <NavItem to="/path" icon={<Map size={20} />} label="学习路径" />
          <NavItem to="/practice" icon={<Dumbbell size={20} />} label="每日培优" />
          <NavItem to="/upload" icon={<Upload size={20} />} label="作业批改" />
          <NavItem to="/mistakes" icon={<BookX size={20} />} label="智能错题本" />
        </nav>
        
        <div className="absolute bottom-0 w-full p-4 border-t border-slate-100 bg-slate-50/50">
          {!isEditing ? (
            <div className="flex items-center justify-between group">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold">
                  {profile.name.charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-medium text-slate-700">{profile.name}</p>
                  <p className="text-xs text-slate-400">{profile.grade === 1 ? '一' : profile.grade === 2 ? '二' : profile.grade === 3 ? '三' : profile.grade === 4 ? '四' : profile.grade === 5 ? '五' : '六'}年级</p>
                </div>
              </div>
              <button 
                onClick={() => setIsEditing(true)}
                className="text-slate-400 hover:text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Edit2 size={16} />
              </button>
            </div>
          ) : (
            <div className="space-y-2 animate-fade-in">
              <input 
                type="text" 
                value={editName} 
                onChange={(e) => setEditName(e.target.value)}
                className="w-full text-sm border rounded px-2 py-1 outline-blue-500"
                placeholder="姓名"
              />
              <select 
                value={editGrade} 
                onChange={(e) => setEditGrade(Number(e.target.value))}
                className="w-full text-sm border rounded px-2 py-1 outline-blue-500 bg-white"
              >
                {[1,2,3,4,5,6].map(g => (
                  <option key={g} value={g}>{g} 年级</option>
                ))}
              </select>
              <div className="flex justify-end gap-2 pt-1">
                <button onClick={handleCancelEdit} className="text-slate-400 hover:text-slate-600">
                  <X size={16} />
                </button>
                <button onClick={handleSaveProfile} className="text-green-600 hover:text-green-700">
                  <Save size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Header (Visible only on small screens) */}
      <div className="md:hidden fixed top-0 w-full bg-white border-b border-slate-200 p-4 z-20 flex justify-between items-center no-print">
         <span className="font-bold text-blue-700">未来数学家</span>
         <Link to="/" className="p-2"><LayoutDashboard /></Link>
      </div>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 p-6 pt-20 md:pt-6">
        <div className="max-w-5xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};

// --- App Root ---

const AppContent = () => {
  const { profile, path, worksheets, addWorksheet } = useAppContext();
  
  // Find active topic for generator using recursive search
  let activeTopic = "综合思维训练";
  
  const findActiveDay = (nodes: LearningNode[]) => {
      for (const node of nodes) {
          if (node.planType === 'day' && node.status === 'active') {
              activeTopic = node.title;
              return;
          }
          if (node.children) findActiveDay(node.children);
      }
  }
  findActiveDay(path);

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Dashboard profile={profile} />} />
        <Route path="/path" element={<LearningPath nodes={path} />} />
        <Route path="/practice" element={<ExerciseGenerator currentTopic={activeTopic} worksheets={worksheets} onGenerate={addWorksheet} />} />
        <Route path="/upload" element={<UploadPage />} />
        <Route path="/mistakes" element={<MistakeBook mistakes={[]} />} />
      </Routes>
    </Layout>
  );
};

const App: React.FC = () => {
  return (
    <HashRouter>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </HashRouter>
  );
};

export default App;
