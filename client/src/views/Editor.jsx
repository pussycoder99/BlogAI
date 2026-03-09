import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
    Send, Save, Globe, Feather, Target, Type, Sparkles, AlertCircle,
    PenLine, BookOpen, Tag, CheckCircle2, Circle, Plus, X,
    Link2, ExternalLink, Wand2, Trash2, ChevronRight, Hash,
    Info, Search, Loader2, FileCode, Eye, PenTool, Layout,
    Maximize2, Minimize2, Copy, Check, Settings2, Calendar
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUserConfig } from '../context/UserConfigContext';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';

const API_BASE = 'http://localhost:5001/api';

export default function Editor({ idea, editingPost, onPublish }) {
    const { config: userConfig, isConfigured } = useUserConfig();
    const [config, setConfig] = useState({
        language: 'English',
        tone: 'Professional',
        audience: '',
        length: 'Medium',
        keyword: ''
    });

    const [customTopic, setCustomTopic] = useState('');
    const [post, setPost] = useState(null);
    const [loading, setLoading] = useState(false);
    const [publishing, setPublishing] = useState(false);
    const [error, setError] = useState(null);
    const [fullScreen, setFullScreen] = useState(false);
    const [copied, setCopied] = useState(false);
    const [scheduledDate, setScheduledDate] = useState('');

    // Linking States
    const [keywordLinks, setKeywordLinks] = useState([]);
    const [newKeyword, setNewKeyword] = useState('');
    const [newLinkUrl, setNewLinkUrl] = useState('');
    const [suggestedInternalLinks, setSuggestedInternalLinks] = useState([]);
    const [loadingLinks, setLoadingLinks] = useState(false);

    // Metadata States
    const [categories, setCategories] = useState([]);
    const [tags, setTags] = useState([]);
    const [selectedCategories, setSelectedCategories] = useState([]);
    const [selectedTags, setSelectedTags] = useState([]);
    const [featuredImage, setFeaturedImage] = useState(null);
    const [uploadingImage, setUploadingImage] = useState(false);

    useEffect(() => {
        if (isConfigured && userConfig?.wpUrl) {
            fetchMetadata();
        }
    }, [isConfigured, userConfig]);

    const fetchMetadata = async () => {
        if (!userConfig || !userConfig.wpUrl) return;
        try {
            const [catResp, tagResp] = await Promise.all([
                axios.post(`${API_BASE}/wp/categories`, userConfig),
                axios.post(`${API_BASE}/wp/tags`, userConfig)
            ]);
            setCategories(catResp.data);
            setTags(tagResp.data);
        } catch (err) {
            console.error('Failed to fetch metadata', err);
        }
    };

    useEffect(() => {
        if (editingPost && isConfigured && userConfig?.wpUrl) {
            loadPostToEdit();
        } else if (!idea) {
            setCustomTopic('');
            setPost(null);
        } else {
            if (idea.focusKeyword) {
                setConfig(prev => ({ ...prev, keyword: idea.focusKeyword }));
            }
        }
    }, [idea, editingPost, isConfigured, userConfig]);

    const loadPostToEdit = async () => {
        setLoading(true);
        setError(null);
        try {
            const resp = await axios.post(`${API_BASE}/wp/posts/${editingPost.id}`, userConfig);
            const postData = resp.data;

            setPost({
                id: postData.id,
                title: postData.title?.rendered || postData.title,
                content: postData.content?.rendered || postData.content,
                metaDescription: (postData.excerpt?.rendered || '').replace(/<[^>]*>?/gm, '').substring(0, 160),
                slug: postData.slug,
                excerpt: (postData.excerpt?.rendered || '').replace(/<[^>]*>?/gm, ''),
                focusKeyword: '', // Will attempt to extract or let user fill
                seoScore: 85
            });

            setSelectedCategories(postData.categories || []);
            setSelectedTags(postData.tags || []);

            if (postData._embedded && postData._embedded['wp:featuredmedia']) {
                const media = postData._embedded['wp:featuredmedia'][0];
                setFeaturedImage({ id: media.id, url: media.source_url });
            }
        } catch (err) {
            console.error('Failed to load post', err);
            setError('Failed to load post for editing.');
        } finally {
            setLoading(false);
        }
    };

    const addKeywordLink = (kw, url) => {
        const k = kw || newKeyword;
        const u = url || newLinkUrl;
        if (k.trim() && u.trim()) {
            setKeywordLinks([...keywordLinks, { keyword: k.trim(), url: u.trim() }]);
            if (!kw) setNewKeyword('');
            if (!url) setNewLinkUrl('');
        }
    };

    const removeKeywordLink = (index) => {
        setKeywordLinks(keywordLinks.filter((_, i) => i !== index));
    };

    const fetchSuggestedLinks = async () => {
        const topic = idea?.title || customTopic;
        if (!topic) return;
        if (!userConfig?.wpUrl) {
            setError('Please configure your WordPress site in Settings.');
            return;
        }
        setLoadingLinks(true);
        try {
            const resp = await axios.post(`${API_BASE}/ai/suggest-internal-links`, { topic, config: userConfig });
            setSuggestedInternalLinks(resp.data.suggestions || []);
        } catch (err) {
            console.error('Failed to fetch internal links', err);
        } finally {
            setLoadingLinks(false);
        }
    };

    const applyLinksToContent = (content) => {
        let linkedContent = content;
        keywordLinks.forEach(({ keyword, url }) => {
            const regex = new RegExp(`\\b(${keyword})\\b`, 'gi');
            linkedContent = linkedContent.replace(regex, (match) => {
                if (match.includes('<a href=')) return match;
                return `<a href="${url}" class="text-primary font-semibold hover:underline">${match}</a>`;
            });
        });
        return linkedContent;
    };

    const generateContent = async () => {
        if (!userConfig?.wpUrl) {
            setError('Please configure your WordPress site in Settings.');
            return;
        }
        setLoading(true);
        setError(null);
        setPost(null);
        try {
            const activeIdea = idea || { title: customTopic, focusKeyword: config.keyword };
            if (!activeIdea.title?.trim()) {
                setError('Provide a topic or select an idea.');
                setLoading(false);
                return;
            }

            const contextResp = await axios.post(`${API_BASE}/wp/activity`, userConfig);
            const context = contextResp.data.posts?.slice(0, 10).map(p => ({ title: p.title?.rendered || p.title })) || [];

            const resp = await axios.post(`${API_BASE}/ai/generate-content`, {
                idea: activeIdea,
                config: { ...config, ...userConfig },
                activityContext: context,
                links: {
                    outbound: keywordLinks.filter(l => l.url.startsWith('http') && !l.url.includes(window.location.hostname)),
                    internal: keywordLinks.filter(l => !l.url.startsWith('http') || l.url.includes(window.location.hostname))
                }
            });

            let contentData = resp.data;
            if (!contentData) {
                throw new Error('AI failed to generate structural content. Please try again.');
            }
            if (keywordLinks.length > 0 && contentData.content) {
                contentData.content = applyLinksToContent(contentData.content);
            }

            setPost(contentData);
        } catch (err) {
            setError(err.response?.data?.error || err.message || 'Generation failed.');
        } finally {
            setLoading(false);
        }
    };

    const publishToWp = async (status) => {
        if (!userConfig?.wpUrl) {
            setError('Please configure your WordPress site in Settings.');
            return;
        }
        setPublishing(true);
        try {
            await axios.post(`${API_BASE}/wp/publish`, {
                ...post,
                status,
                categories: selectedCategories,
                tags: selectedTags,
                featured_media: featuredImage?.id,
                id: post?.id, // Pass ID if it exists (for updates)
                date: scheduledDate ? new Date(scheduledDate).toISOString() : undefined,
                config: userConfig
            });
            alert(`Saved as ${status}.`);
            onPublish();
        } catch (err) {
            setError(err.response?.data?.error || err.message);
        } finally {
            setPublishing(false);
        }
    };

    const handleImageUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        if (!userConfig?.wpUrl) {
            setError('Please configure your WordPress site in Settings.');
            return;
        }

        setUploadingImage(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const resp = await axios.post(`${API_BASE}/wp/media`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
                params: { config: userConfig }
            });
            setFeaturedImage({ id: resp.data.mediaId, url: resp.data.sourceUrl });
        } catch (err) {
            setError('Failed to upload image');
            console.error(err);
        } finally {
            setUploadingImage(false);
        }
    };

    const applySuggestedCategory = async (catName) => {
        const existing = categories.find(c => c.name.toLowerCase() === catName.toLowerCase());
        if (existing) {
            if (!selectedCategories.includes(existing.id)) {
                setSelectedCategories([...selectedCategories, existing.id]);
            }
        } else {
            if (!userConfig?.wpUrl) {
                setError('Please configure your WordPress site in Settings.');
                return;
            }
            try {
                const resp = await axios.post(`${API_BASE}/wp/categories`, { name: catName, config: userConfig });
                setCategories([...categories, resp.data]);
                setSelectedCategories([...selectedCategories, resp.data.id]);
            } catch (err) { console.error(err); }
        }
    };

    const applySuggestedTag = async (tagName) => {
        const existing = tags.find(t => t.name.toLowerCase() === tagName.toLowerCase());
        if (existing) {
            if (!selectedTags.includes(existing.id)) {
                setSelectedTags([...selectedTags, existing.id]);
            }
        } else {
            if (!userConfig?.wpUrl) {
                setError('Please configure your WordPress site in Settings.');
                return;
            }
            try {
                const resp = await axios.post(`${API_BASE}/wp/tags`, { name: tagName, config: userConfig });
                setTags([...tags, resp.data]);
                setSelectedTags([...selectedTags, resp.data.id]);
            } catch (err) { console.error(err); }
        }
    };

    return (
        <div className="flex flex-col gap-8 max-w-5xl mx-auto">
            {!post ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Left: Configuration */}
                    <div className="lg:col-span-4 space-y-6">
                        <section className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm">
                            <h2 className="text-xl font-bold text-slate-900 mb-6">Configuration</h2>
                            <div className="space-y-4">
                                <div className="space-y-1.5 hover-target">
                                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                        <Globe size={12} /> Language
                                    </label>
                                    <select
                                        className="input text-sm py-2 h-auto"
                                        value={config.language}
                                        onChange={e => setConfig({ ...config, language: e.target.value })}
                                    >
                                        <option>English</option>
                                        <option>Bengali</option>
                                        <option>Spanish</option>
                                        <option>French</option>
                                        <option>German</option>
                                    </select>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                        <PenTool size={12} /> Tone
                                    </label>
                                    <select
                                        className="input text-sm py-2 h-auto"
                                        value={config.tone}
                                        onChange={e => setConfig({ ...config, tone: e.target.value })}
                                    >
                                        <option>Professional</option>
                                        <option>Conversational</option>
                                        <option>Humorous</option>
                                        <option>Direct</option>
                                        <option>Inspirational</option>
                                    </select>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                        <Maximize2 size={12} /> Length
                                    </label>
                                    <div className="grid grid-cols-3 gap-2">
                                        {['Short', 'Medium', 'Long'].map(l => (
                                            <button
                                                key={l}
                                                onClick={() => setConfig({ ...config, length: l })}
                                                className={`py-1.5 text-xs rounded-lg font-medium border transition-all ${config.length === l ? 'bg-primary/5 border-primary/20 text-primary' : 'bg-slate-50 border-slate-100 text-slate-500 hover:bg-white hover:border-slate-200'}`}
                                            >
                                                {l}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                                        <Target size={12} /> Target audience
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g. tech entrepreneurs"
                                        className="input text-sm py-2 h-auto"
                                        value={config.audience}
                                        onChange={e => setConfig({ ...config, audience: e.target.value })}
                                    />
                                </div>
                            </div>
                        </section>

                        <section className="bg-slate-900 rounded-2xl p-6 text-white shadow-md">
                            <h3 className="text-sm font-bold uppercase tracking-widest text-primary-400 mb-4">SEO Setup</h3>
                            <div className="space-y-4">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-2">
                                        <Hash size={12} /> Focus keyword
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g. crypto marketing"
                                        className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-600 focus:outline-none focus:border-primary/50 transition-all font-medium"
                                        value={config.keyword}
                                        onChange={e => setConfig({ ...config, keyword: e.target.value })}
                                    />
                                </div>
                                <div className="p-3 bg-white/5 rounded-xl border border-white/5">
                                    <div className="flex items-center gap-2 text-[10px] text-slate-400 font-bold uppercase mb-1">
                                        <Info size={12} className="text-primary" /> Advice
                                    </div>
                                    <p className="text-xs text-slate-400 leading-relaxed">
                                        AI will optimize the structure around this keyword for search intent.
                                    </p>
                                </div>
                            </div>
                        </section>
                    </div>

                    {/* Right: Topic & Generation */}
                    <div className="lg:col-span-8 space-y-6">
                        <section className="bg-white border border-slate-200 p-8 rounded-2xl shadow-sm">
                            <div className="flex items-center gap-4 mb-8">
                                <div className="w-12 h-12 bg-primary/5 rounded-xl flex items-center justify-center text-primary">
                                    <PenLine size={24} />
                                </div>
                                <div>
                                    <h2 className="text-2xl font-bold text-slate-900">{post?.id ? 'Edit post' : 'Content topic'}</h2>
                                    <p className="text-sm text-slate-500">Provide the central idea for your post.</p>
                                </div>
                            </div>

                            <div className="space-y-6">
                                <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 flex items-start gap-4">
                                    <BookOpen className="text-slate-400 mt-1 shrink-0" size={20} />
                                    <div className="flex-1">
                                        <p className="text-[10px] uppercase font-bold text-slate-400 tracking-widest mb-1.5">Context</p>
                                        <h3 className="text-lg font-semibold text-slate-700 leading-tight italic">
                                            {post?.id ? `"${post.title}"` : (idea ? `"${idea.title}"` : 'Enter a custom topic below to start.')}
                                        </h3>
                                    </div>
                                </div>

                                {!idea && !post?.id && (
                                    <div className="space-y-2">
                                        <label className="text-sm font-semibold text-slate-700">Topic detail</label>
                                        <textarea
                                            className="input min-h-[120px] text-base py-4 leading-relaxed transition-all"
                                            placeholder="What do you want to write about?"
                                            value={customTopic}
                                            onChange={e => setCustomTopic(e.target.value)}
                                        />
                                    </div>
                                )}

                                <div className="border-t border-slate-100 pt-6">
                                    <h3 className="text-sm font-semibold text-slate-900 mb-4 flex items-center gap-2">
                                        <Link2 size={16} className="text-slate-400" /> Custom links
                                    </h3>
                                    <div className="flex flex-col md:flex-row gap-3 mb-4">
                                        <input
                                            type="text"
                                            placeholder="Keyword"
                                            className="input text-sm py-2 h-auto flex-1"
                                            value={newKeyword}
                                            onChange={e => setNewKeyword(e.target.value)}
                                        />
                                        <input
                                            type="text"
                                            placeholder="URL"
                                            className="input text-sm py-2 h-auto flex-2"
                                            value={newLinkUrl}
                                            onChange={e => setNewLinkUrl(e.target.value)}
                                        />
                                        <button onClick={() => addKeywordLink()} className="btn btn-secondary px-4 h-auto py-2 group">
                                            <Plus size={16} className="group-hover:rotate-90 transition-transform" />
                                        </button>
                                    </div>

                                    {keywordLinks.length > 0 && (
                                        <div className="flex flex-wrap gap-2 mb-4">
                                            {keywordLinks.map((link, idx) => (
                                                <div key={idx} className="flex items-center gap-2 pl-3 pr-1 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600">
                                                    {link.keyword}
                                                    <button onClick={() => removeKeywordLink(idx)} className="p-1 hover:text-red-500">
                                                        <X size={14} />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    <button
                                        onClick={fetchSuggestedLinks}
                                        disabled={loadingLinks || (!idea && !customTopic)}
                                        className="text-xs font-bold text-primary flex items-center gap-2 hover:underline disabled:opacity-50"
                                    >
                                        {loadingLinks ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                                        Identify site internal links
                                    </button>

                                    {suggestedInternalLinks.length > 0 && (
                                        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-2">
                                            {suggestedInternalLinks.map((link, i) => (
                                                <button
                                                    key={i}
                                                    onClick={() => addKeywordLink(link.keyword, link.url)}
                                                    className="text-left p-3 border border-slate-100 rounded-xl hover:border-primary/30 hover:bg-primary/5 transition-all text-xs"
                                                >
                                                    <span className="font-bold block mb-1 text-slate-700">{link.keyword}</span>
                                                    <span className="text-[10px] text-slate-400 truncate block">{link.title}</span>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>

                                {error && (
                                    <div className="flex gap-3 p-4 bg-red-50 border border-red-100 rounded-xl text-red-600 text-sm font-medium">
                                        <AlertCircle className="shrink-0 mt-0.5" size={18} />
                                        {error}
                                    </div>
                                )}

                                <button
                                    className="btn btn-primary w-full h-auto py-4 text-lg shadow-sm"
                                    onClick={generateContent}
                                    disabled={loading}
                                >
                                    {loading ? (
                                        <div className="flex items-center gap-3">
                                            <Loader2 className="animate-spin" size={24} />
                                            <span>Building your post...</span>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-3">
                                            <Wand2 size={24} />
                                            <span>{post?.id ? 'Regenerate content' : 'Create post'}</span>
                                        </div>
                                    )}
                                </button>
                            </div>
                        </section>
                    </div>
                </div>
            ) : (
                <div className="space-y-8 animate-in mt-4">
                    {/* Toolbar */}
                    <div className="flex items-center justify-between gap-4 p-4 bg-white border border-slate-200 rounded-2xl shadow-sm sticky top-0 md:top-6 z-40 backdrop-blur-md bg-white/90">
                        <div className="flex items-center gap-2 p-1">
                            {/* Actions moved to right side */}
                        </div>

                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => { setPost(null); setError(null); }}
                                className="btn btn-secondary py-1.5 text-xs h-auto"
                            >
                                <X size={14} /> Discard
                            </button>
                            <div className="w-px h-6 bg-slate-100 mx-1" />
                            <button
                                onClick={() => publishToWp('draft')}
                                disabled={publishing}
                                className="btn btn-secondary py-1.5 text-xs h-auto border-emerald-100 text-emerald-600 hover:bg-emerald-50"
                            >
                                {publishing ? <Loader2 className="animate-spin" size={14} /> : <><Save size={14} /> Save draft</>}
                            </button>
                            <div className="flex items-center gap-2 ml-2">
                                <label className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                                    <Calendar size={12} /> Schedule
                                </label>
                                <input
                                    type="datetime-local"
                                    className="input text-xs py-1 h-auto"
                                    value={scheduledDate}
                                    onChange={e => setScheduledDate(e.target.value)}
                                />
                            </div>
                            <button
                                onClick={() => publishToWp('publish')}
                                disabled={publishing}
                                className="btn btn-primary py-1.5 text-xs h-auto"
                            >
                                {publishing ? <Loader2 className="animate-spin" size={14} /> : <><Globe size={14} /> Publish</>}
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                        {/* Main Editor/Viewer */}
                        <div className="lg:col-span-8 space-y-6">
                            <div className={`bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden ${fullScreen ? 'fixed inset-4 z-[100] m-0 overflow-y-auto bg-white p-10 max-w-none' : ''}`}>
                                <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                                    <div className="flex items-center gap-2">
                                        <div className="flex gap-1">
                                            <div className="w-2.5 h-2.5 rounded-full bg-red-400/20" />
                                            <div className="w-2.5 h-2.5 rounded-full bg-amber-400/20" />
                                            <div className="w-2.5 h-2.5 rounded-full bg-emerald-400/20" />
                                        </div>
                                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-2">Post Editor</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => {
                                                navigator.clipboard.writeText(post.content);
                                                setCopied(true);
                                                setTimeout(() => setCopied(false), 2000);
                                            }}
                                            className="p-2 text-slate-400 hover:text-slate-900 transition-colors"
                                            title="Copy content"
                                        >
                                            {copied ? <Check size={18} className="text-emerald-500" /> : <Copy size={18} />}
                                        </button>
                                        <button
                                            onClick={() => setFullScreen(!fullScreen)}
                                            className="p-2 text-slate-400 hover:text-slate-900 transition-colors"
                                        >
                                            {fullScreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                                        </button>
                                    </div>
                                </div>

                                <div className="p-8 lg:p-12 relative flex flex-col">
                                    <h1 className="text-4xl font-bold text-slate-900 mb-8 leading-tight">{post.title}</h1>
                                    <div className="prose max-w-none w-full">
                                        <style dangerouslySetInnerHTML={{
                                            __html: `
                                            .ql-editor {
                                                min-height: 500px;
                                                font-size: 16px;
                                                line-height: 1.8;
                                                color: #334155;
                                            }
                                            .ql-toolbar.ql-snow {
                                                border-radius: 0.5rem 0.5rem 0 0;
                                                border-color: #e2e8f0;
                                                background: #f8fafc;
                                            }
                                            .ql-container.ql-snow {
                                                border-radius: 0 0 0.5rem 0.5rem;
                                                border-color: #e2e8f0;
                                            }
                                        `}} />
                                        <ReactQuill
                                            theme="snow"
                                            value={post.content}
                                            onChange={content => setPost({ ...post, content })}
                                            modules={{
                                                toolbar: [
                                                    [{ 'header': [2, 3, 4, false] }],
                                                    ['bold', 'italic', 'underline', 'strike'],
                                                    [{ 'color': [] }, { 'background': [] }],
                                                    [{ 'list': 'ordered' }, { 'list': 'bullet' }],
                                                    ['link', 'image', 'video'],
                                                    ['clean']
                                                ],
                                                clipboard: { matchVisual: false }
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Sidebar: Details & Metadata */}
                        <div className="lg:col-span-4 space-y-6">
                            {/* SEO Status */}
                            <section className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm">
                                <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2 uppercase tracking-wider">
                                    <Target size={16} className="text-primary" /> SEO Analysis
                                </h3>
                                <div className="space-y-3">
                                    <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-xs font-semibold text-slate-500">Post score</span>
                                            <span className="text-sm font-bold text-slate-900">{post.seoScore || 85}%</span>
                                        </div>
                                        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden shadow-inner">
                                            <motion.div
                                                initial={{ width: 0 }}
                                                animate={{ width: `${post.seoScore || 85}%` }}
                                                className="h-full bg-primary"
                                            />
                                        </div>
                                    </div>

                                    {post.seoChecklist?.map((item, i) => (
                                        <div key={i} className="flex items-start gap-3 p-2">
                                            {item.passed ? <CheckCircle2 size={14} className="text-emerald-500 mt-0.5" /> : <Circle size={14} className="text-slate-200 mt-0.5" />}
                                            <span className={`text-xs font-medium ${item.passed ? 'text-slate-600' : 'text-slate-400 line-through decoration-slate-300'}`}>{item.label}</span>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            {/* Site Metadata */}
                            <section className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm">
                                <h3 className="text-sm font-bold text-slate-900 mb-6 flex items-center gap-2 uppercase tracking-wider">
                                    <Settings2 size={16} className="text-slate-400" /> Post details
                                </h3>

                                <div className="space-y-6">
                                    {/* Featured Image */}
                                    <div className="space-y-2.5">
                                        <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Featured image</label>
                                        <div className="relative aspect-video bg-slate-50 rounded-xl border border-dashed border-slate-200 flex items-center justify-center overflow-hidden group">
                                            {uploadingImage ? (
                                                <Loader2 className="animate-spin text-primary" size={24} />
                                            ) : featuredImage ? (
                                                <>
                                                    <img src={featuredImage.url} alt="Featured" className="w-full h-full object-cover" />
                                                    <button
                                                        onClick={() => setFeaturedImage(null)}
                                                        className="absolute top-2 right-2 p-1.5 bg-slate-900/80 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                                                    >
                                                        <X size={14} />
                                                    </button>
                                                </>
                                            ) : (
                                                <div className="flex flex-col items-center gap-2">
                                                    <Plus size={20} className="text-slate-300" />
                                                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Upload photo</span>
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        className="absolute inset-0 opacity-0 cursor-pointer"
                                                        onChange={handleImageUpload}
                                                    />
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Categories */}
                                    <div className="space-y-2.5">
                                        <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Categories</label>
                                        <div className="flex flex-wrap gap-1.5">
                                            {categories.map(cat => (
                                                <button
                                                    key={cat.id}
                                                    onClick={() => {
                                                        setSelectedCategories(prev =>
                                                            prev.includes(cat.id) ? prev.filter(id => id !== cat.id) : [...prev, cat.id]
                                                        );
                                                    }}
                                                    className={`px-3 py-1 text-[10px] font-bold uppercase border rounded-lg transition-all ${selectedCategories.includes(cat.id) ? 'bg-primary border-primary text-white shadow-sm' : 'bg-slate-50 border-slate-100 text-slate-500 hover:border-slate-200'}`}
                                                >
                                                    {cat.name}
                                                </button>
                                            ))}
                                        </div>
                                        {post.suggestedCategories?.length > 0 && (
                                            <div className="mt-4 p-3 bg-primary/5 rounded-xl border border-primary/10">
                                                <p className="text-[10px] uppercase font-bold text-primary mb-2 flex items-center gap-2">
                                                    <Sparkles size={10} /> AI suggestion
                                                </p>
                                                <div className="flex flex-wrap gap-1.5">
                                                    {post.suggestedCategories.map(cat => (
                                                        <button
                                                            key={cat}
                                                            onClick={() => applySuggestedCategory(cat)}
                                                            className="text-xs font-medium text-slate-600 hover:text-primary transition-colors bg-white/50 px-2 py-0.5 rounded border border-transparent hover:border-primary/20"
                                                        >
                                                            + {cat}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Tags */}
                                    <div className="space-y-2.5">
                                        <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">Tags</label>
                                        <div className="flex flex-wrap gap-1.5">
                                            {tags.map(tag => (
                                                <button
                                                    key={tag.id}
                                                    onClick={() => {
                                                        setSelectedTags(prev =>
                                                            prev.includes(tag.id) ? prev.filter(id => id !== tag.id) : [...prev, tag.id]
                                                        );
                                                    }}
                                                    className={`px-3 py-1 text-[10px] font-bold uppercase border rounded-full transition-all ${selectedTags.includes(tag.id) ? 'bg-slate-900 border-slate-900 text-white shadow-sm' : 'bg-slate-50 border-slate-100 text-slate-500 hover:border-slate-200'}`}
                                                >
                                                    {tag.name}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </section>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}


