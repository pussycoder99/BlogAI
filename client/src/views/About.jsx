import React from 'react';
import {
    Cpu,
    Globe,
    Lightbulb,
    FileEdit,
    Link as LinkIcon,
    Calendar,
    Settings,
    CheckCircle2
} from 'lucide-react';
import { motion } from 'framer-motion';

export default function About() {
    const features = [
        {
            title: "Multi-Model AI Engine",
            description: "BlogAI is powered by a flexible AI engine. You can choose to generate content using Google Gemini, OpenRouter, or DeepSeek. Our tightly engineered prompts guarantee zero markdown and strictly valid, highly optimized HTML outputs.",
            icon: <Cpu className="text-indigo-500" size={24} />,
            bg: "bg-indigo-50",
            border: "border-indigo-100"
        },
        {
            title: "Direct WordPress Integration",
            description: "No more copying and pasting. Connect your WordPress site securely using Application Passwords. Once your content is ready, publish it as a draft or live post directly to your site with a single click.",
            icon: <Globe className="text-emerald-500" size={24} />,
            bg: "bg-emerald-50",
            border: "border-emerald-100"
        },
        {
            title: "Intelligent Ideation",
            description: "Never run out of topics. The Ideation tool uses your site's previous post history (via WordPress API) to suggest fresh, relevant, non-duplicate content ideas complete with focus keywords and SEO titles.",
            icon: <Lightbulb className="text-amber-500" size={24} />,
            bg: "bg-amber-50",
            border: "border-amber-100"
        },
        {
            title: "Advanced SEO Editor",
            description: "Our rich text editor lets you tweak AI-generated content before publishing. It includes built-in internal and outbound linking modules, allowing you to highlight text and dynamically inject contextual anchor text links.",
            icon: <FileEdit className="text-rose-500" size={24} />,
            bg: "bg-rose-50",
            border: "border-rose-100"
        },
        {
            title: "Automated Publishing Calendar",
            description: "Plan your content strategy effortlessly. Leverage WordPress's native built-in cron scheduling. Pick a future date in the Editor, and BlogAI will tell WordPress to automatically publish it at that exact moment. View all your live and upcoming content in the visual Calendar.",
            icon: <Calendar className="text-blue-500" size={24} />,
            bg: "bg-blue-50",
            border: "border-blue-100"
        },
        {
            title: "Appwrite Backend Sync",
            description: "Your configurations, API keys, and user tokens are securely stored and synced to an Appwrite backend database. This ensures your workflow is safe and easily accessible across different devices.",
            icon: <Settings className="text-slate-500" size={24} />,
            bg: "bg-slate-50",
            border: "border-slate-100"
        }
    ];

    const workflowSteps = [
        "Configure WordPress and AI credentials in Settings",
        "Generate topic ideas from the Ideation tab based on your site's context",
        "Select an idea and move to the Editor to generate the full post",
        "Review the content, add internal/external SEO links",
        "Publish immediately or schedule for a future date"
    ];

    return (
        <div className="space-y-12 max-w-5xl mx-auto pb-12">
            {/* Header */}
            <div className="text-center space-y-4 pt-8 pb-8 border-b border-slate-200">
                <div className="inline-flex items-center justify-center px-4 py-1.5 bg-primary/10 text-primary rounded-full text-sm font-bold tracking-wide uppercase mb-2">
                    About This App
                </div>
                <h1 className="text-4xl font-bold tracking-tight text-slate-900">
                    How BlogAI Works
                </h1>
                <p className="text-lg text-slate-500 max-w-2xl mx-auto leading-relaxed">
                    BlogAI is a next-generation content publishing platform that connects cutting-edge Large Language Models directly to your WordPress infrastructure for a seamless, automated SEO writing experience.
                </p>
            </div>

            {/* Workflow Section */}
            <div className="bg-slate-900 rounded-3xl p-8 lg:p-12 text-white overflow-hidden relative shadow-xl">
                <div className="absolute top-0 right-0 w-64 h-64 bg-primary/20 blur-[100px] rounded-full" />
                <div className="relative z-10">
                    <h2 className="text-2xl font-bold mb-8">The Core Workflow</h2>
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
                        {workflowSteps.map((step, idx) => (
                            <div key={idx} className="relative">
                                <div className="text-primary font-bold text-5xl opacity-20 absolute -top-4 -left-2 z-0">
                                    {idx + 1}
                                </div>
                                <div className="relative z-10 space-y-2 pt-2">
                                    <h3 className="text-sm font-bold text-white uppercase tracking-wider">Step {idx + 1}</h3>
                                    <p className="text-slate-400 text-sm leading-relaxed">{step}</p>
                                </div>
                                {idx < workflowSteps.length - 1 && (
                                    <div className="hidden md:block absolute top-8 -right-4 text-slate-700">
                                        →
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Core Features Grid */}
            <div>
                <h2 className="text-2xl font-bold text-slate-900 mb-8 text-center">Engineered Capabilities</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {features.map((feature, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.05 }}
                            className="p-6 rounded-2xl border border-slate-200 bg-white hover:shadow-lg transition-all hover:-translate-y-1"
                        >
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 ${feature.bg} border ${feature.border}`}>
                                {feature.icon}
                            </div>
                            <h3 className="text-lg font-bold text-slate-900 mb-2">
                                {feature.title}
                            </h3>
                            <p className="text-slate-500 text-sm leading-relaxed">
                                {feature.description}
                            </p>
                        </motion.div>
                    ))}
                </div>
            </div>

            {/* Tech Stack Footer */}
            <div className="mt-12 text-center pt-8 border-t border-slate-100">
                <p className="text-xs text-slate-400 font-medium uppercase tracking-widest mb-4">Powered By</p>
                <div className="flex flex-wrap justify-center gap-6 text-slate-400 font-semibold items-center">
                    <span>React + Vite</span>
                    <span className="w-1 h-1 rounded-full bg-slate-300" />
                    <span>Tailwind CSS</span>
                    <span className="w-1 h-1 rounded-full bg-slate-300" />
                    <span>Express + Node.js</span>
                    <span className="w-1 h-1 rounded-full bg-slate-300" />
                    <span>WordPress REST API</span>
                    <span className="w-1 h-1 rounded-full bg-slate-300" />
                    <span>Appwrite BAAS</span>
                </div>
            </div>
        </div>
    );
}
