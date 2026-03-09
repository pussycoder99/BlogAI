import React from 'react';
import { motion } from 'framer-motion';
import { Feather, X, ArrowRight, Globe, Key, Lightbulb, FileEdit, CheckCircle } from 'lucide-react';

export default function WelcomePopup({ onClose, onGoToSettings }) {
    const handleGoToSettings = () => {
        if (onGoToSettings) {
            onGoToSettings();
        }
        onClose();
    };
    const steps = [
        {
            icon: <Globe size={20} />,
            title: 'Connect Your Website',
            description: 'Add your WordPress site URL and login credentials in Settings.'
        },
        {
            icon: <Key size={20} />,
            title: 'Set Up AI',
            description: 'Choose between Google Gemini or OpenRouter for AI-powered content generation.'
        },
        {
            icon: <Lightbulb size={20} />,
            title: 'Generate Ideas',
            description: 'Let AI analyze your site and suggest blog post ideas based on content gaps.'
        },
        {
            icon: <FileEdit size={20} />,
            title: 'Create Content',
            description: 'Generate SEO-optimized blog posts and publish directly to your WordPress site.'
        }
    ];

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden"
            >
                {/* Header */}
                <div className="bg-primary p-6 text-white">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                                <Feather size={20} />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold">Welcome to BlogAI!</h2>
                                <p className="text-white/80 text-sm">Your AI-powered blog writing assistant</p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                        >
                            <X size={20} />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="p-6">
                    <p className="text-slate-600 mb-6">
                        Here's how BlogAI works to help you create amazing content:
                    </p>

                    <div className="space-y-4">
                        {steps.map((step, index) => (
                            <div key={index} className="flex gap-4">
                                <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary flex-shrink-0">
                                    {step.icon}
                                </div>
                                <div>
                                    <h3 className="font-semibold text-slate-900">{step.title}</h3>
                                    <p className="text-sm text-slate-500">{step.description}</p>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Get Started */}
                    <div className="mt-8 p-4 bg-slate-50 rounded-xl border border-slate-100">
                        <div className="flex items-center gap-3 mb-3">
                            <CheckCircle size={18} className="text-emerald-500" />
                            <span className="font-medium text-slate-900">Ready to get started?</span>
                        </div>
                        <p className="text-sm text-slate-500 mb-3">
                            Go to Settings to connect your WordPress site and configure your AI provider.
                        </p>
                        <button
                            onClick={handleGoToSettings}
                            className="btn btn-primary w-full"
                        >
                            Go to Settings <ArrowRight size={18} />
                        </button>
                    </div>
                </div>
            </motion.div>
        </div>
    );
}
