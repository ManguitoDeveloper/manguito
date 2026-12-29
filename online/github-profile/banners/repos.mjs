/** The banners of the public repos. word: the big letters ("\n" makes two lines). line: one sentence, from the README of the repo or from ../../../landing/src/content.js. tools: logos of the landing or drawings of ../../icons. */
export const REPOS = [
  { repo: "pokecode-herdr", word: "POKECODE", name: "PokeCode", line: "An extension for Herdr that turns your coding agents into characters walking on a map.", tools: ["herdr", "claude-code", "antigravity"], world: "lime", him: "excited", art: "mareep", clear: true, ink: "#053a26" },
  { repo: "manguito-code-agency", word: "MCA", clear: true, name: "manguito-code-agency", line: "How I work with agents: a plan you approve, the build, then a review.", tools: ["claude-code", "antigravity"], world: "night", him: "salute" },
  { repo: "valencia-archdiocese-heritage-inventory", logos: "school", name: "Valencia Heritage", line: "Students drop a PDF in a Drive folder. It gets a QR code and it's online in about two minutes.", tools: ["github-actions", "cloudflare-workers", "node-js"], world: "paper", him: "curious" },
  { repo: "ecomexperts-bundle-builder", logos: true, name: "Home Security Bundle Builder", line: "Build your own kit in four steps. It was my answer to a front-end test.", tools: ["next-js", "react", "typescript", "zod", "zustand", "tanstack-query", "vitest"], world: "night", him: "thumbsup" },

  // The plugins of the agency
  { repo: "mca-plugin-pokecode", word: "MCA-\nPOKECODE", name: "mca-plugin-pokecode", line: "Lets PokeCode follow your Claude Code and Antigravity sessions.", tools: ["claude-code", "antigravity", "map"], world: "night", him: "excited" },
  { repo: "mca-plugin-tracker", word: "MCA-\nTRACKER", name: "mca-plugin-tracker", line: "Reads and updates your issues in Linear or GitHub Issues.", tools: ["clipboard", "github"], world: "night", him: "thumbsup" },
  { repo: "mca-plugin-phone-notify", word: "MCA-\nPHONE-NOTIFY", name: "mca-plugin-phone-notify", line: "Pings your phone when an agent needs you.", tools: ["mobile", "bell"], world: "night", him: "highfive" },
  { repo: "mca-plugin-frame-trace", word: "MCA-\nFRAME-TRACE", name: "mca-plugin-frame-trace", line: "Records an Android screen and checks its animations frame by frame.", tools: ["mobile", "video"], world: "night", him: "thinking" },
  { repo: "mca-plugin-code-intel", word: "MCA-\nCODE-INTEL", name: "mca-plugin-code-intel", line: "Code search and symbol tools for every repo in a workspace.", tools: ["search", "code"], world: "night", him: "curious" },
  { repo: "mca-plugin-blender", word: "MCA-\nBLENDER", name: "mca-plugin-blender", line: "3D models for web apps, games and 3D printing, made with Blender.", tools: ["blender"], world: "night", him: "love" },
];
