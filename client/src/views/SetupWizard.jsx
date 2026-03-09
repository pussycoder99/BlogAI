import React, { useState } from 'react';
import axios from 'axios';
import {
    Feather, Globe, User, KeyRound, Sparkles, ArrowRight,
    Check, Loader2, AlertCircle, Rocket, ShieldCheck, Cpu
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const API_BASE = 'http://localhost:5001/api';

const STEPS = [
    { id: 'welcome', title: 'Welcome', icon: <Rocket size={18} /> },
    { id: 'wordpress', title: 'WordPress', icon: <Globe size={18} /> },
    { id: 'ai', title: 'Gemini API', icon: <Cpu size={18} /> },
    { id: 'confirm', title: 'Finish', icon: <ShieldCheck size={18} /> }
];

export default function SetupWizard({ onComplete }) {
    const [step, setStep] = useState(0);
    const [form, setForm] = useState({
        wpUrl: '',
        wpUsername: '',
        wpAppPassword: '',
        geminiApiKey: ''
    });
    const [testing, setTesting] = useState(false);
    const [testResult, setTestResult] = useState(null);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const update = (key, val) => setForm({ ...form, [key]: val });

    const testConnection = async () => {
        setTesting(true);
        setTestResult(null);
        setError('');
        try {
            await axios.post(`${API_BASE}/config/test-wp`, {
                wpUrl: form.wpUrl,
                wpUsername: form.wpUsername,
                wpAppPassword: form.wpAppPassword
            });
            setTestResult('success');
        } catch (err) {
            setTestResult('fail');
            setError(err.response?.data?.error || 'Connection failed.');
        } finally {
            setTesting(false);
        }
    };

    const saveConfig = async () => {
        setSaving(true);
        setError('');
        try {
            await axios.post(`${API_BASE}/config/save`, form);
            onComplete();
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to save.');
            setSaving(false);
        }
    };

    const canProceed = () => {
        if (step === 1) return form.wpUrl && form.wpUsername && form.wpAppPassword;
        if (step === 2) return form.geminiApiKey;
        return true;
    };

    return (
        <div className="fixed inset-0 bg-bg-deep z-[1000] p-6 lg:p-12 overflow-y-auto flex items-center justify-center">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-xl relative z-10"
            >
                <div className="bg-white border border-slate-200 rounded-3xl p-8 lg:p-10 shadow-sm">
                    {/* Progress */}
                    <div className="flex items-center justify-center gap-4 mb-12">
                        {STEPS.map((s, i) => (
                            <React.Fragment key={s.id}>
                                <div className="flex flex-col items-center gap-2">
                                    <div
                                        className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300 border ${i <= step
                                            ? 'bg-primary/5 border-primary/20 text-primary'
                                            : 'bg-slate-50 border-slate-100 text-slate-400'
                                            }`}
                                    >
                                        {i < step ? <Check size={18} /> : s.icon}
                                    </div>
                                    <span className={`text-[10px] font-bold uppercase tracking-wider ${i <= step ? 'text-slate-900' : 'text-slate-400'}`}>
                                        {s.title}
                                    </span>
                                </div>
                                {i < STEPS.length - 1 && (
                                    <div className={`h-px w-8 transition-colors duration-500 mb-6 ${i < step ? 'bg-primary' : 'bg-slate-100'}`} />
                                )}
                            </React.Fragment>
                        ))}
                    </div>

                    <AnimatePresence mode="wait">
                        {step === 0 && (
                            <motion.div
                                key="step0"
                                initial={{ opacity: 0, scale: 0.98 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0 }}
                                className="text-center"
                            >
                                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mx-auto mb-6">
                                    <Feather size={32} />
                                </div>
                                <h1 className="text-2xl font-bold text-slate-900 mb-3">Welcome to BlogAI</h1>
                                <p className="text-slate-500 text-base max-w-xs mx-auto leading-relaxed">
                                    Connect your WordPress site and Gemini API to start generating content.
                                </p>
                            </motion.div>
                        )}

                        {step === 1 && (
                            <motion.div key="step1" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="w-full">
                                <h2 className="text-xl font-bold text-slate-900 mb-6">WordPress setup</h2>
                                <div className="space-y-4 mb-8">
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Site URL</label>
                                        <input
                                            className="input py-2.5 h-auto text-sm"
                                            placeholder="https://yourblog.com"
                                            value={form.wpUrl}
                                            onChange={e => update('wpUrl', e.target.value)}
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Username</label>
                                            <input
                                                className="input py-2.5 h-auto text-sm"
                                                placeholder="admin"
                                                value={form.wpUsername}
                                                onChange={e => update('wpUsername', e.target.value)}
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Password</label>
                                            <input
                                                className="input py-2.5 h-auto text-sm"
                                                type="password"
                                                placeholder="Application password"
                                                value={form.wpAppPassword}
                                                onChange={e => update('wpAppPassword', e.target.value)}
                                            />
                                        </div>
                                    </div>
                                </div>
                                <button
                                    className="btn btn-secondary w-full py-2.5 h-auto text-sm font-semibold"
                                    onClick={testConnection}
                                    disabled={testing || !canProceed()}
                                >
                                    {testing ? <><Loader2 size={14} className="animate-spin mr-2" /> Testing...</> : 'Test connection'}
                                </button>
                                {testResult && (
                                    <div className={`mt-4 p-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${testResult === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-red-50 border-red-100 text-red-600'}`}>
                                        {testResult === 'success' ? <Check size={14} /> : <AlertCircle size={14} />}
                                        {testResult === 'success' ? 'Connected successfully.' : error}
                                    </div>
                                )}
                            </motion.div>
                        )}

                        {step === 2 && (
                            <motion.div key="step2" initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="w-full">
                                <h2 className="text-xl font-bold text-slate-900 mb-6">AI configuration</h2>
                                <div className="space-y-4 mb-8">
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Gemini API key</label>
                                        <input
                                            className="input py-2.5 h-auto text-sm"
                                            type="password"
                                            placeholder="AIza..."
                                            value={form.geminiApiKey}
                                            onChange={e => update('geminiApiKey', e.target.value)}
                                        />
                                    </div>
                                    <p className="text-xs text-slate-500 leading-relaxed font-normal">
                                        Get your key from the <a href="https://aistudio.google.com/apikey" target="_blank" className="text-primary hover:underline">Google AI Studio</a>.
                                    </p>
                                </div>
                            </motion.div>
                        )}

                        {step === 3 && (
                            <motion.div key="step3" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="text-center w-full">
                                <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-500 border border-emerald-100 flex items-center justify-center mx-auto mb-6">
                                    <ShieldCheck size={32} />
                                </div>
                                <h2 className="text-2xl font-bold text-slate-900 mb-2">Setup complete</h2>
                                <p className="text-slate-500 text-sm mb-8">Your workspace is ready to use.</p>
                                <div className="space-y-2 text-left bg-slate-50 p-4 rounded-xl border border-slate-100">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Summary</p>
                                    <p className="text-xs text-slate-700 font-medium truncate">{form.wpUrl}</p>
                                    <p className="text-[10px] text-slate-400 font-medium">Gemini Pro API active</p>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Nav */}
                    <div className="flex gap-3 mt-10 pt-6 border-t border-slate-100">
                        {step > 0 && (
                            <button
                                className="btn btn-secondary px-6 py-2.5 text-sm h-auto"
                                onClick={() => setStep(step - 1)}
                            >
                                Back
                            </button>
                        )}
                        <div className="flex-1" />
                        {step < 3 ? (
                            <button
                                className="btn btn-primary px-8 py-2.5 text-sm h-auto"
                                onClick={() => setStep(step + 1)}
                                disabled={!canProceed()}
                            >
                                Continue <ArrowRight size={16} className="ml-2" />
                            </button>
                        ) : (
                            <button
                                className="btn btn-primary px-8 py-2.5 text-sm h-auto"
                                onClick={saveConfig}
                                disabled={saving}
                            >
                                {saving ? 'Saving...' : 'Finish setup'}
                            </button>
                        )}
                    </div>
                </div>
            </motion.div>
        </div>
    );
}
