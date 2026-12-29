import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#0b0e13",
        panel: "#11151c",
        line: "#242a34",
        muted: "#89919e",
        lime: "#c5f36b",
      },
    },
  },
  plugins: [],
};

export default config;
