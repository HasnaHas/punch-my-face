/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        arcade: {
          purple: '#1E0B3B',
          violet: '#2E1159',
          plum: '#441B7A',
          glow: '#6C2BD9',
          coral: '#FF4D5A',
          pink: '#FF2E88',
          orange: '#FF7A2F',
          yellow: '#FFD426',
          cream: '#FFF5E4',
          ink: '#1A0A2E',
          cyan: '#2AD8D2',
        },
      },
      fontFamily: {
        display: ['"Bangers"', 'Impact', 'sans-serif'],
        heading: ['"Fredoka"', '"Nunito"', 'system-ui', 'sans-serif'],
        body: ['"Nunito"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        arcade: '0 6px 0 #1A0A2E',
        'arcade-sm': '0 4px 0 #1A0A2E',
        'arcade-lg': '0 10px 0 #1A0A2E',
        'arcade-pink': '0 6px 0 #9E1450, 0 12px 28px rgba(255, 46, 136, 0.35)',
        'arcade-orange': '0 6px 0 #A83E0A, 0 12px 28px rgba(255, 122, 47, 0.35)',
        'arcade-cream': '0 8px 0 rgba(26, 10, 46, 0.65), 0 20px 50px rgba(0, 0, 0, 0.45)',
        'glow-purple': '0 0 80px rgba(139, 92, 246, 0.45)',
      },
      borderRadius: {
        '4xl': '2rem',
      },
      keyframes: {
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px) rotate(-2deg)' },
          '50%': { transform: 'translateY(-10px) rotate(2deg)' },
        },
        twinkle: {
          '0%, 100%': { opacity: '0.35', transform: 'scale(0.8)' },
          '50%': { opacity: '1', transform: 'scale(1.2)' },
        },
        ringPulse: {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.32' },
          '50%': { transform: 'scale(1.06)', opacity: '0.52' },
        },
      },
      animation: {
        'float-slow': 'floatSlow 3.6s ease-in-out infinite',
        twinkle: 'twinkle 2.8s ease-in-out infinite',
        'ring-pulse': 'ringPulse 4.5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
