import { defineConfig } from "vite";
import { resolve } from "path";
import { readFileSync } from "fs";
import { buildLandingData } from "./js/landingData.js";

// Builds /data/landing.json (bank totals, NP counts, try-it-free questions)
// from the question bank, so the counts always match the data.
function landingData() {
  const readJSON = (file) => JSON.parse(readFileSync(resolve(__dirname, "public/data", file), "utf8"));
  const build = () => JSON.stringify(buildLandingData(
    readJSON("quiz.json"),
    readJSON("quiz-catalog.json"),
    readJSON("flashcards.json"),
  ));
  return {
    name: "nurseprep-landing-data",
    configureServer(server) {
      server.middlewares.use("/data/landing.json", (req, res) => {
        res.setHeader("Content-Type", "application/json");
        res.end(build());
      });
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "data/landing.json", source: build() });
    },
  };
}

export default defineConfig({
  plugins: [landingData()],
  build: {
    rollupOptions: {
      input: {
        index: resolve(__dirname, "index.html"),
        login: resolve(__dirname, "login.html"),
        register: resolve(__dirname, "register.html"),
        dashboard: resolve(__dirname, "dashboard.html"),
        subjects: resolve(__dirname, "subjects.html"),
        quiz: resolve(__dirname, "quiz.html"),
        quizList: resolve(__dirname, "quiz-list.html"),
        flashcards: resolve(__dirname, "flashcards.html"),
        myDecks: resolve(__dirname, "my-decks.html"),
        takeABreak: resolve(__dirname, "break.html"),
        analytics: resolve(__dirname, "analytics.html"),
        review: resolve(__dirname, "review.html"),
        profile: resolve(__dirname, "profile.html"),
        leaderboard: resolve(__dirname, "leaderboard.html"),
        settings: resolve(__dirname, "settings.html"),
        privacy: resolve(__dirname, "privacy.html"),
        terms: resolve(__dirname, "terms.html"),
        adminReview: resolve(__dirname, "admin-review.html")
      }
    }
  }
});
