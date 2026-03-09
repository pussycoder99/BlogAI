import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Lightbulb, Sparkles, ChevronRight, RotateCcw, PenLine, AlertCircle, Tag, Trash2, Search, BrainCircuit, TrendingUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUserConfig } from '../context/UserConfigContext';

const API_BASE = 'http://localhost:5001/api';

export default function Ideation({ onSelectIdea }) {
    const { config, isConfigured } = useUserConfig();
    const [ideas, setIdeas] = useState([]);
    const [loading, setLoading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [refining, setRefining] = useState(false);
    const [customTopic, setCustomTopic] = useState('');
    const [activity, setActivity] = useState(null);
    const [error, setError] = useState(null);

    const getActivity = async () => {
        if (activity) return activity;
        if (!config || !config.wpUrl) {
            throw new Error('Please configure your WordPress site in Settings.');
        }
        const resp = await axios.post(`${API_BASE}/wp/activity`, config);
        const raw = resp.data;
        const optimized = {
            posts: raw.posts?.map(p => ({ title: p.title?.rendered || p.title, status: p.status, date: p.date })) || [],
            pages: raw.pages?.map(p => ({ title: p.title?.rendered || p.title, status: p.status, date: p.date })) || [],
            categories: raw.categories?.map(c => c.name) || [],
            tags: raw.tags?.map(t => t.name) || []
        };
        setActivity(optimized);
        return optimized;
    };

    const fetchIdeas = async () => {
        if (!isConfigured || !config?.wpUrl) {
            setError('Please configure your WordPress site and AI settings in Settings.');
            return;
        }
        setLoading(true);
        setProgress(10);
        setError(null);

        const progressInterval = setInterval(() => {
            setProgress(p => Math.min(p + (Math.random() * 8), 90));
        }, 1000);

        try {
            const siteActivity = await getActivity();
            setProgress(30);
            const ideaResp = await axios.post(`${API_BASE}/ai/suggest-ideas`, { activity: siteActivity, config });
            clearInterval(progressInterval);
            setProgress(100);

            const returnedIdeas = ideaResp.data.suggestions;
            setIdeas(Array.isArray(returnedIdeas) ? returnedIdeas : []);
        } catch (err) {
            clearInterval(progressInterval);
            setError(err.response?.data?.error || err.message || 'Check your AI connection in settings.');
            console.error(err);
        } finally {
            setTimeout(() => {
                setLoading(false);
                setProgress(0);
            }, 500);
        }
    };

    const refineCustomIdea = async () => {
        if (!isConfigured || !config?.wpUrl) {
            setError('Please configure your WordPress site and AI settings in Settings.');
            return;
        }
        if (!customTopic.trim()) return;
        setRefining(true);
        setError(null);
        try {
            const siteActivity = await getActivity();
            const resp = await axios.post(`${API_BASE}/ai/refine-idea`, {
                customIdea: customTopic,
                activity: siteActivity,
                config
            });
            const refined = resp.data.suggestion;
            if (refined) {
                setIdeas(prev => [{ ...refined, isCustom: true }, ...prev]);
                setCustomTopic('');
            }
        } catch (err) {
            setError(err.response?.data?.error || err.message || 'Failed to refine idea.');
            console.error(err);
        } finally {
            setRefining(false);
        }
    };

    return (
        <div className="flex flex-col gap-10">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">Idea generator</h1>
                    <p className="text-slate-500 text-base max-w-2xl leading-relaxed">
                        Generate post ideas based on your site's content and current trends.
                    </p>
                </div>
                <button
                    className="btn btn-primary h-auto py-2.5 px-8 text-sm shadow-sm"
                    onClick={fetchIdeas}
                    disabled={loading}
                >
                    {loading ? (
                        <div className="flex items-center gap-2">
                            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white/30 border-t-white" />
                            <span>Generating {Math.round(progress)}%</span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-2">
                            <TrendingUp size={16} />
                            <span>Generate ideas</span>
                        </div>
                    )}
                </button>
            </div>

            {/* Progress Bar for AI Generation */}
            <AnimatePresence>
                {loading && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="w-full bg-slate-100 rounded-full h-2 overflow-hidden shadow-inner mt-2"
                    >
                        <motion.div
                            className="bg-primary h-2 rounded-full"
                            initial={{ width: 0 }}
                            animate={{ width: `${progress}%` }}
                            transition={{ ease: "easeOut" }}
                        />
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Custom Topic Input */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm overflow-hidden relative group">
                <div className="relative z-10">
                    <div className="flex items-center gap-4 mb-6">
                        <div className="w-10 h-10 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-center text-slate-400">
                            <PenLine size={20} />
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold text-slate-900">Custom topic</h3>
                            <p className="text-xs text-slate-500">Enter a starting point to generate a detailed outline.</p>
                        </div>
                    </div>

                    <div className="flex flex-col md:flex-row gap-3">
                        <div className="relative flex-1">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <input
                                type="text"
                                className="input pl-11 py-2.5 text-sm h-auto"
                                placeholder="e.g. Benefits of remote work for designers"
                                value={customTopic}
                                onChange={e => setCustomTopic(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && refineCustomIdea()}
                            />
                        </div>
                        <button
                            className="btn btn-secondary h-auto py-2.5 px-6 text-sm whitespace-nowrap"
                            onClick={refineCustomIdea}
                            disabled={refining || !customTopic.trim()}
                        >
                            {refining ? 'Refining...' : 'Refine idea'}
                        </button>
                    </div>
                </div>
            </section>

            {/* Error Message */}
            <AnimatePresence>
                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="flex gap-3 p-4 bg-red-50 border border-red-100 rounded-xl text-red-600"
                    >
                        <AlertCircle className="shrink-0 mt-0.5" size={18} />
                        <div>
                            <p className="text-sm font-semibold">Connection issue</p>
                            <p className="text-xs opacity-90">{error}</p>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Ideas Grid */}
            <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">
                        {ideas.length > 0 ? `${ideas.length} ideas found` : 'Suggestions'}
                    </h3>
                    {ideas.length > 0 && (
                        <button
                            onClick={() => setIdeas([])}
                            className="text-xs font-medium text-slate-400 hover:text-slate-900 flex items-center gap-1.5"
                        >
                            <RotateCcw size={12} /> Clear results
                        </button>
                    )}
                </div>

                {ideas.length === 0 && !loading ? (
                    <div className="bg-slate-50/50 border border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center p-16 text-center">
                        <div className="w-12 h-12 bg-white border border-slate-100 rounded-full flex items-center justify-center mb-4 shadow-sm">
                            <Lightbulb size={24} className="text-slate-300" />
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900 mb-1">No ideas generated yet</h3>
                        <p className="max-w-xs text-sm text-slate-500 leading-relaxed font-normal">
                            Click the generate button or enter a custom topic to get started.
                        </p>
                    </div>
                ) : loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="h-64 bg-white border border-slate-100 rounded-2xl animate-pulse shadow-sm" />
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <AnimatePresence>
                            {ideas.map((idea, index) => (
                                <IdeaCard
                                    key={index}
                                    idea={idea}
                                    index={index}
                                    onSelect={() => onSelectIdea(idea)}
                                    onRemove={() => setIdeas(ideas.filter((_, i) => i !== index))}
                                />
                            ))}
                        </AnimatePresence>
                    </div>
                )}
            </div>
        </div>
    );
}

function IdeaCard({ idea, onSelect, onRemove, index }) {
    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ delay: index * 0.05 }}
            className={`
                bg-white border p-6 rounded-2xl flex flex-col transition-all group relative overflow-hidden h-full shadow-sm hover:shadow-md
                ${idea.isCustom ? 'border-primary/20 bg-primary/[0.01]' : 'border-slate-200 hover:border-slate-300'}
            `}
        >
            <div className="flex items-center justify-between mb-4 relative z-10">
                <div className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border ${idea.score > 80 ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-slate-50 text-slate-500 border-slate-100'}`}>
                    {idea.score}% score
                </div>
                {idea.isCustom && (
                    <div className="flex items-center gap-1 text-primary text-[10px] font-bold uppercase tracking-wider">
                        <Sparkles size={10} /> Custom
                    </div>
                )}
            </div>

            <div className="flex-1 relative z-10">
                <h4 className="text-lg font-bold leading-tight mb-3 text-slate-900 group-hover:text-primary transition-colors pr-6">
                    {idea.title}
                </h4>
                <p className="text-slate-500 text-sm leading-relaxed mb-6 line-clamp-3 font-normal">
                    {idea.reason}
                </p>

                <div className="flex flex-wrap gap-1.5 mb-6">
                    {idea.suggestedTags?.slice(0, 3).map(tag => (
                        <span key={tag} className="text-[10px] font-medium text-slate-500 bg-slate-50 border border-slate-100 px-2 py-1 rounded-md">
                            {tag}
                        </span>
                    ))}
                </div>
            </div>

            <div className="flex items-center gap-3 relative z-10 mt-auto pt-4 border-t border-slate-50">
                <button
                    className="flex-1 btn btn-primary py-2 text-sm h-auto shadow-sm"
                    onClick={onSelect}
                >
                    Start draft
                </button>
                <button
                    onClick={onRemove}
                    className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    title="Dismiss"
                >
                    <Trash2 size={18} />
                </button>
            </div>
        </motion.div>
    );
}
