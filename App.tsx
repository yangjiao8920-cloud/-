
import React, { useState, createContext, useContext, useEffect, useRef } from 'react';
import { HashRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { UserProfile, LearningNode, Mistake, GradingResult, AppContextType, Worksheet, GradedSubmission, LLMConfig } from './types';
import Dashboard from './components/Dashboard';
import LearningPath from './components/LearningPath';
import ExerciseGenerator from './components/ExerciseGenerator';
import MistakeBook from './components/MistakeBook';
import ConfigPage from './components/ConfigPage';
import { gradeWorksheetImage } from './services/geminiService';
import { storageService } from './services/storageService';
import { 
  LayoutDashboard, Route as RouteIcon, BookOpen, BookX, ScanLine, Upload, CheckCircle,
  Loader2, ChevronRight, Edit2, History, FileText, Settings, Calendar as CalendarIcon, Camera, X
} from 'lucide-react';

// --- Default Data Generators ---
const defaultProfile: UserProfile = {
  name: "乐乐",
  grade: 2,
  accuracyHistory: [],
  weakPoints: ["应用题（乘法）", "逻辑推理"]
};

const defaultLLMConfig: LLMConfig = {
  provider: 'gemini',
  apiKey: '', 
  modelName: 'gemini-2.5-flash'
};

const generateFullSpiralCurriculum = (): LearningNode[] => {
  const curriculumMap = [
    { grade: 1, theme: '数感与符号起源 (集合论)', quarters: [
        { title: 'Q1: 分类与集合', focus: 'Logic', desc: '集合论启蒙：韦恩图与分类' },
        { title: 'Q2: 一一对应', focus: 'NumberTheory', desc: '映射概念：数字与物体的关系' },
        { title: 'Q3: 加减互逆', focus: 'Arithmetic', desc: '群论基础：逆运算的概念' },
        { title: 'Q4: 几何形状', focus: 'Geometry', desc: '拓扑初步：闭合图形与边界' }
      ]},
    { grade: 2, theme: '变换与平衡 (代数基础)', quarters: [
        { title: 'Q1: 乘法矩阵', focus: 'Arithmetic', desc: '线性代数启蒙：行列模型' },
        { title: 'Q2: 平移与旋转', focus: 'Geometry', desc: '变换几何：刚体运动' },
        { title: 'Q3: 等式天平', focus: 'Algebra', desc: '方程思想：寻找未知的X' },
        { title: 'Q4: 混合运算', focus: 'Logic', desc: '逻辑顺序：运算优先级' }
      ]},
    { grade: 3, theme: '关系与模型 (函数思维)', quarters: [
        { title: 'Q1: 分数本质', focus: 'NumberTheory', desc: '有理数域：部分与整体' },
        { title: 'Q2: 面积与周长', focus: 'Geometry', desc: '微积分萌芽：累积量与边缘' },
        { title: 'Q3: 时间与周期', focus: 'NumberTheory', desc: '模运算：时钟背后的数学' },
        { title: 'Q4: 输入输出机', focus: 'Algebra', desc: '函数定义：黑盒子模型' }
      ]},
    { grade: 4, theme: '逻辑与结构 (公理化)', quarters: [
        { title: 'Q1: 线与角', focus: 'Geometry', desc: '欧氏几何公理：平行与垂直' },
        { title: 'Q2: 大数与统计', focus: 'Probability', desc: '数据科学：信息压缩与表达' },
        { title: 'Q3: 运算律证明', focus: 'Algebra', desc: '代数结构：分配律的几何证明' },
        { title: 'Q4: 优化问题', focus: 'Logic', desc: '运筹学初步：统筹安排' }
      ]},
    { grade: 5, theme: '变化与极限 (微积分)', quarters: [
        { title: 'Q1: 小数体系', focus: 'NumberTheory', desc: '实数完备性：无限逼近' },
        { title: 'Q2: 多边形面积', focus: 'Geometry', desc: '积分思想：割补法求面积' },
        { title: 'Q3: 因数倍数', focus: 'NumberTheory', desc: '数论核心：质数分布与加密' },
        { title: 'Q4: 速度与路程', focus: 'Calculus', desc: '导数原型：变化率的研究' }
      ]},
    { grade: 6, theme: '不确定性与综合 (概统)', quarters: [
        { title: 'Q1: 比例与相似', focus: 'Geometry', desc: '分形几何：自相似性' },
        { title: 'Q2: 圆与极限', focus: 'Calculus', desc: '极限论：割圆术求Pi' },
        { title: 'Q3: 概率模型', focus: 'Probability', desc: '大数定律：不确定中的确定' },
        { title: 'Q4: 逻辑推理', focus: 'Logic', desc: '形式逻辑：充分必要条件' }
      ]}
  ];

  // REAL DATE LOGIC for Curriculum Status
  const today = new Date();
  const currentMonth = today.getMonth() + 1; // 1-12
  const currentDay = today.getDate();
  const currentDateStr = `${currentMonth.toString().padStart(2, '0')}-${currentDay.toString().padStart(2, '0')}`;

  return curriculumMap.map(yearPlan => {
    // Determine active status based on real grade (assuming Grade 2 for MVP)
    const isCurrentYear = yearPlan.grade === 2;
    
    return {
      id: `y${yearPlan.grade}`,
      title: `${yearPlan.grade}年级：${yearPlan.theme}`,
      description: `全景规划 - ${yearPlan.theme}`,
      category: 'Algebra',
      status: yearPlan.grade < 2 ? 'completed' : yearPlan.grade === 2 ? 'active' : 'locked',
      level: `${yearPlan.grade}年级`,
      planType: 'year',
      children: yearPlan.quarters.map((q, idx) => {
        const qNum = idx + 1;
        let isActiveQuarter = false;
        if(isCurrentYear) {
             if (qNum === 1 && currentMonth >= 9 && currentMonth <= 11) isActiveQuarter = true;
             else if (qNum === 2 && (currentMonth === 12 || currentMonth <= 2)) isActiveQuarter = true;
             else if (qNum === 3 && currentMonth >= 3 && currentMonth <= 5) isActiveQuarter = true;
             else if (qNum === 4 && currentMonth >= 6 && currentMonth <= 8) isActiveQuarter = true;
        }

        const startMonth = (qNum - 1) * 3 + 1;
        const months = [];
        for (let m = 0; m < 3; m++) {
            const monthNum = startMonth + m; // This is a virtual month number (1-12)
            const isCurrentMonth = isCurrentYear && monthNum === currentMonth; // Simple match
            
            const weeks = [];
            if (isCurrentMonth) {
                // Generate Days dynamically for the current active week
                const days = [];
                const dayLabels = ['周一','周二','周三','周四','周五','周六','周日'];
                const dayDescs = ['概念引入','寻找规律','动手实践','符号化表达','逻辑游戏','综合挑战','复习总结'];
                const dayTopics = ['代数符号', '方程天平', '图形规律', '数独基础', '加密解密', '编程思维', '阶段测试'];
                
                // Get start of this week (Monday)
                const curr = new Date();
                const first = curr.getDate() - curr.getDay() + 1; 
                
                for(let d=0; d<7; d++) {
                    const dDate = new Date(curr.setDate(first + d));
                    const dStr = `${(dDate.getMonth()+1).toString().padStart(2,'0')}-${dDate.getDate().toString().padStart(2,'0')}`;
                    const isToday = dStr === currentDateStr;
                    
                    days.push({
                         id: `d${d+1}`,
                         title: `${dayLabels[d]} (${dStr})`,
                         description: isToday ? `${dayDescs[d]} (今日)` : dayDescs[d],
                         category: d % 2 === 0 ? 'Algebra' : 'Logic',
                         status: isToday ? 'active' : (dDate < new Date() ? 'completed' : 'locked'),
                         level: dStr,
                         planType: 'day',
                         tags: [dayTopics[d]]
                    });
                }

                weeks.push(
                    { 
                      id: `w1`, 
                      title: `第${Math.ceil(currentDay/7)}周：本周重点突破`, 
                      description: '本周我们将集中攻克核心数学概念。', 
                      category: 'Algebra', 
                      status: 'active', 
                      level: `${currentMonth}月`, 
                      planType: 'week', 
                      children: days 
                    }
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
          status: yearPlan.grade < 2 ? 'completed' : (isActiveQuarter ? 'active' : 'locked'),
          level: `Q${qNum}`,
          planType: 'quarter',
          children: months
        };
      })
    };
  });
};

const defaultPath = generateFullSpiralCurriculum();

const AppContext = createContext<AppContextType | undefined>(undefined);

const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // State initialization with defaults
  const [isLoaded, setIsLoaded] = useState(false);
  const [profile, setProfile] = useState<UserProfile>(defaultProfile);
  const [path, setPath] = useState<LearningNode[]>(defaultPath);
  const [mistakes, setMistakes] = useState<Mistake[]>([]);
  const [worksheets, setWorksheets] = useState<Worksheet[]>([]);
  const [gradedSubmissions, setGradedSubmissions] = useState<GradedSubmission[]>([]);
  const [llmConfig, setLLMConfig] = useState<LLMConfig>(defaultLLMConfig);

  // Initial Load from Backend
  useEffect(() => {
    const init = async () => {
      try {
        const data = await storageService.fetchAllData();
        if (data) {
          if (data.profile) setProfile(data.profile);
          if (data.path) setPath(data.path);
          if (data.mistakes) setMistakes(data.mistakes);
          if (data.worksheets) setWorksheets(data.worksheets);
          if (data.gradedSubmissions) setGradedSubmissions(data.gradedSubmissions);
          if (data.llmConfig) setLLMConfig(data.llmConfig);
        }
      } catch (e) {
        console.error("Failed to load data, using defaults", e);
      } finally {
        setIsLoaded(true);
      }
    };
    init();
  }, []);

  // Persistence Effects - Only run after initial load to avoid overwriting backend with defaults
  useEffect(() => { if (isLoaded) storageService.saveProfile(profile); }, [profile, isLoaded]);
  useEffect(() => { if (isLoaded) storageService.savePath(path); }, [path, isLoaded]);
  useEffect(() => { if (isLoaded) storageService.saveMistakes(mistakes); }, [mistakes, isLoaded]);
  useEffect(() => { if (isLoaded) storageService.saveWorksheets(worksheets); }, [worksheets, isLoaded]);
  useEffect(() => { if (isLoaded) storageService.saveGradedSubmissions(gradedSubmissions); }, [gradedSubmissions, isLoaded]);
  useEffect(() => { if (isLoaded) storageService.saveLLMConfig(llmConfig); }, [llmConfig, isLoaded]);

  const addWorksheet = (ws: Worksheet) => {
    setWorksheets(prev => [ws, ...prev]);
  };

  const deleteWorksheet = (id: string) => {
    setWorksheets(prev => prev.filter(ws => ws.id !== id));
  };

  const addMistakes = (newMistakes: Mistake[]) => {
    setMistakes(prev => [...newMistakes, ...prev]);
  };

  const addGradedSubmission = (submission: GradedSubmission) => {
    setGradedSubmissions(prev => [submission, ...prev]);
  };

  const updateAccuracy = (acc: number) => {
    setProfile(prev => ({
      ...prev,
      accuracyHistory: [...prev.accuracyHistory, { date: new Date().toISOString().split('T')[0], accuracy: acc }]
    }));
  };
  
  const updateProfile = (name: string, grade: number) => {
    setProfile(prev => ({ ...prev, name, grade }));
  };

  const updatePath = (newPath: LearningNode[]) => {
    setPath(newPath);
  };

  const updateLLMConfig = (newConfig: LLMConfig) => {
    setLLMConfig(newConfig);
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-500">
        <Loader2 className="animate-spin mb-4" size={48} />
        <p>正在连接数据中心...</p>
        <p className="text-xs text-slate-400 mt-2">Connecting to Backend at port 3001...</p>
      </div>
    );
  }

  return (
    <AppContext.Provider value={{ 
      profile, path, mistakes, worksheets, gradedSubmissions, llmConfig,
      addWorksheet, deleteWorksheet, addMistakes, addGradedSubmission, updateAccuracy, updateProfile, updatePath, updateLLMConfig
    }}>
      {children}
    </AppContext.Provider>
  );
};

// --- Calendar Widget Component ---
const SidebarCalendar: React.FC<{ history: { date: string; accuracy: number }[] }> = ({ history }) => {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth(); 
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay();

  // Helper to find data for a specific day
  const getDataForDay = (day: number) => {
    const dateStr = `${year}-${(month + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
    return history.find(h => h.date === dateStr);
  };

  return (
    <div className="px-6 py-4 border-t border-slate-800">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-xs font-bold text-slate-400 flex items-center gap-1">
          <CalendarIcon size={12}/> 学习打卡 ({year}.{month + 1})
        </h4>
        <span className="text-[10px] text-slate-500">今日: {month + 1}.{today.getDate()}</span>
      </div>
      
      <div className="grid grid-cols-7 gap-1.5 text-center">
        {['日','一','二','三','四','五','六'].map(d => (
          <div key={d} className="text-[10px] text-slate-600 font-medium">{d}</div>
        ))}
        
        {/* Empty slots for start of month */}
        {Array.from({ length: firstDayOfWeek }).map((_, i) => (
          <div key={`empty-${i}`} />
        ))}

        {/* Days */}
        {Array.from({ length: daysInMonth }).map((_, i) => {
          const day = i + 1;
          const data = getDataForDay(day);
          
          let bgClass = 'bg-slate-800 text-slate-500 hover:bg-slate-700'; // Default
          if (data) {
             if (data.accuracy >= 90) bgClass = 'bg-green-500 text-white shadow-sm shadow-green-900/50';
             else if (data.accuracy >= 80) bgClass = 'bg-blue-500 text-white shadow-sm shadow-blue-900/50';
             else bgClass = 'bg-orange-500 text-white';
          }
          // Highlight today
          const isToday = day === today.getDate(); 

          return (
            <div 
              key={day} 
              className={`h-6 w-6 rounded-md flex items-center justify-center text-[10px] cursor-default transition-all relative group
                ${bgClass} ${isToday ? 'ring-1 ring-white ring-offset-1 ring-offset-slate-900 font-bold' : ''}`}
            >
              {day}
              {data && (
                <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 hidden group-hover:block bg-slate-900 text-white text-[10px] px-2 py-1 rounded whitespace-nowrap z-20 border border-slate-700">
                  {data.accuracy}% 正确率
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const { profile, updateProfile } = useContext(AppContext)!;
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(profile.name);
  const [editGrade, setEditGrade] = useState(profile.grade);

  const navItems = [
    { path: '/', icon: <LayoutDashboard size={20} />, label: '学情看板' },
    { path: '/path', icon: <RouteIcon size={20} />, label: '学习路径' },
    { path: '/practice', icon: <BookOpen size={20} />, label: '每日培优' }, // Updated Icon to BookOpen (Straight)
    { path: '/mistakes', icon: <BookX size={20} />, label: '错题本' },
    { path: '/upload', icon: <ScanLine size={20} />, label: '作业批改' },
  ];

  const handleSaveProfile = () => {
    updateProfile(editName, editGrade);
    setIsEditing(false);
  };

  return (
    <div className="flex min-h-screen bg-slate-100 font-sans text-slate-900">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col fixed h-full z-10 no-print shadow-xl text-white">
        <div className="p-6 border-b border-slate-800 flex items-center gap-3 flex-shrink-0">
           <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold">∑</div>
           <h1 className="font-bold text-xl tracking-tight text-white">未来数学家</h1>
        </div>
        
        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {/* Profile Card */}
          <div className="p-6">
             <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 relative group">
                {isEditing ? (
                   <div className="space-y-3">
                      <input 
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full text-sm bg-slate-700 border border-slate-600 text-white rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="姓名"
                      />
                      <select 
                        value={editGrade}
                        onChange={(e) => setEditGrade(Number(e.target.value))}
                        className="w-full text-sm bg-slate-700 border border-slate-600 text-white rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {[1,2,3,4,5,6].map(g => <option key={g} value={g}>{g}年级</option>)}
                      </select>
                      <div className="flex gap-2">
                         <button onClick={handleSaveProfile} className="flex-1 bg-blue-600 text-white text-xs py-1 rounded hover:bg-blue-700">保存</button>
                         <button onClick={() => setIsEditing(false)} className="flex-1 bg-slate-600 text-white border border-slate-500 text-xs py-1 rounded hover:bg-slate-700">取消</button>
                      </div>
                   </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-12 h-12 rounded-full bg-slate-700 border-2 border-slate-600 shadow-sm flex items-center justify-center text-xl overflow-hidden">
                        👦
                      </div>
                      <div>
                          <h3 className="font-bold text-white">{profile.name}</h3>
                          <p className="text-xs text-slate-400 font-medium bg-slate-900/50 px-2 py-0.5 rounded-full inline-block">
                            {profile.grade}年级 · 深圳
                          </p>
                      </div>
                    </div>
                    <div className="space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-400">本周准确率</span>
                          <span className="font-bold text-blue-400">92%</span>
                        </div>
                        <div className="w-full bg-slate-900 rounded-full h-1.5 overflow-hidden">
                          <div className="bg-blue-500 h-1.5 rounded-full w-[92%]"></div>
                        </div>
                    </div>
                    <button 
                      onClick={() => setIsEditing(true)}
                      className="absolute top-2 right-2 p-1.5 text-slate-500 hover:text-white hover:bg-slate-700 rounded-full transition-all opacity-0 group-hover:opacity-100"
                    >
                      <Edit2 size={14} />
                    </button>
                  </>
                )}
             </div>
          </div>

          <nav className="px-4 space-y-1 mb-4">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group
                    ${isActive 
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50' 
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
                >
                  <span className={isActive ? 'text-white' : 'text-slate-500 group-hover:text-white'}>
                    {item.icon}
                  </span>
                  <span className="font-medium text-sm">{item.label}</span>
                  {isActive && <ChevronRight className="ml-auto opacity-50" size={16} />}
                </Link>
              );
            })}
          </nav>
          
          {/* New Calendar Widget */}
          <SidebarCalendar history={profile.accuracyHistory} />

        </div>

        {/* Bottom Settings Link */}
        <div className="p-4 border-t border-slate-800 flex-shrink-0">
          <Link
            to="/config"
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group
              ${location.pathname === '/config'
                ? 'bg-slate-800 text-white shadow-md' 
                : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}
          >
            <span className={location.pathname === '/config' ? 'text-white' : 'text-slate-500 group-hover:text-white'}>
              <Settings size={20} />
            </span>
            <span className="font-medium text-sm">系统配置</span>
          </Link>
          <div className="mt-4 text-[10px] text-center text-slate-600">
             v2.0.0 · Backend Integrated
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64 p-8 overflow-y-auto bg-slate-100 min-h-screen">
        <div className="max-w-6xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};

// --- Page Components Wrapper ---
const DashboardPage = () => {
  const { profile } = useContext(AppContext)!;
  return <Dashboard profile={profile} />;
};

const PathPage = () => {
  const { path } = useContext(AppContext)!;
  return <LearningPath nodes={path} />;
};

const PracticePage = () => {
  const { path, worksheets, addWorksheet, deleteWorksheet } = useContext(AppContext)!;
  
  const findActiveDay = (nodes: LearningNode[]): LearningNode | undefined => {
      for (const node of nodes) {
          if (node.planType === 'day' && node.status === 'active') return node;
          if (node.children) {
              const found = findActiveDay(node.children);
              if (found) return found;
          }
      }
      return undefined;
  };
  
  const activeDayNode = findActiveDay(path);
  const topic = activeDayNode ? (activeDayNode.tags ? activeDayNode.tags[0] : activeDayNode.title) : "数形结合基础";

  return <ExerciseGenerator currentTopic={topic} worksheets={worksheets} onGenerate={addWorksheet} />;
};

const MistakesPage = () => {
  const { mistakes } = useContext(AppContext)!;
  return <MistakeBook mistakes={mistakes} />;
};

const ConfigPageWrapper = () => {
  const { llmConfig, updateLLMConfig, updatePath } = useContext(AppContext)!;
  return <ConfigPage config={llmConfig} onUpdateConfig={updateLLMConfig} onUpdatePath={updatePath} />;
};

const UploadPage = () => {
  const { addMistakes, updateAccuracy, addGradedSubmission, gradedSubmissions } = useContext(AppContext)!;
  const [image, setImage] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<GradedSubmission | null>(null);
  const [activeSubmission, setActiveSubmission] = useState<GradedSubmission | null>(null);
  
  // Camera State
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const startCamera = async () => {
    try {
      setIsCameraOpen(true);
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      alert("无法访问摄像头，请检查权限。");
      setIsCameraOpen(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraOpen(false);
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        // Set canvas size to video size
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);
        const dataUrl = canvasRef.current.toDataURL('image/jpeg');
        setImage(dataUrl);
        setResult(null);
        setActiveSubmission(null);
        stopCamera();
      }
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        setResult(null); // Clear previous result
        setActiveSubmission(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (!image) return;
    setIsAnalyzing(true);
    // Simulate Topic
    const topic = "图形代数码"; 
    
    try {
      const gradingResult = await gradeWorksheetImage(image.split(',')[1], topic);
      
      const newSubmission: GradedSubmission = {
        id: Date.now().toString(),
        date: new Date().toLocaleDateString('zh-CN'),
        imageUrl: image,
        result: gradingResult,
        topic: topic
      };

      addGradedSubmission(newSubmission);
      // Link the source image to the mistakes
      const linkedMistakes = gradingResult.mistakes.map(m => ({
        ...m, 
        id: Date.now().toString() + Math.random(),
        sourceImageUrl: image 
      }));
      addMistakes(linkedMistakes);
      updateAccuracy(gradingResult.accuracy);
      
      setResult(newSubmission);
      setIsAnalyzing(false);
    } catch (e) {
      console.error(e);
      setIsAnalyzing(false);
      alert("批改失败，请检查网络或 Key");
    }
  };

  const displayedSubmission = activeSubmission || result;

  return (
    <div className="flex gap-6 h-[calc(100vh-100px)]">
      {/* History Sidebar */}
      <div className="w-64 bg-white rounded-xl shadow-sm border border-slate-100 flex flex-col overflow-hidden flex-shrink-0">
        <div className="p-4 border-b border-slate-100 font-bold text-slate-700 flex items-center gap-2">
           <History size={18} /> 批改历史
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-2">
           {gradedSubmissions.length === 0 && <p className="text-center text-slate-400 text-sm p-4">暂无记录</p>}
           {gradedSubmissions.map(sub => (
              <div 
                key={sub.id} 
                onClick={() => { setActiveSubmission(sub); setImage(null); setResult(null); }}
                className={`p-3 rounded-lg cursor-pointer transition-colors border text-left
                  ${activeSubmission?.id === sub.id ? 'bg-blue-50 border-blue-200' : 'hover:bg-slate-50 border-transparent'}`}
              >
                 <div className="flex justify-between items-start mb-1">
                    <span className="text-xs text-slate-500">{sub.date}</span>
                    <span className={`text-xs font-bold ${sub.result.accuracy >= 90 ? 'text-green-600' : sub.result.accuracy >= 80 ? 'text-blue-600' : 'text-orange-500'}`}>
                       {sub.result.accuracy}分
                    </span>
                 </div>
                 <p className="text-sm font-medium text-slate-700 line-clamp-1">{sub.topic}</p>
              </div>
           ))}
        </div>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto pr-2 relative">
        {/* Camera Overlay */}
        {isCameraOpen && (
          <div className="absolute inset-0 z-50 bg-slate-900 rounded-xl overflow-hidden flex flex-col">
            <video ref={videoRef} className="flex-1 w-full h-full object-cover" />
            <canvas ref={canvasRef} className="hidden" />
            <div className="p-6 bg-slate-900/50 absolute bottom-0 w-full flex justify-center gap-8 items-center backdrop-blur-sm">
              <button onClick={stopCamera} className="text-white bg-slate-700/50 p-4 rounded-full hover:bg-slate-600 transition">
                 <X size={24}/>
              </button>
              <button onClick={capturePhoto} className="w-16 h-16 bg-white rounded-full border-4 border-slate-300 shadow-lg hover:scale-105 transition-transform"></button>
              <div className="w-12"></div> {/* Spacer for balance */}
            </div>
          </div>
        )}

        {/* Upload Area (Only show if not viewing history or viewing current upload) */}
        {!activeSubmission && !isCameraOpen && (
          <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-100 text-center animate-fade-in">
            <h2 className="text-xl font-bold text-slate-800 mb-2">上传作业照片</h2>
            <p className="text-slate-500 mb-6">支持拍摄或上传做完的练习卷，AI 智能批改。</p>
            
            <div className="flex justify-center gap-4">
              <label className="cursor-pointer bg-blue-50 text-blue-600 px-6 py-3 rounded-xl font-semibold flex items-center gap-2 hover:bg-blue-100 transition-colors">
                <Upload size={20} />
                选择图片
                <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
              </label>
              <button 
                onClick={startCamera}
                className="bg-slate-100 text-slate-600 px-6 py-3 rounded-xl font-semibold flex items-center gap-2 hover:bg-slate-200 transition-colors"
              >
                <Camera size={20} />
                拍摄
              </button>
            </div>
          </div>
        )}

        {/* Preview & Action */}
        {(image || activeSubmission) && !isCameraOpen && (
           <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 animate-fade-in flex flex-col md:flex-row gap-6">
              <div className="flex-1">
                 <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2">
                   <FileText size={18} /> 
                   {activeSubmission ? '历史作业原图' : '当前预览'}
                 </h3>
                 <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-slate-50 min-h-[300px] flex items-center justify-center">
                    <img 
                      src={activeSubmission ? activeSubmission.imageUrl : image!} 
                      alt="Homework" 
                      className="max-h-[500px] w-full object-contain" 
                    />
                 </div>
                 {!activeSubmission && !displayedSubmission && (
                   <button 
                    onClick={handleAnalyze}
                    disabled={isAnalyzing}
                    className="w-full mt-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white py-3 rounded-xl font-bold shadow-lg hover:from-green-600 hover:to-emerald-700 transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                   >
                    {isAnalyzing ? <Loader2 className="animate-spin" /> : <CheckCircle />}
                    {isAnalyzing ? "AI 正在分析 (约15秒)..." : "开始智能批改"}
                   </button>
                 )}
              </div>

              {/* Analysis Result */}
              {displayedSubmission && (
                <div className="flex-1 bg-slate-50 rounded-xl p-6 border border-slate-200 animate-slide-up">
                  <div className="flex items-center justify-between mb-6 border-b border-slate-200 pb-4">
                    <div>
                      <h3 className="text-lg font-bold text-slate-800">批改报告</h3>
                      <p className="text-sm text-slate-500">{displayedSubmission.date} · {displayedSubmission.topic}</p>
                    </div>
                    <div className="text-right">
                      <div className="text-3xl font-black text-blue-600">{displayedSubmission.result.accuracy}</div>
                      <div className="text-xs text-slate-400">总分 100</div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div>
                       <h4 className="font-semibold text-slate-700 mb-2">老师点评</h4>
                       <p className="text-slate-600 bg-white p-3 rounded-lg border border-slate-200 text-sm leading-relaxed">
                         {displayedSubmission.result.feedback}
                       </p>
                    </div>

                    <div>
                      <h4 className="font-semibold text-slate-700 mb-2 flex items-center gap-2">
                        <span className="bg-red-100 text-red-600 text-xs px-2 py-0.5 rounded-full">
                          {displayedSubmission.result.mistakes.length}
                        </span>
                        需要复习的错题
                      </h4>
                      {displayedSubmission.result.mistakes.length === 0 ? (
                        <p className="text-green-600 text-sm">完美！没有错题。</p>
                      ) : (
                        <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
                          {displayedSubmission.result.mistakes.map((m, i) => (
                            <div key={i} className="bg-white p-3 rounded-lg border border-red-100 text-sm">
                              <p className="font-medium text-slate-800 mb-1">{m.questionText}</p>
                              <div className="flex justify-between text-xs mt-2">
                                <span className="text-red-500">错: {m.studentAnswer}</span>
                                <span className="text-green-600">对: {m.correctAnswer}</span>
                              </div>
                              <p className="text-xs text-slate-400 mt-1 bg-slate-50 p-1 rounded">诊断: {m.reason}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
           </div>
        )}
      </div>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <AppProvider>
      <HashRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/path" element={<PathPage />} />
            <Route path="/practice" element={<PracticePage />} />
            <Route path="/mistakes" element={<MistakesPage />} />
            <Route path="/upload" element={<UploadPage />} />
            <Route path="/config" element={<ConfigPageWrapper />} />
          </Routes>
        </Layout>
      </HashRouter>
    </AppProvider>
  );
};

export default App;
