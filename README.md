# Servermate

A lightweight Discord server manager for AI assistants. The frontend lives in public/ and needs no build step.

Run locally with `python3 -m http.server 8080 --directory public` and visit http://localhost:8080. The same directory works as the output directory for Cloudflare Pages with GitHub integration.

## Preview

The sample servers and installation flow are local demo data. Copy ID uses the clipboard. No Discord account, bot credentials, or server writes are involved. No tracking or external font requests.

## Integration boundary

Before enabling live use, implement Discord OAuth, session validation, installation checks, and fresh guild authorization in a server-side Worker. The optional community join must require separate consent. Keep all tokens outside the public directory and Git history.

The interactive demo parses a limited local command grammar. Try "Add channel music", "Add role DJ", or "Post embed Hello". No model inference is used in the demo.

UI credits: DOM and Canvas adaptations of [Prompt Input by ibelick](https://21st.dev/@ibelick/components/prompt-input) and [Animated Fractal Dot Grid by Cult UI](https://21st.dev/@cult-ui/components/bg-animated-fractal-dot-grid) from 21st.dev.
