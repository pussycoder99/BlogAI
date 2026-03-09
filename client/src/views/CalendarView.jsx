import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useUserConfig } from '../context/UserConfigContext';
import { useAuth } from '../context/AuthContext';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, ExternalLink, RefreshCw, AlertCircle, Zap, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const API_BASE = 'http://localhost:5001/api';

export default function CalendarView() {
    const { config: userConfig, getAutomationSchedule } = useUserConfig();
    const { user } = useAuth();
    const [posts, setPosts] = useState([]);
    const [schedule, setSchedule] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState(new Date());

    const fetchPosts = async () => {
        if (!userConfig?.wpUrl) {
            setError('Please configure your WordPress site in Settings.');
            setLoading(false);
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const resp = await axios.post(`${API_BASE}/wp/posts/all`, {
                config: userConfig,
                status: 'publish,future,draft'
            });
            setPosts(resp.data);

            if (user && user.$id) {
                const sched = await getAutomationSchedule(user.$id);
                setSchedule(sched || []);
            }
        } catch (err) {
            setError(err.response?.data?.error || err.message || 'Failed to fetch posts');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPosts();
    }, [userConfig]);

    const getDaysInMonth = (date) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);

        const days = [];
        const startingDay = firstDay.getDay();

        for (let i = 0; i < startingDay; i++) {
            const prevDate = new Date(year, month, -startingDay + i + 1);
            days.push({ date: prevDate, isCurrentMonth: false });
        }

        for (let i = 1; i <= lastDay.getDate(); i++) {
            days.push({ date: new Date(year, month, i), isCurrentMonth: true });
        }

        const remainingDays = 42 - days.length;
        for (let i = 1; i <= remainingDays; i++) {
            const nextDate = new Date(year, month + 1, i);
            days.push({ date: nextDate, isCurrentMonth: false });
        }

        return days;
    };

    const days = getDaysInMonth(currentDate);
    const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
    const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
    const today = new Date();

    const isToday = (date) => date.getDate() === today.getDate() && date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear();
    const isSelected = (date) => date.getDate() === selectedDate.getDate() && date.getMonth() === selectedDate.getMonth() && date.getFullYear() === selectedDate.getFullYear();

    const getItemsForDate = (date) => {
        const wpPosts = posts.filter(post => {
            const postDate = new Date(post.date);
            return postDate.getDate() === date.getDate() &&
                postDate.getMonth() === date.getMonth() &&
                postDate.getFullYear() === date.getFullYear();
        }).map(p => ({ ...p, _type: 'wp' }));

        const schedItems = schedule.filter(s => {
            if (s.status === 'completed') return false;
            const sDate = new Date(s.scheduledTime);
            return sDate.getDate() === date.getDate() &&
                sDate.getMonth() === date.getMonth() &&
                sDate.getFullYear() === date.getFullYear();
        }).map(s => ({ ...s, _type: 'schedule' }));

        return [...wpPosts, ...schedItems].sort((a, b) => {
            const dateA = a._type === 'wp' ? new Date(a.date) : new Date(a.scheduledTime);
            const dateB = b._type === 'wp' ? new Date(b.date) : new Date(b.scheduledTime);
            return dateA - dateB;
        });
    };

    const selectedDateItems = getItemsForDate(selectedDate);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Publishing Calendar & Agenda</h1>
                    <p className="text-slate-500 mt-1">Manage and view your scheduled WordPress posts.</p>
                </div>
                <button
                    onClick={fetchPosts}
                    disabled={loading}
                    className="btn btn-secondary py-2"
                >
                    <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                    Refresh
                </button>
            </div>

            {error && (
                <div className="p-4 bg-red-50 text-red-600 rounded-xl border border-red-100 flex items-center gap-2">
                    <AlertCircle size={18} />
                    {error}
                </div>
            )}

            <div className="flex flex-col lg:flex-row gap-6">
                {/* Left: Mini Calendar */}
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col w-full lg:w-[400px] shrink-0 h-max">
                    <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
                        <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
                            <CalendarIcon size={18} className="text-primary" />
                            {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
                        </h2>
                        <div className="flex gap-1">
                            <button onClick={prevMonth} className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-600 transition-colors">
                                <ChevronLeft size={18} />
                            </button>
                            <button onClick={() => { setCurrentDate(new Date()); setSelectedDate(new Date()); }} className="px-2 py-1 text-xs font-bold hover:bg-slate-200 rounded-lg text-slate-600 transition-colors">
                                TODAY
                            </button>
                            <button onClick={nextMonth} className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-600 transition-colors">
                                <ChevronRight size={18} />
                            </button>
                        </div>
                    </div>

                    <div className="p-4">
                        <div className="grid grid-cols-7 mb-2">
                            {weekDays.map(day => (
                                <div key={day} className="text-center text-[10px] font-bold text-slate-400 uppercase tracking-wider py-2">
                                    {day}
                                </div>
                            ))}
                        </div>
                        <div className="grid grid-cols-7 gap-y-2">
                            {days.map((dayObj, i) => {
                                const dateItems = getItemsForDate(dayObj.date);
                                const activeToday = isToday(dayObj.date);
                                const activeSelected = isSelected(dayObj.date);

                                const hasPublish = dateItems.some(item => item._type === 'wp' && item.status === 'publish');
                                const hasScheduledAI = dateItems.some(item => item._type === 'schedule' || (item._type === 'wp' && item.status === 'future'));

                                return (
                                    <button
                                        key={i}
                                        onClick={() => {
                                            setSelectedDate(dayObj.date);
                                            // Auto-pan month if selecting a date from prev/next month
                                            if (!dayObj.isCurrentMonth) {
                                                setCurrentDate(new Date(dayObj.date.getFullYear(), dayObj.date.getMonth(), 1));
                                            }
                                        }}
                                        className={`
                                            w-full aspect-square flex flex-col items-center justify-center rounded-xl transition-all relative border
                                            ${activeSelected ? 'bg-primary text-white border-primary shadow-md font-bold z-10 scale-105' : 'bg-transparent border-transparent hover:bg-slate-50 hover:border-slate-200'}
                                            ${!dayObj.isCurrentMonth && !activeSelected ? 'text-slate-300' : (!activeSelected ? 'text-slate-700' : '')}
                                        `}
                                    >
                                        <span className={`text-sm ${activeToday && !activeSelected ? 'text-primary font-bold' : ''}`}>
                                            {dayObj.date.getDate()}
                                        </span>

                                        <div className="flex gap-1 mt-1">
                                            {hasPublish && <div className={`w-1.5 h-1.5 rounded-full ${activeSelected ? 'bg-white' : 'bg-emerald-400'}`} />}
                                            {hasScheduledAI && <div className={`w-1.5 h-1.5 rounded-full ${activeSelected ? 'bg-white' : 'bg-amber-400'}`} />}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Right: Agenda View (List based) */}
                <div className="flex-1 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-[500px]">
                    <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                                <Clock className="text-slate-400" size={20} />
                                Timeline for {selectedDate.toLocaleString('default', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                            </h2>
                            <p className="text-sm text-slate-500 mt-1 ml-7">
                                {selectedDateItems.length} {selectedDateItems.length === 1 ? 'article scheduled' : 'articles scheduled'}
                            </p>
                        </div>
                    </div>

                    <div className="flex-1 p-6 overflow-y-auto bg-slate-50/30">
                        {loading && selectedDateItems.length === 0 ? (
                            <div className="flex items-center justify-center h-full text-slate-400 gap-2">
                                <RefreshCw className="animate-spin" size={20} /> Loading schedule...
                            </div>
                        ) : selectedDateItems.length === 0 ? (
                            <div className="flex flex-col items-center justify-center h-full text-slate-400">
                                <CalendarIcon size={64} className="mb-4 opacity-10 text-slate-900" />
                                <p className="text-lg font-medium text-slate-600">No content scheduled</p>
                                <p className="text-sm mt-1">There are no articles planned or published for this date.</p>
                            </div>
                        ) : (
                            <div className="space-y-4 max-w-3xl">
                                <AnimatePresence>
                                    {selectedDateItems.map((item, idx) => {

                                        // 1. If it's an AI Automation Schedule Item
                                        if (item._type === 'schedule') {
                                            const isFailed = item.status === 'failed';
                                            const isDoing = item.status === 'doing';

                                            return (
                                                <motion.div
                                                    initial={{ opacity: 0, y: 15 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    transition={{ delay: idx * 0.05 }}
                                                    key={`sched-${item.id}-${idx}`}
                                                    className={`p-5 rounded-2xl border flex gap-4 ${isDoing ? 'bg-white border-red-300 shadow-lg' : isFailed ? 'bg-red-50 border-red-200 text-red-900' : 'bg-white border-slate-200 shadow-sm'}`}
                                                >
                                                    <div className="flex flex-col items-center shrink-0 pt-1">
                                                        <div className="w-10 h-10 rounded-full flex items-center justify-center bg-red-50 text-red-500 mb-2">
                                                            {isDoing ? <RefreshCw size={18} className="animate-spin" /> : isFailed ? <AlertCircle size={18} /> : <Zap size={18} className="text-amber-500" />}
                                                        </div>
                                                        <span className="text-xs font-bold text-slate-400">
                                                            {new Date(item.scheduledTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </span>
                                                    </div>

                                                    <div className="flex-1">
                                                        <div className="flex items-center gap-2 mb-1.5">
                                                            <div className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${isDoing ? 'bg-red-100 text-red-700' : isFailed ? 'bg-red-200 text-red-800' : 'bg-amber-100 text-amber-700'}`}>
                                                                {isDoing ? 'Publishing via AI' : isFailed ? 'Failed' : 'AI Planned'}
                                                            </div>
                                                        </div>
                                                        <h3 className="text-lg font-bold text-slate-800 leading-snug mb-2">
                                                            {item.topic}
                                                        </h3>
                                                        <p className="text-sm text-slate-500">
                                                            {isFailed ? item.error || 'Failed to generate automatically.' : 'This topic is scheduled to be written and deployed automatically.'}
                                                        </p>
                                                    </div>
                                                </motion.div>
                                            );
                                        }

                                        // 2. If it's a regular WordPress Post
                                        const isFuture = item.status === 'future';
                                        const isDraft = item.status === 'draft';

                                        return (
                                            <motion.a
                                                initial={{ opacity: 0, y: 15 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{ delay: idx * 0.05 }}
                                                href={item.link}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                key={`wp-${item.id}`}
                                                className={`p-5 rounded-2xl border flex gap-4 items-start transition-all hover:shadow-md hover:-translate-y-0.5 cursor-pointer
                                                ${isFuture ? 'bg-blue-50/50 border-blue-100' : isDraft ? 'bg-slate-50 border-slate-200' : 'bg-white border-slate-200 shadow-sm'}`}
                                            >
                                                <div className="flex flex-col items-center shrink-0 pt-1">
                                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 ${isFuture ? 'bg-blue-100 text-blue-600' : isDraft ? 'bg-slate-200 text-slate-600' : 'bg-emerald-100 text-emerald-600'}`}>
                                                        {isFuture ? <Clock size={18} /> : <FileText size={18} />}
                                                    </div>
                                                    <span className="text-xs font-bold text-slate-400">
                                                        {new Date(item.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                </div>

                                                <div className="flex-1">
                                                    <div className="flex items-center gap-2 mb-1.5">
                                                        <div className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${isFuture ? 'bg-blue-100 text-blue-700' : isDraft ? 'bg-slate-200 text-slate-600' : 'bg-emerald-100 text-emerald-800'}`}>
                                                            {isFuture ? 'Scheduled in WP' : isDraft ? 'Draft' : 'Published'}
                                                        </div>
                                                    </div>
                                                    <h3 className="text-lg font-bold text-slate-800 leading-snug mb-2">
                                                        {item.title.rendered || item.title || '(No title explicitly given)'}
                                                    </h3>
                                                    <div className="flex items-center gap-1 mt-3 text-xs font-bold text-primary group-hover:text-primary-600">
                                                        Open in WordPress <ExternalLink size={14} className="ml-1" />
                                                    </div>
                                                </div>
                                            </motion.a>
                                        );
                                    })}
                                </AnimatePresence>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
