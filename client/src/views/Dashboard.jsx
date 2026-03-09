import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { BarChart3, FileText, Tags, Plus, ChevronRight, LayoutGrid, Clock, ArrowUpRight, AlertCircle, Zap, CheckCircle2, Circle } from 'lucide-react';
import { motion } from 'framer-motion';
import { useUserConfig } from '../context/UserConfigContext';
import { useAuth } from '../context/AuthContext';

const API_BASE = 'http://localhost:5001/api';

export default function Dashboard({ onSelectIdea, onEditPost, onViewAll }) {
    const { config, isConfigured, getActivity, getAutomationSchedule } = useUserConfig();
    const { user } = useAuth();
    const [data, setData] = useState(null);
    const [schedule, setSchedule] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (isConfigured && config) {
            fetchActivity();
        } else {
            setLoading(false);
            setError('Please configure your WordPress site in Settings to get started.');
        }
    }, [isConfigured, config]);

    const fetchActivity = async () => {
        if (!config || !config.wpUrl) {
            setLoading(false);
            setError('Please configure your WordPress site in Settings to get started.');
            return;
        }

        try {
            const resp = await axios.post(`${API_BASE}/wp/activity`, config);
            setData(resp.data);

            if (user && user.$id) {
                const sched = await getAutomationSchedule(user.$id);
                setSchedule(sched || []);
            }

            setError(null);
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.error || 'Failed to fetch activity. Please check your settings.');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col gap-6 animate-pulse">
                <div className="h-8 w-48 bg-slate-200 rounded-xl" />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map(i => <div key={i} className="h-24 bg-white border border-slate-100 rounded-2xl" />)}
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 h-[400px] bg-white border border-slate-100 rounded-2xl" />
                    <div className="h-[400px] bg-white border border-slate-100 rounded-2xl" />
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-6 items-center justify-center p-12 text-center bg-white border border-slate-200 rounded-2xl shadow-sm">
                <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mb-4">
                    <AlertCircle size={32} />
                </div>
                <h2 className="text-xl font-bold text-slate-800">Action Required</h2>
                <p className="text-slate-500 max-w-md">{error}</p>
            </motion.div>
        );
    }

    const stats = [
        { label: 'Total posts', value: data?.posts.length || 0, icon: <FileText size={18} />, color: 'primary' },
        { label: 'Categories', value: data?.categories.length || 0, icon: <LayoutGrid size={18} />, color: 'slate' },
        { label: 'Pages', value: data?.pages.length || 0, icon: <BarChart3 size={18} />, color: 'slate' },
        { label: 'Active tags', value: data?.tags.length || 0, icon: <Tags size={18} />, color: 'slate' },
    ];

    const container = {
        hidden: { opacity: 0 },
        show: { opacity: 1, transition: { staggerChildren: 0.05 } }
    };

    const item = {
        hidden: { opacity: 0, y: 10 },
        show: { opacity: 1, y: 0 }
    };

    // Calculate automation progress for the most recent day a schedule exists
    let displaySchedule = [];
    if (schedule && schedule.length > 0) {
        // Collect unique dates, sort descending, grab the first (most recent)
        const uniqueDates = [...new Set(schedule.map(s => s.date))].sort().reverse();
        if (uniqueDates.length > 0) {
            displaySchedule = schedule.filter(s => s.date === uniqueDates[0]);
        }
    }

    const scheduleCompleted = displaySchedule.filter(s => s.status === 'completed' || s.status === 'failed').length;
    const scheduleTotal = displaySchedule.length;
    let scheduleProgress = 0;
    if (scheduleTotal > 0) scheduleProgress = Math.round((scheduleCompleted / scheduleTotal) * 100);

    return (
        <motion.div variants={container} initial="hidden" animate="show" className="flex flex-col gap-8">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <motion.div variants={item}>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900">Overview</h1>
                    <p className="text-slate-500 text-base mt-1">Manage and monitor your blog's performance.</p>
                </motion.div>

                <motion.div variants={item}>
                    <button
                        className="btn btn-primary h-auto py-2.5 px-6 text-sm shadow-sm"
                        onClick={() => onSelectIdea({ title: '' })}
                    >
                        <Plus size={16} /> New post
                    </button>
                </motion.div>
            </header>

            {/* Automation Progress Tracker */}
            {config?.automationEnabled && displaySchedule.length > 0 && (
                <motion.section variants={item} className="bg-gradient-to-br from-red-600 to-red-800 rounded-3xl p-6 text-white shadow-md relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 blur-[80px] -mr-16 -mt-16 rounded-full" />

                    <div className="relative z-10">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
                            <div>
                                <div className="flex items-center gap-2 mb-2 bg-white/10 w-max px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest text-white backdrop-blur-sm">
                                    <Zap size={14} className="text-amber-300" /> Daily Automation
                                </div>
                                <h2 className="text-2xl font-bold text-white">Today's Schedule</h2>
                            </div>
                            <div className="flex flex-col md:items-end">
                                <span className="text-3xl font-black text-white">{scheduleProgress}%</span>
                                <span className="text-white opacity-80 text-sm">{scheduleCompleted} of {scheduleTotal} articles published</span>
                            </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full h-3 bg-black/20 rounded-full overflow-hidden mb-8 backdrop-blur-sm">
                            <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${scheduleProgress}%` }}
                                transition={{ duration: 1, delay: 0.2 }}
                                className="h-full bg-gradient-to-r from-red-300 to-white relative"
                            >
                                <div className="absolute top-0 right-0 bottom-0 left-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI4IiBoZWlnaHQ9IjgiPgo8cmVjdCB3aWR0aD0iOCIgaGVpZ2h0PSI4IiBmaWxsPSIjZmZmIiBmaWxsLW9wYWNpdHk9IjAuMSIvPgo8L3N2Zz4=')] opacity-30 mix-blend-overlay"></div>
                            </motion.div>
                        </div>

                        {/* Schedule List */}
                        <div className="grid grid-cols-1 lg:grid-cols-5 gap-3">
                            {displaySchedule.map((item, idx) => {
                                const isDone = item.status === 'completed';
                                const isDoing = item.status === 'doing';
                                const isFailed = item.status === 'failed';
                                const time = new Date(item.scheduledTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

                                let cardStyle = "bg-white/10 border-white/5 text-red-100";
                                let icon = <Circle size={18} className="text-red-300/50" />;

                                if (isDone) {
                                    cardStyle = "bg-white border-red-500 text-red-900 shadow-md";
                                    icon = <CheckCircle2 size={18} className="text-red-600" />;
                                } else if (isDoing) {
                                    cardStyle = "bg-white border-white text-slate-900 shadow-xl scale-[1.02] z-10";
                                    icon = <RefreshCw size={18} className="text-red-600 animate-spin" />;
                                } else if (isFailed) {
                                    cardStyle = "bg-red-500/20 border-red-400/30 text-red-50";
                                    icon = <AlertCircle size={18} className="text-red-400" />;
                                }

                                return (
                                    <div key={item.id} className={`p-4 rounded-2xl border transition-all duration-300 flex flex-col justify-between h-full backdrop-blur-sm relative group ${cardStyle}`}>
                                        <div className="flex items-start justify-between mb-3">
                                            {icon}
                                            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDoing ? 'text-red-500' : 'opacity-70'}`}>
                                                {time}
                                            </span>
                                        </div>
                                        <p className={`text-xs font-semibold leading-relaxed line-clamp-3 ${isDoing ? 'text-slate-800' : ''}`} title={item.topic}>
                                            {item.topic}
                                        </p>

                                        {/* Status tooltip/indicator for errors or links */}
                                        {(isFailed || isDone) && (
                                            <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 bg-black/80 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                                                {isFailed ? "Failed to publish" : "Published successfully"}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </motion.section>
            )}

            <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {stats.map((stat, i) => (
                    <div key={i} className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-slate-300 transition-all shadow-sm">
                        <div className="flex items-center justify-between mb-4">
                            <div className={`p-2 rounded-lg bg-slate-50 border border-slate-100 text-slate-400`}>
                                {stat.icon}
                            </div>
                        </div>
                        <div>
                            <p className="text-slate-500 text-xs font-medium mb-1">{stat.label}</p>
                            <div className="text-2xl font-bold text-slate-900">{stat.value}</div>
                        </div>
                    </div>
                ))}
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <motion.section variants={item} className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h3 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                                <Clock className="text-slate-400 w-5 h-5" /> Recent posts
                            </h3>
                        </div>
                        <button
                            onClick={onViewAll}
                            className="text-primary text-sm font-medium hover:underline flex items-center gap-1 bg-transparent border-none cursor-pointer"
                        >
                            View all <ArrowUpRight size={14} />
                        </button>
                    </div>

                    <div className="space-y-2">
                        {data?.posts.slice(0, 5).map(post => (
                            <div
                                key={post.id}
                                onClick={() => onEditPost(post)}
                                className="group flex items-center justify-between p-4 bg-slate-50/50 hover:bg-white border border-transparent hover:border-slate-200 rounded-xl transition-all cursor-pointer"
                            >
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 bg-white border border-slate-200 rounded-lg flex items-center justify-center text-slate-400 group-hover:text-primary transition-colors shadow-sm">
                                        <FileText size={18} />
                                    </div>
                                    <div>
                                        <h4 className="font-semibold text-slate-900 text-sm line-clamp-1">{post.title.rendered}</h4>
                                        <p className="text-xs text-slate-500 mt-1">{new Date(post.date).toLocaleDateString()} · {post.status}</p>
                                    </div>
                                </div>
                                <ChevronRight size={16} className="text-slate-300 group-hover:text-slate-900 transition-colors" />
                            </div>
                        ))}
                    </div>
                </motion.section>

                <motion.section variants={item} className="flex flex-col gap-6">
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col items-center text-center">
                        <div className="w-14 h-14 bg-primary/5 rounded-2xl flex items-center justify-center mb-6">
                            <BarChart3 size={24} className="text-primary" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 mb-2">AI ideas</h3>
                        <p className="text-slate-500 text-sm mb-6 leading-relaxed">
                            Generate high-quality post ideas based on your audience and site content.
                        </p>
                        <button
                            className="btn btn-primary w-full py-2.5 h-auto text-sm shadow-sm"
                            onClick={() => onSelectIdea({ title: '' })}
                        >
                            Get suggestions
                        </button>
                    </div>

                    <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-md relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 blur-[60px] -mr-16 -mt-16 rounded-full group-hover:bg-primary/30 transition-all duration-700" />
                        <div className="relative z-10 flex flex-col gap-4">
                            <div className="flex items-center gap-3">
                                <Tags className="text-primary-400" size={20} />
                                <h4 className="font-bold text-sm">SEO automation</h4>
                            </div>
                            <p className="text-slate-400 text-xs leading-relaxed">
                                AI-powered tag suggestions are enabled and optimized for your current site data.
                            </p>
                            <div className="flex items-center justify-between mt-2">
                                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500">Service status</span>
                                <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400">Active</span>
                            </div>
                        </div>
                    </div>
                </motion.section>
            </div>
        </motion.div>
    );
}
