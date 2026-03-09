import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useUserConfig } from '../context/UserConfigContext';
import { Search, Link as LinkIcon, AlertCircle, RefreshCw, LogIn, CheckCircle2, LayoutDashboard, MousePointerClick, TrendingUp, Key, FileText } from 'lucide-react';
import { motion } from 'framer-motion';

const API_BASE = 'http://localhost:5001/api';

export default function SEOAnalytics() {
    const { user, userConfig, updateUserConfig } = useAuth();
    const { config } = useUserConfig();

    const [loading, setLoading] = useState(false);
    const [authLoading, setAuthLoading] = useState(false);
    const [error, setError] = useState(null);
    const [properties, setProperties] = useState([]);
    const [analytics, setAnalytics] = useState(null);

    // Initial check on load
    useEffect(() => {
        // If they just redirected back from Google, the URL might have ?success=true
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('success') === 'true') {
            window.history.replaceState({}, document.title, window.location.pathname);
        }

        if (userConfig?.gscTokens) {
            fetchProperties(JSON.parse(userConfig.gscTokens));
            if (userConfig?.gscProperty) {
                fetchAnalytics(JSON.parse(userConfig.gscTokens), userConfig.gscProperty);
            }
        }
    }, [userConfig]);

    const handleConnectGsc = async () => {
        setAuthLoading(true);
        setError(null);
        try {
            const resp = await axios.get(`${API_BASE}/gsc/auth-url?userId=${user.$id}`);
            window.location.href = resp.data.url;
        } catch (err) {
            setError('Failed to generate Google Auth URL. Ensure backend is configured with Client IDs.');
            setAuthLoading(false);
        }
    };

    const fetchProperties = async (tokens) => {
        setLoading(true);
        setError(null);
        try {
            const resp = await axios.post(`${API_BASE}/gsc/properties`, { tokens });
            setProperties(resp.data.sites || []);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to fetch GSC properties.');
        } finally {
            setLoading(false);
        }
    };

    const handleSelectProperty = async (e) => {
        const siteUrl = e.target.value;
        if (!siteUrl) return;

        setLoading(true);
        try {
            await updateUserConfig({ gscProperty: siteUrl });
            fetchAnalytics(JSON.parse(userConfig.gscTokens), siteUrl);
        } catch (err) {
            console.error('Failed to save property selection');
        } finally {
            setLoading(false);
        }
    };

    const fetchAnalytics = async (tokens, siteUrl) => {
        setLoading(true);
        setError(null);
        try {
            const resp = await axios.post(`${API_BASE}/gsc/analytics`, {
                tokens,
                siteUrl,
                days: 30
            });
            setAnalytics(resp.data);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to fetch SEO analytics data.');
        } finally {
            setLoading(false);
        }
    };

    const renderNotConnected = () => (
        <div className="flex flex-col items-center justify-center p-12 bg-white rounded-3xl border border-slate-200 shadow-sm text-center">
            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mb-6 shadow-sm border border-blue-100">
                <Search size={32} />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Connect Google Search Console</h2>
            <p className="text-slate-500 max-w-md mb-8">
                Link your Google account to unlock powerful SEO analytics. Track impressions, clicks, keyword rankings, and top pages directly inside your dashboard.
            </p>
            <button
                onClick={handleConnectGsc}
                disabled={authLoading}
                className="btn btn-primary px-6 py-3 text-lg flex items-center gap-3"
            >
                {authLoading ? <RefreshCw className="animate-spin" size={20} /> : <LogIn size={20} />}
                Sign in with Google
            </button>
        </div>
    );

    const renderConnectProperty = () => (
        <div className="flex flex-col p-8 bg-white rounded-3xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3 mb-6 pb-6 border-b border-slate-100">
                <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
                    <CheckCircle2 size={24} />
                </div>
                <div>
                    <h3 className="text-lg font-bold text-slate-900">Google Account Connected</h3>
                    <p className="text-sm text-slate-500">Select a verified property to analyze.</p>
                </div>
            </div>

            <div className="max-w-md">
                <label className="block text-sm font-medium text-slate-700 mb-2">Select Website Property</label>
                <select
                    className="input w-full"
                    value={userConfig?.gscProperty || ''}
                    onChange={handleSelectProperty}
                    disabled={loading}
                >
                    <option value="">-- Choose a property --</option>
                    {properties.map(p => (
                        <option key={p.siteUrl} value={p.siteUrl}>{p.siteUrl}</option>
                    ))}
                </select>
                {loading && <p className="text-sm text-slate-400 mt-2 flex items-center gap-2"><RefreshCw size={14} className="animate-spin" /> Fetching properties...</p>}
            </div>
        </div>
    );

    const renderDashboard = () => {
        if (!analytics) return null;

        const { totals, queries, pages } = analytics;

        const statCards = [
            { label: 'Total Clicks', value: totals.clicks.toLocaleString(), icon: <MousePointerClick size={24} />, color: 'text-blue-600', bg: 'bg-blue-50' },
            { label: 'Total Impressions', value: totals.impressions.toLocaleString(), icon: <Search size={24} />, color: 'text-purple-600', bg: 'bg-purple-50' },
            { label: 'Average CTR', value: `${totals.ctr.toFixed(2)}%`, icon: <TrendingUp size={24} />, color: 'text-emerald-600', bg: 'bg-emerald-50' },
            { label: 'Average Position', value: totals.position.toFixed(1), icon: <LayoutDashboard size={24} />, color: 'text-amber-600', bg: 'bg-amber-50' }
        ];

        return (
            <div className="space-y-6">
                <div className="flex items-center justify-between p-6 bg-white rounded-2xl shadow-sm border border-slate-200">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary/10 text-primary rounded-xl flex items-center justify-center">
                            <Search size={20} />
                        </div>
                        <div>
                            <h3 className="text-lg font-bold text-slate-900 leading-tight">Property Analytics</h3>
                            <a href={userConfig.gscProperty} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline flex items-center gap-1">
                                {userConfig.gscProperty} <LinkIcon size={12} />
                            </a>
                        </div>
                    </div>
                    <button
                        onClick={() => fetchAnalytics(JSON.parse(userConfig.gscTokens), userConfig.gscProperty)}
                        disabled={loading}
                        className="btn btn-secondary px-4 py-2 text-sm"
                    >
                        <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh Data
                    </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {statCards.map((card, idx) => (
                        <motion.div
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.1 }}
                            key={card.label}
                            className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col gap-4"
                        >
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${card.bg} ${card.color}`}>
                                {card.icon}
                            </div>
                            <div>
                                <p className="text-sm font-medium text-slate-500 mb-1">{card.label}</p>
                                <h4 className="text-2xl font-bold text-slate-900">{card.value}</h4>
                            </div>
                        </motion.div>
                    ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Top Queries */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col"
                    >
                        <div className="p-5 border-b border-slate-100 flex items-center gap-2 bg-slate-50">
                            <Key className="text-slate-400" size={18} />
                            <h3 className="font-bold text-slate-800">Top Search Queries</h3>
                        </div>
                        <div className="p-0 overflow-x-auto">
                            <table className="w-full text-left text-sm whitespace-nowrap">
                                <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 font-medium">
                                    <tr>
                                        <th className="px-5 py-3">Query</th>
                                        <th className="px-5 py-3 text-right">Clicks</th>
                                        <th className="px-5 py-3 text-right">Impressions</th>
                                        <th className="px-5 py-3 text-right">Position</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {queries.length > 0 ? queries.map((q, idx) => (
                                        <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors last:border-0">
                                            <td className="px-5 py-3 font-medium text-slate-700">{q.keys[0]}</td>
                                            <td className="px-5 py-3 text-right">{q.clicks}</td>
                                            <td className="px-5 py-3 text-right">{q.impressions}</td>
                                            <td className="px-5 py-3 text-right">{q.position.toFixed(1)}</td>
                                        </tr>
                                    )) : (
                                        <tr><td colSpan="4" className="p-8 text-center text-slate-400">No search queries found.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </motion.div>

                    {/* Top Pages */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.1 }}
                        className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col"
                    >
                        <div className="p-5 border-b border-slate-100 flex items-center gap-2 bg-slate-50">
                            <FileText className="text-slate-400" size={18} />
                            <h3 className="font-bold text-slate-800">Top Ranking Pages</h3>
                        </div>
                        <div className="p-0 overflow-x-auto">
                            <table className="w-full text-left text-sm whitespace-nowrap">
                                <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 font-medium">
                                    <tr>
                                        <th className="px-5 py-3">Page Path</th>
                                        <th className="px-5 py-3 text-right">Clicks</th>
                                        <th className="px-5 py-3 text-right">Views</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pages.length > 0 ? pages.map((p, idx) => {
                                        // Try to extract just the path instead of full URL for cleaner display
                                        let pagePath = p.keys[0];
                                        try { const u = new URL(pagePath); pagePath = u.pathname; } catch (e) { }

                                        return (
                                            <tr key={idx} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors last:border-0">
                                                <td className="px-5 py-3 font-medium text-slate-700 hover:text-primary max-w-[200px] truncate" title={p.keys[0]}>
                                                    <a href={p.keys[0]} target="_blank" rel="noopener noreferrer">{pagePath}</a>
                                                </td>
                                                <td className="px-5 py-3 text-right">{p.clicks}</td>
                                                <td className="px-5 py-3 text-right">{p.impressions}</td>
                                            </tr>
                                        )
                                    }) : (
                                        <tr><td colSpan="3" className="p-8 text-center text-slate-400">No ranking pages found.</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </motion.div>
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-6 h-full flex flex-col">
            <header>
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">SEO Analytics</h1>
                <p className="text-slate-500 mt-1">Track your search performance directly from Google Search Console.</p>
            </header>

            {error && (
                <div className="p-4 bg-red-50 text-red-600 rounded-xl border border-red-100 flex items-start gap-3">
                    <AlertCircle className="shrink-0 mt-0.5" size={20} />
                    <p className="text-sm font-medium">{error}</p>
                </div>
            )}

            <div className="flex-1">
                {userConfig?.gscTokens ? (
                    userConfig?.gscProperty && analytics ? (
                        renderDashboard()
                    ) : (
                        renderConnectProperty()
                    )
                ) : (
                    renderNotConnected()
                )}
            </div>
        </div>
    );
}
