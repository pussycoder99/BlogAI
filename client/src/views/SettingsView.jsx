import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
    Shield, Key, Globe, CheckCircle2, AlertTriangle,
    Terminal, Settings2, Save, RefreshCw, Server, ChevronDown, Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';

const API_BASE = 'http://localhost:5001/api';

// Predefined free models available on OpenRouter
const OPENROUTER_FREE_MODELS = [
    { id: 'openrouter/free', name: 'Auto (Best Free Model)' },
    { id: 'arcee-ai/trinity-mini:free', name: 'Arcee Trinity Mini 12B (Free)' }
];

export default function SettingsView() {
    const { userConfig, updateUserConfig } = useAuth();
    const [config, setConfig] = useState({
        wpUrl: '',
        wpUsername: '',
        wpAppPassword: '',
        geminiApiKey: '',
        openRouterApiKey: '',
        openRouterModel: 'openrouter/free',
        deepseekApiKey: '',
        aiProvider: 'openrouter'
    });
    const [automationEnabled, setAutomationEnabled] = useState(false);
    const [outboundLinks, setOutboundLinks] = useState('');
    const [autoValidationError, setAutoValidationError] = useState('');
    const [testingWp, setTestingWp] = useState(false);
    const [testingAi, setTestingAi] = useState(false);
    const [testResult, setTestResult] = useState({ wp: null, ai: null });
    const [saving, setSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState(null);

    useEffect(() => {
        // Load existing config from Appwrite
        if (userConfig) {
            setConfig({
                wpUrl: userConfig.wpUrl || '',
                wpUsername: userConfig.wpUsername || '',
                wpAppPassword: userConfig.wpAppPassword || '',
                geminiApiKey: userConfig.geminiApiKey || '',
                openRouterApiKey: userConfig.openRouterApiKey || '',
                openRouterModel: userConfig.openRouterModel || 'openrouter/free',
                deepseekApiKey: userConfig.deepseekApiKey || '',
                aiProvider: userConfig.aiProvider || 'openrouter'
            });
            setAutomationEnabled(userConfig.automationEnabled || false);
            setOutboundLinks(userConfig.outboundLinks || '');
        }
    }, [userConfig]);

    const handleChange = (e) => {
        setConfig({ ...config, [e.target.name]: e.target.value });
    };

    const testWpConnection = async () => {
        setTestingWp(true);
        try {
            const resp = await axios.post(`${API_BASE}/config/test-wp`, config);
            setTestResult(prev => ({ ...prev, wp: { success: true, message: `Successfully connected to ${resp.data.siteName}` } }));
        } catch (err) {
            setTestResult(prev => ({ ...prev, wp: { success: false, message: err.response?.data?.error || err.message } }));
        } finally {
            setTestingWp(false);
        }
    };

    const testAiConnection = async () => {
        setTestingAi(true);
        try {
            const resp = await axios.post(`${API_BASE}/config/test-ai`, config);
            setTestResult(prev => ({ ...prev, ai: { success: true, message: resp.data.message || "AI connection successful." } }));
        } catch (err) {
            setTestResult(prev => ({ ...prev, ai: { success: false, message: err.response?.data?.error || err.message } }));
        } finally {
            setTestingAi(false);
        }
    };

    const handleToggleAutomation = (checked) => {
        if (checked) {
            const linkList = outboundLinks.split('\n').map(l => l.trim()).filter(Boolean);
            if (linkList.length < 10) {
                setAutoValidationError(`You need at least 10 outbound links to enable automation. You have ${linkList.length}.`);
                return;
            }
        }
        setAutoValidationError('');
        setAutomationEnabled(checked);
    };

    const handleSave = async () => {
        setSaving(true);
        setSaveStatus(null);
        // Re-validate automation before saving
        const linkList = outboundLinks.split('\n').map(l => l.trim()).filter(Boolean);
        if (automationEnabled && linkList.length < 10) {
            setAutoValidationError(`You need at least 10 outbound links to enable automation. You have ${linkList.length}.`);
            setAutomationEnabled(false);
        }
        try {
            // Save to Appwrite - user specific
            const result = await updateUserConfig({
                wpUrl: config.wpUrl,
                wpUsername: config.wpUsername,
                wpAppPassword: config.wpAppPassword,
                geminiApiKey: config.geminiApiKey,
                openRouterApiKey: config.openRouterApiKey,
                openRouterModel: config.openRouterModel,
                deepseekApiKey: config.deepseekApiKey,
                aiProvider: config.aiProvider,
                automationEnabled: automationEnabled && linkList.length >= 10,
                outboundLinks: outboundLinks
            });

            if (!result || !result.success) {
                throw new Error(result?.error || 'Failed to update configuration in database.');
            }

            setSaveStatus({ success: true, message: 'Settings saved successfully to your account.' });
        } catch (err) {
            console.error('Save error:', err);
            setSaveStatus({ success: false, message: err.message || 'Failed to save settings.' });
        } finally {
            setSaving(false);
        }
    };

    const containerVariants = {
        hidden: { opacity: 0 },
        show: { opacity: 1, transition: { staggerChildren: 0.05 } }
    };

    const itemVariants = {
        hidden: { opacity: 0, y: 10 },
        show: { opacity: 1, y: 0 }
    };

    return (
        <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="show"
            className="flex flex-col gap-10 max-w-3xl"
        >
            <header>
                <h1 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">Settings</h1>
                <p className="text-slate-500 text-base">
                    Manage your WordPress connection and AI configuration.
                </p>

                {/* Saved Status Indicator */}
                <div className="mt-4 flex flex-wrap gap-3">
                    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm ${userConfig?.wpUrl ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-50 text-slate-500 border border-slate-200'}`}>
                        <Globe size={14} />
                        <span>{userConfig?.wpUrl ? userConfig.wpUrl : 'WordPress not connected'}</span>
                        {userConfig?.wpUrl && <CheckCircle2 size={14} />}
                    </div>
                    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm ${userConfig?.aiProvider ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-50 text-slate-500 border border-slate-200'}`}>
                        <Key size={14} />
                        <span>{userConfig?.aiProvider ? `AI: ${userConfig.aiProvider}` : 'AI not configured'}</span>
                        {userConfig?.aiProvider && <CheckCircle2 size={14} />}
                    </div>
                </div>
            </header>

            <div className="grid grid-cols-1 gap-8">
                {/* WordPress Configuration */}
                <motion.section variants={itemVariants} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-600">
                            <Globe size={20} />
                        </div>
                        <div>
                            <h2 className="text-xl font-semibold text-slate-900">WordPress connection</h2>
                            <p className="text-sm text-slate-500 font-normal">Connect your WordPress site via REST API.</p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-slate-700">Site URL</label>
                                <input
                                    type="text"
                                    name="wpUrl"
                                    placeholder="https://example.com"
                                    className="input text-sm py-2.5 h-auto"
                                    value={config.wpUrl}
                                    onChange={handleChange}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-slate-700">Username</label>
                                <input
                                    type="text"
                                    name="wpUsername"
                                    placeholder="admin"
                                    className="input text-sm py-2.5 h-auto"
                                    value={config.wpUsername}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-slate-700">Application password</label>
                            <input
                                type="password"
                                name="wpAppPassword"
                                placeholder="xxxx xxxx xxxx xxxx"
                                className="input text-sm py-2.5 h-auto"
                                value={config.wpAppPassword}
                                onChange={handleChange}
                            />
                            <p className="text-[11px] text-slate-400">Create this in your WordPress profile settings.</p>
                        </div>

                        <div className="pt-2 flex items-center gap-3">
                            <button
                                onClick={testWpConnection}
                                disabled={testingWp || !config.wpUrl}
                                className="btn btn-secondary text-sm py-2 px-4 h-auto"
                            >
                                {testingWp ? <RefreshCw size={14} className="animate-spin" /> : 'Test connection'}
                            </button>
                            {testResult.wp && (
                                <div className={`flex items-center gap-2 text-xs font-medium ${testResult.wp.success ? 'text-emerald-600' : 'text-red-500'}`}>
                                    {testResult.wp.success ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                                    {testResult.wp.message}
                                </div>
                            )}
                        </div>
                    </div>
                </motion.section>

                {/* AI Configuration */}
                <motion.section variants={itemVariants} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-600">
                            <Key size={20} />
                        </div>
                        <div>
                            <h2 className="text-xl font-semibold text-slate-900">AI configuration</h2>
                            <p className="text-sm text-slate-500 font-normal">Manage your AI API credentials and provider.</p>
                        </div>
                    </div>

                    {/* AI Provider Selector */}
                    {/* AI Provider Toggles */}
                    <div className="space-y-4">
                        <label className="text-sm font-medium text-slate-700">Available Providers</label>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                            <label className={`relative flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-all ${config.aiProvider === 'gemini' ? 'border-blue-500 bg-blue-50' : 'border-slate-200 hover:border-slate-300'
                                }`}>
                                <div className="flex items-center gap-3">
                                    <Server size={18} className={config.aiProvider === 'gemini' ? 'text-blue-600' : 'text-slate-400'} />
                                    <span className={`font-semibold text-sm ${config.aiProvider === 'gemini' ? 'text-blue-900' : 'text-slate-600'}`}>Google Gemini</span>
                                </div>
                                <div className={`w-9 h-5 rounded-full flex items-center p-0.5 transition-colors ${config.aiProvider === 'gemini' ? 'bg-blue-500' : 'bg-slate-300'}`}>
                                    <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${config.aiProvider === 'gemini' ? 'translate-x-4' : 'translate-x-0'}`} />
                                </div>
                                <input
                                    type="checkbox"
                                    className="hidden"
                                    checked={config.aiProvider === 'gemini'}
                                    onChange={() => setConfig({ ...config, aiProvider: config.aiProvider === 'gemini' ? 'none' : 'gemini' })}
                                />
                            </label>

                            <label className={`relative flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-all ${config.aiProvider === 'openrouter' ? 'border-purple-500 bg-purple-50' : 'border-slate-200 hover:border-slate-300'
                                }`}>
                                <div className="flex items-center gap-3">
                                    <Globe size={18} className={config.aiProvider === 'openrouter' ? 'text-purple-600' : 'text-slate-400'} />
                                    <span className={`font-semibold text-sm ${config.aiProvider === 'openrouter' ? 'text-purple-900' : 'text-slate-600'}`}>OpenRouter</span>
                                </div>
                                <div className={`w-9 h-5 rounded-full flex items-center p-0.5 transition-colors ${config.aiProvider === 'openrouter' ? 'bg-purple-500' : 'bg-slate-300'}`}>
                                    <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${config.aiProvider === 'openrouter' ? 'translate-x-4' : 'translate-x-0'}`} />
                                </div>
                                <input
                                    type="checkbox"
                                    className="hidden"
                                    checked={config.aiProvider === 'openrouter'}
                                    onChange={() => setConfig({ ...config, aiProvider: config.aiProvider === 'openrouter' ? 'none' : 'openrouter' })}
                                />
                            </label>

                            <label className={`relative flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-all ${config.aiProvider === 'deepseek' ? 'border-sky-500 bg-sky-50' : 'border-slate-200 hover:border-slate-300'
                                }`}>
                                <div className="flex items-center gap-3">
                                    <Terminal size={18} className={config.aiProvider === 'deepseek' ? 'text-sky-600' : 'text-slate-400'} />
                                    <span className={`font-semibold text-sm ${config.aiProvider === 'deepseek' ? 'text-sky-900' : 'text-slate-600'}`}>DeepSeek</span>
                                </div>
                                <div className={`w-9 h-5 rounded-full flex items-center p-0.5 transition-colors ${config.aiProvider === 'deepseek' ? 'bg-sky-500' : 'bg-slate-300'}`}>
                                    <div className={`w-4 h-4 bg-white rounded-full shadow-sm transition-transform ${config.aiProvider === 'deepseek' ? 'translate-x-4' : 'translate-x-0'}`} />
                                </div>
                                <input
                                    type="checkbox"
                                    className="hidden"
                                    checked={config.aiProvider === 'deepseek'}
                                    onChange={() => setConfig({ ...config, aiProvider: config.aiProvider === 'deepseek' ? 'none' : 'deepseek' })}
                                />
                            </label>
                        </div>

                        {config.aiProvider === 'none' && (
                            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-500 font-medium">
                                No AI provider selected. AI features are currently disabled.
                            </div>
                        )}

                        {/* Gemini Setup */}
                        {config.aiProvider === 'gemini' && (
                            <div className="space-y-1.5 pt-4 border-t border-slate-100 animate-in fade-in slide-in-from-top-2">
                                <label className="text-sm font-medium text-slate-700">Gemini API key</label>
                                <input
                                    type="password"
                                    name="geminiApiKey"
                                    placeholder="AIza..."
                                    className="input text-sm py-2.5 h-auto"
                                    value={config.geminiApiKey}
                                    onChange={handleChange}
                                />
                            </div>
                        )}

                        {/* OpenRouter Setup */}
                        {config.aiProvider === 'openrouter' && (
                            <div className="space-y-4 pt-4 border-t border-slate-100 animate-in fade-in slide-in-from-top-2">
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium text-slate-700">OpenRouter API key</label>
                                    <input
                                        type="password"
                                        name="openRouterApiKey"
                                        placeholder="sk-or-v1-..."
                                        className="input text-sm py-2.5 h-auto"
                                        value={config.openRouterApiKey}
                                        onChange={handleChange}
                                    />
                                    <p className="text-[11px] text-slate-400">Get your free API key from <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">openrouter.ai/keys</a></p>
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-sm font-medium text-slate-700">Configuration Model (Free)</label>
                                    <div className="relative">
                                        <select
                                            name="openRouterModel"
                                            className="input text-sm py-2.5 h-auto appearance-none pr-10"
                                            value={config.openRouterModel}
                                            onChange={handleChange}
                                        >
                                            {OPENROUTER_FREE_MODELS.map((model) => (
                                                <option key={model.id} value={model.id}>
                                                    {model.name}
                                                </option>
                                            ))}
                                        </select>
                                        <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* DeepSeek Setup */}
                        {config.aiProvider === 'deepseek' && (
                            <div className="space-y-1.5 pt-4 border-t border-slate-100 animate-in fade-in slide-in-from-top-2">
                                <label className="text-sm font-medium text-slate-700">DeepSeek API key</label>
                                <input
                                    type="password"
                                    name="deepseekApiKey"
                                    placeholder="sk-..."
                                    className="input text-sm py-2.5 h-auto"
                                    value={config.deepseekApiKey}
                                    onChange={handleChange}
                                />
                                <p className="text-[11px] text-slate-400">Get your DeepSeek API key from <a href="https://platform.deepseek.com/" target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">platform.deepseek.com/</a></p>
                            </div>
                        )}



                        <div className="pt-2 flex items-center gap-3">
                            <button
                                onClick={testAiConnection}
                                disabled={testingAi || config.aiProvider === 'none' || (config.aiProvider === 'gemini' && !config.geminiApiKey) || (config.aiProvider === 'openrouter' && !config.openRouterApiKey) || (config.aiProvider === 'deepseek' && !config.deepseekApiKey)}
                                className="btn btn-secondary text-sm py-2 px-4 h-auto"
                            >
                                {testingAi ? <RefreshCw size={14} className="animate-spin" /> : 'Test connection'}
                            </button>
                            {testResult.ai && (
                                <div className={`flex items-center gap-2 text-xs font-medium ${testResult.ai.success ? 'text-emerald-600' : 'text-red-500'}`}>
                                    {testResult.ai.success ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                                    {testResult.ai.message}
                                </div>
                            )}
                        </div>
                    </div>
                </motion.section>

                {/* Automation Settings */}
                <motion.section variants={itemVariants} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-violet-50 border border-violet-100 flex items-center justify-center text-violet-600">
                            <Zap size={20} />
                        </div>
                        <div>
                            <h2 className="text-xl font-semibold text-slate-900">Automation</h2>
                            <p className="text-sm text-slate-500 font-normal">Auto-publish 5 articles per day while you're away.</p>
                        </div>
                    </div>

                    <div className="space-y-5">
                        {/* Outbound Links */}
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-slate-700">
                                Outbound links
                                <span className="ml-2 text-xs font-normal text-slate-400">(minimum 10 required — one per line)</span>
                            </label>
                            <textarea
                                className="input text-sm py-2.5 h-auto min-h-[140px] resize-y font-mono text-xs"
                                placeholder={`https://example.com/page-1\nhttps://example.com/page-2\n...`}
                                value={outboundLinks}
                                onChange={e => { setOutboundLinks(e.target.value); setAutoValidationError(''); }}
                                rows={7}
                            />
                            <p className="text-[11px] text-slate-400">
                                {outboundLinks.split('\n').filter(l => l.trim()).length} link(s) added
                            </p>
                        </div>

                        {/* Toggle */}
                        <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50">
                            <div>
                                <p className="text-sm font-semibold text-slate-800">Enable daily auto-publishing</p>
                                <p className="text-xs text-slate-500 mt-0.5">Posts 5 AI-written articles to WordPress every day at 06:00 UTC.</p>
                            </div>
                            <button
                                type="button"
                                role="switch"
                                aria-checked={automationEnabled}
                                onClick={() => handleToggleAutomation(!automationEnabled)}
                                className={`relative w-12 h-6 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2 ${automationEnabled ? 'bg-violet-600' : 'bg-slate-300'
                                    }`}
                            >
                                <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform ${automationEnabled ? 'translate-x-6' : 'translate-x-0'
                                    }`} />
                            </button>
                        </div>

                        {autoValidationError && (
                            <div className="flex items-center gap-2 text-xs font-medium text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                                <AlertTriangle size={14} />
                                {autoValidationError}
                            </div>
                        )}

                        {automationEnabled && (
                            <div className="flex items-center gap-2 text-xs font-medium text-violet-700 bg-violet-50 border border-violet-200 rounded-lg px-3 py-2">
                                <Zap size={14} />
                                Automation is active. The server will publish 5 articles daily. Make sure your server's <code className="font-mono bg-violet-100 px-1 rounded">.env</code> has <code className="font-mono bg-violet-100 px-1 rounded">APPWRITE_API_KEY</code> set.
                            </div>
                        )}
                    </div>
                </motion.section>

                {/* Status & Save */}
                <motion.section variants={itemVariants} className="flex flex-col md:flex-row items-center justify-between gap-4 p-6 bg-slate-50 rounded-2xl border border-slate-200">
                    <div className="flex items-center gap-4 text-sm text-slate-600">
                        <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            <span>System active</span>
                        </div>
                        <div className="w-1 h-1 rounded-full bg-slate-300" />
                        <span>Port 5001</span>
                    </div>

                    <div className="flex items-center gap-4 w-full md:w-auto">
                        {saveStatus && (
                            <span className={`text-xs font-medium ${saveStatus.success ? 'text-emerald-600' : 'text-red-500'}`}>
                                {saveStatus.message}
                            </span>
                        )}
                        <button
                            onClick={handleSave}
                            disabled={saving}
                            className="btn btn-primary w-full md:w-auto text-sm py-2.5 px-8 h-auto shadow-sm"
                        >
                            {saving ? <RefreshCw size={16} className="animate-spin" /> : <><Save size={16} /> Save changes</>}
                        </button>
                    </div>
                </motion.section>

                {/* Simple Setup Guide */}
                <motion.section variants={itemVariants}>
                    <h3 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-4">Setup guide</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 rounded-xl border border-slate-100 bg-white/50 space-y-2">
                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Step 01</h4>
                            <p className="text-sm text-slate-600 leading-relaxed">Generate an application password in your WordPress profile settings.</p>
                        </div>
                        <div className="p-4 rounded-xl border border-slate-100 bg-white/50 space-y-2">
                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Step 02</h4>
                            <p className="text-sm text-slate-600 leading-relaxed">Enter your site URL, username, and password in the fields above.</p>
                        </div>
                    </div>
                </motion.section>
            </div>
        </motion.div>
    );
}