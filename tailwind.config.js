/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        torque: {
          bg: '#080B10',
          panel: '#101620',
          card: '#151D2B',
          border: '#243146',
          cyan: '#00D4FF',
          blue: '#3B82F6',
          green: '#10B981',
          amber: '#F59E0B',
          red: '#EF4444',
          purple: '#8B5CF6',
          text: '#E5ECF6',
          muted: '#8CA0B8'
        }
      },
      fontFamily: {
        sans: ['"Cairo"', '"Segoe UI"', 'Tahoma', 'Arial', 'sans-serif'],
        mono: ['"JetBrains Mono"', '"Cascadia Code"', 'Consolas', 'monospace']
      }
    }
  },
  plugins: []
};
