/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        munchmap: {
          sunshine: "#ffc926",
          cream: "#f3e8cc",
          carrot: "#f96015",
          tomato: "#d52518",
          forest: "#18542a",
          kiwi: "#9abc05",
        },
      },
      spacing: {
        "safe-top": "env(safe-area-inset-top)",
        "safe-bottom": "env(safe-area-inset-bottom)",
      },
    },
  },
  plugins: [],
};
