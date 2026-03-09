import React from 'react';
import logo from '../assets/logo.png';

export default function Footer() {
    return (
        <footer className="bg-white border-t border-slate-200 mt-8 py-10 w-full">
            <div className="max-w-[1400px] mx-auto px-6 lg:px-12">
                <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                    {/* Logo and Copyright */}
                    <div className="flex flex-col items-center md:items-start gap-4">
                        <div className="flex items-center gap-3">
                            <img src={logo} alt="SNBD HOST" className="h-8 w-auto mix-blend-multiply" />
                            <span className="text-lg font-bold tracking-tight text-slate-900">BlogAI</span>
                        </div>
                        <p className="text-slate-500 text-sm">
                            &copy; {new Date().getFullYear()} SNBD HOST. All rights reserved.
                        </p>
                    </div>

                    {/* Links */}
                    <div className="flex items-center gap-6 text-sm font-medium text-slate-500">
                        <a href="https://snbdhost.com/support/" target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">Support</a>
                        <a href="https://snbdhost.com/support/" target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">Privacy</a>
                        <a href="https://snbdhost.com/terms-of-service/" target="_blank" rel="noopener noreferrer" className="hover:text-primary transition-colors">Terms</a>
                    </div>
                </div>
            </div>
        </footer>
    );
}
