import React from 'react';
import { Rocket, Link as LinkIcon, Image as ImageIcon, LineChart, Cpu, Sparkles, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

export default function FutureUpdates() {
    const upcomingFeatures = [
        {
            title: "Perplexity AI Integration",
            description: "Deep dive research using Perplexity to automatically find and cite high-authority outbound links, dramatically improving content credibility and SEO out-of-the-box.",
            icon: <Cpu className="text-purple-500" size={24} />,
            bg: "bg-purple-50",
            border: "border-purple-100",
            badge: "Research"
        },
        {
            title: "Auto Image Generation",
            description: "Seamlessly generate and insert highly relevant, customized blog post images directly into your content using Nano Banana integration.",
            icon: <ImageIcon className="text-emerald-500" size={24} />,
            bg: "bg-emerald-50",
            border: "border-emerald-100",
            badge: "Media"
        },
        {
            title: "Automated Backlink Generation",
            description: "Connect with top SEO tools like Ahrefs, Semrush, and others to actively discover and automate backlink generation campaigns for your published posts.",
            icon: <LinkIcon className="text-blue-500" size={24} />,
            bg: "bg-blue-50",
            border: "border-blue-100",
            badge: "SEO"
        },
        {
            title: "SEO Tools Integration",
            description: "Seamlessly link your existing SEO tool accounts to import real-time keyword data, search volumes, and difficulty scores directly into the ideation and editor workflows.",
            icon: <LineChart className="text-amber-500" size={24} />,
            bg: "bg-amber-50",
            border: "border-amber-100",
            badge: "Analytics"
        }
    ];

    return (
        <div className="space-y-8 max-w-5xl mx-auto">
            {/* Header */}
            <div className="text-center space-y-4 pt-8 pb-12 border-b border-slate-200">
                <div className="inline-flex items-center justify-center p-3 bg-primary/10 rounded-2xl mb-2">
                    <Rocket className="text-primary w-8 h-8" />
                </div>
                <h1 className="text-4xl font-bold tracking-tight text-slate-900">
                    The Future of <span className="text-primary">BlogAI</span>
                </h1>
                <p className="text-lg text-slate-500 max-w-2xl mx-auto leading-relaxed">
                    We are constantly evolving to give you the ultimate edge in SEO and content creation. Here is an exclusive look at the groundbreaking features currently in our pipeline.
                </p>
                <div className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-slate-100 rounded-full text-sm font-medium text-slate-600">
                    <Sparkles size={16} className="text-amber-500" />
                    Updates coming soon
                </div>
            </div>

            {/* Roadmap Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative">
                {/* Visual connection line */}
                <div className="hidden md:block absolute left-1/2 top-0 bottom-0 w-px bg-slate-200 -translate-x-1/2 z-0" />

                {upcomingFeatures.map((feature, index) => (
                    <motion.div
                        key={index}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className={`relative z-10 p-8 rounded-3xl border bg-white shadow-sm hover:shadow-md transition-shadow ${index % 2 === 0 ? 'md:mr-6' : 'md:ml-6 md:mt-24'}`}
                    >
                        <div className="flex items-start justify-between mb-6">
                            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${feature.bg} border ${feature.border}`}>
                                {feature.icon}
                            </div>
                            <span className="px-3 py-1 rounded-full bg-slate-100 text-xs font-bold text-slate-500 uppercase tracking-widest">
                                {feature.badge}
                            </span>
                        </div>

                        <h3 className="text-xl font-bold text-slate-900 mb-3">
                            {feature.title}
                        </h3>
                        <p className="text-slate-500 leading-relaxed text-sm">
                            {feature.description}
                        </p>

                        <div className="mt-8 pt-6 border-t border-slate-100 flex items-center text-sm font-semibold text-slate-400 group cursor-not-allowed">
                            Status: In Development
                            <ArrowRight size={16} className="ml-2 group-hover:translate-x-1 transition-transform opacity-50" />
                        </div>
                    </motion.div>
                ))}
            </div>

            {/* CTA */}
            <div className="mt-16 bg-slate-900 rounded-3xl p-10 text-center relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-transparent opacity-50" />
                <div className="relative z-10 space-y-4">
                    <h2 className="text-2xl font-bold text-white">Have a feature request?</h2>
                    <p className="text-slate-400 text-sm max-w-md mx-auto">
                        We build BlogAI based on what our users need the most. Let us know what you want to see next!
                    </p>
                    <button className="mt-4 bg-white text-slate-900 px-6 py-3 rounded-xl font-bold text-sm hover:bg-slate-100 transition-colors">
                        Submit Feedback
                    </button>
                </div>
            </div>
        </div>
    );
}
