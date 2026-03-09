import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { FileText, Search, Clock, ArrowLeft, Loader2, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { useUserConfig } from '../context/UserConfigContext';

const API_BASE = 'http://localhost:5001/api';

export default function AllPosts({ onEditPost, onBack }) {
    const { config } = useUserConfig();
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        fetchAllPosts();
    }, []);

    const fetchAllPosts = async () => {
        if (!config?.wpUrl) return;
        setLoading(true);
        try {
            // Fetch any status so we get drafts too
            const resp = await axios.post(`${API_BASE}/wp/posts/all`, { ...config, status: 'any' });
            setPosts(resp.data);
            setError(null);
        } catch (err) {
            console.error(err);
            setError('Failed to fetch posts. Please check your connection.');
        } finally {
            setLoading(false);
        }
    };

    const filteredPosts = posts.filter(post => {
        const title = (post.title?.rendered || post.title || '').toLowerCase();
        return title.includes(searchTerm.toLowerCase());
    });

    return (
        <div className="flex flex-col gap-6 max-w-5xl mx-auto w-full animate-in">
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-2">
                <div className="flex items-center gap-4">
                    <button onClick={onBack} className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-500">
                        <ArrowLeft size={20} />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-slate-900">All Posts</h1>
                        <p className="text-slate-500 text-sm mt-1">Manage all your published and draft articles.</p>
                    </div>
                </div>

                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input
                        type="text"
                        placeholder="Search posts..."
                        className="input pl-10 py-2 text-sm w-full md:w-64"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
            </header>

            {error && (
                <div className="flex gap-3 p-4 bg-red-50 border border-red-100 rounded-xl text-red-600 text-sm font-medium">
                    <AlertCircle className="shrink-0 mt-0.5" size={18} />
                    {error}
                </div>
            )}

            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden min-h-[400px]">
                {loading ? (
                    <div className="flex flex-col items-center justify-center h-64 text-slate-400">
                        <Loader2 className="animate-spin mb-4" size={32} />
                        <p className="text-sm font-medium">Loading your posts...</p>
                    </div>
                ) : filteredPosts.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-64 text-center px-4">
                        <div className="w-16 h-16 bg-slate-50 text-slate-300 rounded-2xl flex items-center justify-center mb-4">
                            <FileText size={32} />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 mb-1">No posts found</h3>
                        <p className="text-slate-500 text-sm">
                            {searchTerm ? 'Try a different search term.' : 'You do not have any posts yet.'}
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {filteredPosts.map(post => {
                            const isDraft = post.status !== 'publish';
                            return (
                                <div
                                    key={post.id}
                                    onClick={() => onEditPost(post)}
                                    className="group flex flex-col sm:flex-row sm:items-center justify-between p-5 hover:bg-slate-50 transition-colors cursor-pointer gap-4"
                                >
                                    <div className="flex gap-4 flex-1 items-start sm:items-center">
                                        <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-primary/10 group-hover:text-primary transition-colors shrink-0">
                                            <FileText size={20} />
                                        </div>
                                        <div>
                                            <h4 className="font-semibold text-slate-900 group-hover:text-primary transition-colors line-clamp-1 mb-1">
                                                {post.title.rendered || 'Untitled'}
                                            </h4>
                                            <div className="flex items-center gap-3 text-xs text-slate-500 font-medium">
                                                <span className="flex items-center gap-1">
                                                    <Clock size={12} />
                                                    {new Date(post.date).toLocaleDateString()}
                                                </span>
                                                <span className={`px-2 py-0.5 rounded-md text-[10px] uppercase font-bold tracking-wider ${isDraft ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                                    {post.status}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <button className="btn btn-secondary py-1.5 px-4 h-auto text-xs shrink-0 self-start sm:self-center opacity-0 group-hover:opacity-100 transition-opacity">
                                        Edit post
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}
