import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { LayoutDashboard, Lightbulb, FileEdit, Settings, Feather, Menu, X, ChevronRight, LogOut, Calendar, Map, Info } from 'lucide-react';
import Dashboard from './views/Dashboard';
import Ideation from './views/Ideation';
import Editor from './views/Editor';
import CalendarView from './views/CalendarView';
import FutureUpdates from './views/FutureUpdates';
import About from './views/About';
import SettingsView from './views/SettingsView';
import LoginView from './views/LoginView';
import SignupView from './views/SignupView';
import WelcomePopup from './views/WelcomePopup';
import SEOAnalytics from './views/SEOAnalytics';
import Footer from './components/Footer';
import AllPosts from './views/AllPosts';
import { AuthProvider, useAuth } from './context/AuthContext';
import { UserConfigProvider } from './context/UserConfigContext';
import { pingAppwrite } from './lib/appwrite';
import { motion, AnimatePresence } from 'framer-motion';

const API_BASE = 'http://localhost:5001/api';

function AppContent() {
  const { user, loading, userConfig, logout, checkAppwriteConnection, showWelcome, dismissWelcome } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedIdea, setSelectedIdea] = useState(null);
  const [editingPost, setEditingPost] = useState(null);
  const [showSetup, setShowSetup] = useState(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [authView, setAuthView] = useState('login'); // 'login' or 'signup'
  const [appwriteConnected, setAppwriteConnected] = useState(null);

  useEffect(() => {
    checkConfig();
    checkAppwrite();
  }, [user, userConfig]);

  const checkAppwrite = async () => {
    const connected = await pingAppwrite();
    setAppwriteConnected(connected);
  };

  const checkConfig = async () => {
    // Only check local config if user is not logged in
    if (!user) return;

    try {
      // If user has config, don't show setup
      if (userConfig && userConfig.wpUrl) {
        setShowSetup(false);
        return;
      }
      // If user is logged in but no config, show setup
      setShowSetup(true);
    } catch {
      setShowSetup(true);
    }
  };

  // Show loading while checking auth
  if (loading) {
    return (
      <div className="h-screen grid place-items-center bg-white selection:bg-primary/20">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-slate-100 border-t-primary rounded-full mx-auto mb-4 animate-spin" />
          <p className="text-slate-400 font-medium text-sm tracking-wide">Loading...</p>
        </div>
      </div>
    );
  }

  // Show login/signup if not authenticated
  if (!user) {
    return (
      <div>
        {authView === 'login' ? (
          <LoginView onSwitchToSignup={() => setAuthView('signup')} />
        ) : (
          <SignupView onSwitchToLogin={() => setAuthView('login')} />
        )}
      </div>
    );
  }

  // Show setup wizard if user has no config
  if (showSetup) {
    return (
      <SetupWizardWithAuth onComplete={() => setShowSetup(false)} />
    );
  }

  const renderView = () => {
    switch (activeTab) {
      case 'dashboard': return (
        <Dashboard
          onSelectIdea={(idea) => { setSelectedIdea(idea); setEditingPost(null); setActiveTab('editor'); }}
          onEditPost={(post) => { setEditingPost(post); setSelectedIdea(null); setActiveTab('editor'); }}
          onViewAll={() => setActiveTab('all-posts')}
        />
      );
      case 'ideation': return <Ideation onSelectIdea={(idea) => { setSelectedIdea(idea); setEditingPost(null); setActiveTab('editor'); }} />;
      case 'editor': return <Editor idea={selectedIdea} editingPost={editingPost} onPublish={() => { setActiveTab('dashboard'); setEditingPost(null); setSelectedIdea(null); }} />;
      case 'calendar': return <CalendarView />;
      case 'roadmap': return <FutureUpdates />;
      case 'about': return <About />;
      case 'seo': return <SEOAnalytics />;
      case 'settings': return <SettingsView />;
      case 'all-posts': return <AllPosts onBack={() => setActiveTab('dashboard')} onEditPost={(post) => { setEditingPost(post); setSelectedIdea(null); setActiveTab('editor'); }} />;
      default: return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-bg-deep text-slate-900 font-sans antialiased flex flex-col relative w-full overflow-x-hidden">
      {/* Welcome Popup */}
      {showWelcome && <WelcomePopup onClose={dismissWelcome} onGoToSettings={() => { dismissWelcome(); setActiveTab('settings'); }} />}

      {/* Top Navigation */}
      <header className="sticky top-0 z-50 bg-white border-b border-slate-200 px-6 py-3 shadow-sm w-full">
        <div className="max-w-[1400px] mx-auto flex items-center justify-between">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-primary flex items-center justify-center rounded-lg shadow-sm">
                <Feather size={20} className="text-white" />
              </div>
              <span className="text-xl font-bold tracking-tight text-slate-900 hidden sm:block">BlogAI</span>
            </div>

            {/* Desktop Nav */}
            <nav className="hidden lg:flex items-center gap-2">
              <NavItem icon={<LayoutDashboard size={18} />} label="Dashboard" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
              <NavItem icon={<Lightbulb size={18} />} label="Ideas" active={activeTab === 'ideation'} onClick={() => setActiveTab('ideation')} />
              <NavItem icon={<FileEdit size={18} />} label="Editor" active={activeTab === 'editor'} onClick={() => setActiveTab('editor')} />
              <NavItem icon={<Calendar size={18} />} label="Calendar" active={activeTab === 'calendar'} onClick={() => setActiveTab('calendar')} />
              <NavItem icon={<Map size={18} />} label="Roadmap" active={activeTab === 'roadmap'} onClick={() => setActiveTab('roadmap')} />
              <NavItem icon={<Feather size={18} />} label="SEO" active={activeTab === 'seo'} onClick={() => setActiveTab('seo')} />
              <NavItem icon={<Info size={18} />} label="About" active={activeTab === 'about'} onClick={() => setActiveTab('about')} />
              <NavItem icon={<Settings size={18} />} label="Settings" active={activeTab === 'settings'} onClick={() => { setActiveTab('settings'); setEditingPost(null); setSelectedIdea(null); }} />
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={logout}
              className="hidden lg:flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut size={18} />
              <span>Logout</span>
            </button>
            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden p-2 text-slate-500 hover:text-slate-900 border border-slate-100 rounded-lg hover:bg-slate-50 transition-colors"
            >
              {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu Dropdown */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="lg:hidden fixed top-[60px] left-0 right-0 bg-white border-b border-slate-200 p-4 shadow-lg z-40"
          >
            <nav className="flex flex-col gap-2">
              <NavItem icon={<LayoutDashboard size={18} />} label="Dashboard" active={activeTab === 'dashboard'} onClick={() => { setActiveTab('dashboard'); setIsMobileMenuOpen(false); }} />
              <NavItem icon={<Lightbulb size={18} />} label="Ideas" active={activeTab === 'ideation'} onClick={() => { setActiveTab('ideation'); setIsMobileMenuOpen(false); }} />
              <NavItem icon={<FileEdit size={18} />} label="Editor" active={activeTab === 'editor'} onClick={() => { setActiveTab('editor'); setIsMobileMenuOpen(false); }} />
              <NavItem icon={<Calendar size={18} />} label="Calendar" active={activeTab === 'calendar'} onClick={() => { setActiveTab('calendar'); setIsMobileMenuOpen(false); }} />
              <NavItem icon={<Map size={18} />} label="Roadmap" active={activeTab === 'roadmap'} onClick={() => { setActiveTab('roadmap'); setIsMobileMenuOpen(false); }} />
              <NavItem icon={<Feather size={18} />} label="SEO" active={activeTab === 'seo'} onClick={() => { setActiveTab('seo'); setIsMobileMenuOpen(false); }} />
              <NavItem icon={<Info size={18} />} label="About" active={activeTab === 'about'} onClick={() => { setActiveTab('about'); setIsMobileMenuOpen(false); }} />
              <NavItem icon={<Settings size={18} />} label="Settings" active={activeTab === 'settings'} onClick={() => { setActiveTab('settings'); setIsMobileMenuOpen(false); setEditingPost(null); setSelectedIdea(null); }} />
              <div className="h-px bg-slate-100 my-2" />
              <button
                onClick={() => { logout(); setIsMobileMenuOpen(false); }}
                className="flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm text-red-600 hover:bg-red-50 transition-colors w-full"
              >
                <LogOut size={18} />
                <span>Logout</span>
              </button>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 top-[60px] bg-slate-900/10 backdrop-blur-[2px] z-30 lg:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col items-center w-full">
        <div className="w-full max-w-[1400px] px-6 py-8 lg:px-12 lg:py-12 flex-1 relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="w-full h-full"
            >
              {renderView()}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer Integration */}
        <Footer />
      </main>
    </div>
  );
}

// Setup Wizard with Auth
function SetupWizardWithAuth({ onComplete }) {
  const { updateUserConfig } = useAuth();
  const [config, setConfig] = useState({
    wpUrl: '',
    wpUsername: '',
    wpAppPassword: '',
    geminiApiKey: '',
    openRouterApiKey: '',
    openRouterModel: 'openrouter/free',
    aiProvider: 'gemini'
  });
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateUserConfig(config);
      onComplete();
    } catch (error) {
      console.error('Failed to save config:', error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 bg-primary rounded-2xl shadow-lg shadow-primary/20 mb-4">
            <Feather size={28} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Setup Your BlogAI</h1>
          <p className="text-slate-500 mt-1">Connect your WordPress site and AI</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 p-8 border border-slate-100">
          {/* Progress */}
          <div className="flex gap-2 mb-8">
            {[1, 2, 3].map(i => (
              <div key={i} className={`h-1 flex-1 rounded-full ${step >= i ? 'bg-primary' : 'bg-slate-200'}`} />
            ))}
          </div>

          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold mb-4">WordPress Connection</h2>
              <div className="space-y-3">
                <input
                  type="text"
                  placeholder="Site URL (e.g., https://example.com)"
                  className="input"
                  value={config.wpUrl}
                  onChange={e => setConfig({ ...config, wpUrl: e.target.value })}
                />
                <input
                  type="text"
                  placeholder="Username"
                  className="input"
                  value={config.wpUsername}
                  onChange={e => setConfig({ ...config, wpUsername: e.target.value })}
                />
                <input
                  type="password"
                  placeholder="Application Password"
                  className="input"
                  value={config.wpAppPassword}
                  onChange={e => setConfig({ ...config, wpAppPassword: e.target.value })}
                />
              </div>
              <button onClick={() => setStep(2)} className="btn btn-primary w-full mt-4">
                Next: AI Setup
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold mb-4">AI Configuration</h2>

              <div className="space-y-2">
                <label className="text-sm font-medium">AI Provider</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setConfig({ ...config, aiProvider: 'gemini' })}
                    className={`p-3 rounded-lg border-2 text-sm font-medium ${config.aiProvider === 'gemini' ? 'border-blue-500 bg-blue-50' : 'border-slate-200'}`}
                  >
                    Google Gemini
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfig({ ...config, aiProvider: 'openrouter' })}
                    className={`p-3 rounded-lg border-2 text-sm font-medium ${config.aiProvider === 'openrouter' ? 'border-purple-500 bg-purple-50' : 'border-slate-200'}`}
                  >
                    OpenRouter
                  </button>
                </div>
              </div>

              {config.aiProvider === 'gemini' ? (
                <input
                  type="password"
                  placeholder="Gemini API Key"
                  className="input"
                  value={config.geminiApiKey}
                  onChange={e => setConfig({ ...config, geminiApiKey: e.target.value })}
                />
              ) : (
                <>
                  <input
                    type="password"
                    placeholder="OpenRouter API Key"
                    className="input"
                    value={config.openRouterApiKey}
                    onChange={e => setConfig({ ...config, openRouterApiKey: e.target.value })}
                  />
                  <p className="text-xs text-slate-500">Get free key at openrouter.ai/keys</p>
                </>
              )}

              <div className="flex gap-3 mt-4">
                <button onClick={() => setStep(1)} className="btn btn-secondary flex-1">
                  Back
                </button>
                <button onClick={() => setStep(3)} className="btn btn-primary flex-1">
                  Next
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold mb-4">Ready to Go!</h2>
              <p className="text-slate-500">Your configuration is ready. Click save to continue.</p>

              <div className="flex gap-3 mt-4">
                <button onClick={() => setStep(2)} className="btn btn-secondary flex-1">
                  Back
                </button>
                <button onClick={handleSave} disabled={saving} className="btn btn-primary flex-1">
                  {saving ? 'Saving...' : 'Save & Continue'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function NavItem({ icon, label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`
        flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-all
        ${active
          ? 'bg-primary text-white shadow-md shadow-primary/20'
          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}
      `}
    >
      <span className={`${active ? 'text-white' : 'text-slate-500'}`}>
        {icon}
      </span>
      <span>{label}</span>
    </button>
  );
}

// Main App with Auth Provider
export default function App() {
  return (
    <AuthProvider>
      <UserConfigProvider>
        <AppContent />
      </UserConfigProvider>
    </AuthProvider>
  );
}
