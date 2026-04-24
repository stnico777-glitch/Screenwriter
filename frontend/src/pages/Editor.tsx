import React, { Suspense, lazy, useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import SidebarNavigation from '../components/SidebarNavigation';
import TopNavigationBar from '../components/TopNavigationBar';
import ScreenplayEditor from '../components/ScreenplayEditor';
import FormatPanel from '../components/FormatPanel';
import StreakReminderBanner from '../components/StreakReminderBanner';
import FullscreenLoading from '../components/FullscreenLoading';
import { getProject, Project } from '../services/projectService';
import { getScenes, createScene, Scene } from '../services/sceneService';
import { isGuest } from '../services/authService';
import { ElementType, getElements, Element as ScreenplayElement } from '../services/elementService';
import { downloadPDF } from '../utils/pdfExport';
import { downloadFDX } from '../utils/fdxExport';
import { useToast } from '../utils/toast';

const BreakdownView = lazy(() => import('../components/BreakdownView'));
const IndexCardsView = lazy(() => import('../components/IndexCardsView'));
const SynopsisView = lazy(() => import('../components/SynopsisView'));
const ProductionTagsView = lazy(() => import('../components/ProductionTagsView'));
const BeatBoardView = lazy(() => import('../components/BeatBoardView'));
const NotesView = lazy(() => import('../components/NotesView'));
const StoryboardView = lazy(() => import('../components/StoryboardView'));

const TabLoadingFallback: React.FC<{ theme: 'light' | 'dark' }> = ({ theme }) => (
  <div
    style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '100%',
      color: theme === 'dark' ? '#9CA3AF' : '#6B7280',
      fontFamily: 'Courier, monospace',
      fontSize: '12pt',
    }}
  >
    Loading...
  </div>
);


const Editor: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [currentSceneId, setCurrentSceneId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'editor' | 'breakdown' | 'index-cards' | 'synopsis' | 'production' | 'beat-board' | 'notes' | 'storyboard'>('editor');
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [formatPanelCollapsed, setFormatPanelCollapsed] = useState(false);
  const [currentElementType, setCurrentElementType] = useState<ElementType>('ACTION');
  const userChoseFormatRef = useRef(false);
  const editorElementsRef = useRef<ScreenplayElement[]>([]);
  const screenplayEditorApiRef = useRef<{ applyBlockType: (type: ElementType) => void } | null>(null);
  const [timerEnabled, setTimerEnabled] = useState(false);
  const [timerDuration, setTimerDuration] = useState(60); // in minutes
  const [timeRemaining, setTimeRemaining] = useState(60 * 60); // in seconds
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerColor, setTimerColor] = useState('#FF0000'); // default red
  const guestMode = isGuest();

  // Load project data and ensure at least one scene exists
  useEffect(() => {
    const loadData = async () => {
      if (!projectId) return;
      setLoading(true);
      try {
        const [projectData, scenesData] = await Promise.all([
          getProject(parseInt(projectId)),
          getScenes(parseInt(projectId))
        ]);
        
        setProject(projectData);
        
        // Auto-create a default scene if none exists - this allows immediate writing
        let scenesToUse = scenesData;
        if (scenesToUse.length === 0) {
          const defaultScene = await createScene(parseInt(projectId), {
            heading_text: 'INT. LOCATION - DAY',
            intro_type: 'INT',
            time_type: 'DAY'
          });
          scenesToUse = [defaultScene];
        }
        
        setScenes(scenesToUse);
        setCurrentSceneId(scenesToUse[0].id);
      } catch (error) {
        console.error('Failed to load project:', error);
        navigate('/projects');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [projectId, navigate]);


  const handleSceneClick = (sceneId: number) => {
    setCurrentSceneId(sceneId);
  };

  // Timer countdown logic
  useEffect(() => {
    if (timerEnabled && timerRunning && timeRemaining > 0) {
      const interval = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            setTimerRunning(false);
            // Optional: play sound or show notification when timer ends
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [timerEnabled, timerRunning, timeRemaining]);

  // Initialize time remaining when duration changes
  useEffect(() => {
    if (timerEnabled && !timerRunning) {
      setTimeRemaining(timerDuration * 60);
    }
  }, [timerDuration, timerEnabled, timerRunning]);

  const handleTimerStart = () => {
    if (timeRemaining > 0) {
      setTimerRunning(true);
    }
  };

  const handleTimerPause = () => {
    setTimerRunning(false);
  };

  const handleTimerReset = () => {
    setTimerRunning(false);
    setTimeRemaining(timerDuration * 60);
  };

  const handleTimerToggle = () => {
    setTimerEnabled(!timerEnabled);
    if (!timerEnabled) {
      setTimeRemaining(timerDuration * 60);
    } else {
      setTimerRunning(false);
    }
  };

  if (loading) {
    return <FullscreenLoading theme={theme} />;
  }

  if (!project) {
    return (
      <div style={{ padding: '2rem' }}>
        <p>Project not found</p>
        <button onClick={() => navigate('/projects')}>Back to Projects</button>
      </div>
    );
  }


  const loadAllElements = async (): Promise<ScreenplayElement[]> => {
    const allElements: ScreenplayElement[] = [];
    for (const scene of scenes) {
      try {
        let sceneElements: ScreenplayElement[];
        if (scene.id === currentSceneId && editorElementsRef.current.length > 0) {
          sceneElements = editorElementsRef.current;
        } else {
          sceneElements = await getElements(parseInt(projectId!), scene.id);
        }
        allElements.push(...sceneElements);
      } catch (error) {
        console.error(`Failed to load elements for scene ${scene.id}:`, error);
      }
    }
    return allElements;
  };

  const handleExportPDF = async () => {
    if (!projectId || !project || scenes.length === 0) return;
    try {
      const allElements = await loadAllElements();
      const sanitizedTitle = (project.title || 'screenplay').replace(/[^a-z0-9]/gi, '_').toLowerCase();
      await downloadPDF(allElements, scenes, project.title || 'Untitled Screenplay', `${sanitizedTitle}.pdf`);
    } catch (error) {
      console.error('Failed to export PDF:', error);
      toast('Failed to export PDF. Please try again.', 'error');
    }
  };

  const handleExportFDX = async () => {
    if (!projectId || !project || scenes.length === 0) return;
    try {
      const allElements = await loadAllElements();
      const sanitizedTitle = (project.title || 'screenplay').replace(/[^a-z0-9]/gi, '_').toLowerCase();
      downloadFDX(allElements, scenes, project.title || 'Untitled Screenplay', `${sanitizedTitle}.fdx`);
    } catch (error) {
      console.error('Failed to export FDX:', error);
      toast('Failed to export FDX. Please try again.', 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', backgroundColor: activeTab === 'editor' ? (theme === 'dark' ? '#1a1a1a' : '#f5f5f5') : (theme === 'dark' ? '#1a1a1a' : '#f5f5f5') }}>
      {/* Top Navigation Bar */}
      <TopNavigationBar
        theme={theme}
        onThemeToggle={() => setTheme(theme === 'light' ? 'dark' : 'light')}
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab as typeof activeTab)}
        onExportPDF={handleExportPDF}
        onExportFDX={handleExportFDX}
        guestMode={guestMode}
        isEditor={true}
        projectId={projectId}
        timerEnabled={timerEnabled}
        timeRemaining={timeRemaining}
        timerRunning={timerRunning}
        timerColor={timerColor}
      />

      {activeTab === 'editor' && projectId && (
        <StreakReminderBanner projectId={parseInt(projectId)} theme={theme} />
      )}

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', marginTop: '56px', backgroundColor: activeTab === 'editor' ? (theme === 'dark' ? '#1a1a1a' : '#f5f5f5') : (theme === 'dark' ? '#1a1a1a' : '#f5f5f5') }}>
        {/* Sidebar Navigation */}
        <SidebarNavigation
          activeTab={activeTab}
          onTabChange={(tab) => setActiveTab(tab as typeof activeTab)}
          theme={theme}
          onThemeToggle={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          onExportPDF={handleExportPDF}
          onExportFDX={handleExportFDX}
          guestMode={guestMode}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        />

        {/* Main Content Area */}
        <div style={{ 
          flex: 1, 
          display: 'flex', 
          flexDirection: 'row',
          marginLeft: sidebarCollapsed ? '0' : '220px',
          transition: 'margin-left 0.3s ease',
          position: 'relative'
        }}>
          {/* Main Content */}
          <div style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            marginRight: activeTab === 'editor' && !formatPanelCollapsed ? '280px' : '0',
            marginLeft: activeTab === 'editor' && !formatPanelCollapsed && !sidebarCollapsed ? '-12px' : '0',
            transition: 'margin-right 0.3s ease, margin-left 0.3s ease',
            overflow: 'hidden',
            backgroundColor: activeTab === 'editor' ? (theme === 'dark' ? '#1a1a1a' : '#ffffff') : (theme === 'dark' ? '#1a1a1a' : '#f5f5f5')
          }}>
            {activeTab === 'editor' && (
              currentSceneId ? (
                <ScreenplayEditor
                  projectId={parseInt(projectId!)}
                  sceneId={currentSceneId}
                  theme={theme}
                  currentElementType={currentElementType}
                  onElementTypeChange={setCurrentElementType}
                  onElementsChange={(el) => { editorElementsRef.current = el; }}
                  userChoseFormatRef={userChoseFormatRef}
                  onEditorReady={(api) => { screenplayEditorApiRef.current = api; }}
                />
              ) : (
                <div style={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  height: '100%',
                  color: theme === 'dark' ? '#666' : '#999',
                  fontFamily: 'Courier, monospace',
                  fontSize: '12pt'
                }}>
                  Select a scene to start writing
                </div>
              )
            )}
            {activeTab === 'index-cards' && (
              <Suspense fallback={<TabLoadingFallback theme={theme} />}>
                <IndexCardsView 
                  projectId={parseInt(projectId!)} 
                  theme={theme}
                  onSceneClick={(sceneId) => {
                    setCurrentSceneId(sceneId);
                  }}
                />
              </Suspense>
            )}
            {activeTab === 'synopsis' && (
              <Suspense fallback={<TabLoadingFallback theme={theme} />}>
                <SynopsisView projectId={parseInt(projectId!)} theme={theme} />
              </Suspense>
            )}
            {activeTab === 'breakdown' && (
              <Suspense fallback={<TabLoadingFallback theme={theme} />}>
                <BreakdownView projectId={parseInt(projectId!)} theme={theme} />
              </Suspense>
            )}
            {activeTab === 'production' && (
              <Suspense fallback={<TabLoadingFallback theme={theme} />}>
                <ProductionTagsView projectId={parseInt(projectId!)} theme={theme} />
              </Suspense>
            )}
            {activeTab === 'beat-board' && (
              <Suspense fallback={<TabLoadingFallback theme={theme} />}>
                <BeatBoardView 
                  projectId={parseInt(projectId!)} 
                  theme={theme}
                  onSceneClick={(sceneId) => {
                    setCurrentSceneId(sceneId);
                  }}
                />
              </Suspense>
            )}
            {activeTab === 'notes' && (
              <Suspense fallback={<TabLoadingFallback theme={theme} />}>
                <NotesView 
                  projectId={parseInt(projectId!)} 
                  theme={theme}
                  onSceneClick={(sceneId) => {
                    setCurrentSceneId(sceneId);
                  }}
                />
              </Suspense>
            )}
            {activeTab === 'storyboard' && (
              <Suspense fallback={<TabLoadingFallback theme={theme} />}>
                <StoryboardView 
                  projectId={parseInt(projectId!)} 
                  theme={theme}
                  onSceneClick={(sceneId) => {
                    setCurrentSceneId(sceneId);
                  }}
                />
              </Suspense>
            )}
          </div>

          {/* Format Panel (right side) - only for editor */}
          {activeTab === 'editor' && (
            <FormatPanel
              currentElementType={currentElementType}
              onElementTypeChange={setCurrentElementType}
              applyFormat={(type) => screenplayEditorApiRef.current?.applyBlockType(type)}
              userChoseFormatRef={userChoseFormatRef}
              theme={theme}
              collapsed={formatPanelCollapsed}
              onToggleCollapse={() => setFormatPanelCollapsed(!formatPanelCollapsed)}
              timerEnabled={timerEnabled}
              timerDuration={timerDuration}
              timerRunning={timerRunning}
              timeRemaining={timeRemaining}
              timerColor={timerColor}
              onTimerToggle={handleTimerToggle}
              onTimerStart={handleTimerStart}
              onTimerPause={handleTimerPause}
              onTimerReset={handleTimerReset}
              onTimerDurationChange={setTimerDuration}
              onTimerColorChange={setTimerColor}
              scenes={scenes}
              currentSceneId={currentSceneId || undefined}
              onSceneClick={handleSceneClick}
              onScenesChange={async () => {
                if (projectId) {
                  const updatedScenes = await getScenes(parseInt(projectId));
                  setScenes(updatedScenes);
                }
              }}
              projectId={parseInt(projectId!)}
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default Editor;
