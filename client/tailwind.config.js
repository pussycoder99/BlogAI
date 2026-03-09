/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: {
                    50: '#fef2f2',
                    100: '#fee2e2',
                    200: '#fecaca',
                    300: '#fca5a5',
                    400: '#f87171',
                    500: '#ef4444',
                    600: '#dc2626', // SNBD Brand Red
                    700: '#b91c1c',
                    800: '#991b1b',
                    900: '#7f1d1d',
                    950: '#450a0a',
                    DEFAULT: '#dc2626',
                },
                accent: {
                    DEFAULT: '#111827', // Dark slate for contrast
                    light: '#374151',
                    dark: '#030712',
                },
                bg: {
                    deep: '#f1f5f9', // Light gray background
                    card: '#ffffff', // Clean white cards
                    elevated: '#ffffff',
                    surface: '#f8fafc',
                },
                border: {
                    DEFAULT: 'rgba(0, 0, 0, 0.08)',
                    hover: 'rgba(0, 0, 0, 0.15)',
                }
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
                display: ['Outfit', 'Inter', 'sans-serif'],
            },
            boxShadow: {
                'premium': '0 4px 20px -2px rgba(0, 0, 0, 0.05)',
                'glass': '0 10px 30px -5px rgba(0, 0, 0, 0.08)',
            },
            animation: {
                'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                'float': 'float 6s ease-in-out infinite',
            },
            keyframes: {
                float: {
                    '0%, 100%': { transform: 'translateY(0)' },
                    '50%': { transform: 'translateY(-10px)' },
                }
            }
        },
    },
    plugins: [],
}

