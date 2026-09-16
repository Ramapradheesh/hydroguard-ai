/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        hazard: {
          safe: '#10B981',     // Green
          low: '#06B6D4',      // Cyan/Light Blue
          moderate: '#F59E0B', // Amber
          high: '#EF4444',     // Red
          critical: '#991B1B', // Deep Crimson Red
        },
        navy: {
          800: '#0f172a',
          900: '#020617',
        }
      },
      animation: {
        'pulse-fast': 'pulse 1s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'ping-slow': 'ping 2s cubic-bezier(0, 0, 0.2, 1) infinite',
      }
    },
  },
  plugins: [],
};
