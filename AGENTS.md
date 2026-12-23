# AI Agent Instructions

Read the shared [AI Project Playbook](https://github.com/GlitchedPhoenix38/ai-project-playbook/blob/main/UNIVERSAL_INSTRUCTIONS.md), then read this file, [README.md](README.md), and [PROJECT_STATUS.md](PROJECT_STATUS.md). The playbook is guidance and must remain unchanged during work on this repo.

## Project identity

This repository contains the interactive promotional website for the **Merge & Defend** fantasy tower-defense game. It is not the game itself. Preserve the distinction between the website and the separate game project.

## Project-specific working rules

- Preserve the current visual identity, existing game information, artwork, site links, and working interactions unless the user requests a change.
- Before modifying a feature, inspect the related HTML, TypeScript, styles, and data files. Prefer focused changes over broad rewrites.
- The site uses Vite, TypeScript, DOM/CSS transforms and Canvas 2D. Keep source files and local asset paths compatible with the current project structure.
- Keep the experience usable on desktop and mobile. Preserve accessible labels, keyboard behavior, reduced-motion fallbacks and the lightweight owned-art journey when changing interactive scenes.
- Do not invent game features, tower classes, regions, URLs, or project status. Verify claims against the current site or ask only if the missing fact cannot be inferred.
- Preserve the current audio policy: sound is off until the visitor enables it, and the existing sounds are non-musical. Do not add background music or instrument sounds; follow the user's halal-audio requirement.
- Do not add analytics, external services, or dependencies unless they serve the requested task. Never commit secrets.
- Follow explicit branch and delivery instructions from the user and repo. The current default branch is `main`; do not assume that direct pushes, pull requests, or deployment are authorized if a task does not specify the workflow.
- Run the relevant existing checks for code changes when useful. Available scripts are listed in `package.json`. Report exactly which checks ran; don't claim tests were run when they were not.
- At a meaningful handoff, update `PROJECT_STATUS.md` briefly with the actual state, next action, blockers, and branch/commit/PR details.
