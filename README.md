# Website Cloner MCP Server

A powerful Model Context Protocol (MCP) server that clones websites with **100% accuracy**, capturing all CSS (including Tailwind classes), animations, images, fonts, scripts, and computed styles.

## Features

✨ **Complete Website Cloning**
- 🎨 Captures all CSS including Tailwind classes and computed styles
- 🎬 Preserves animations and transitions
- 🖼️ Downloads all images (including background images)
- 🔤 Downloads custom fonts
- 📜 Downloads JavaScript files
- 🎯 100% visual accuracy using Puppeteer

## Installation

```bash
npm install
npm run build
```

## Usage

### As an MCP Server

Add to your MCP client configuration (e.g., Claude Desktop):

```json
{
  "mcpServers": {
    "website-cloner": {
      "command": "node",
      "args": ["C:\\Users\\amand\\OneDrive\\Desktop\\web-clone\\dist\\index.js"]
    }
  }
}
```

### Available Tools

#### 1. `clone_website`

Clone a complete website with all assets.

**Parameters:**
- `url` (required): The URL to clone (must start with http:// or https://)
- `outputDir` (optional): Output directory path. Defaults to a temp directory
- `includeImages` (optional): Download images (default: true)
- `includeFonts` (optional): Download fonts (default: true)
- `includeScripts` (optional): Download JavaScript (default: true)
- `waitForAnimations` (optional): Milliseconds to wait for animations (default: 2000)

**Example:**
```json
{
  "url": "https://tailwindcss.com",
  "outputDir": "C:\\cloned-sites\\tailwind",
  "waitForAnimations": 3000
}
```

#### 2. `clone_website_quick`

Quickly clone a website with only HTML and CSS (no images, fonts, or scripts).

**Parameters:**
- `url` (required): The URL to clone
- `outputDir` (optional): Output directory path

**Example:**
```json
{
  "url": "https://example.com",
  "outputDir": "./output"
}
```

## How It Works

1. **Puppeteer Rendering**: Uses headless Chrome to render the page exactly as it appears in a browser
2. **Style Extraction**: Captures all stylesheets, inline styles, and computed styles
3. **Tailwind Detection**: Identifies and preserves Tailwind utility classes by capturing computed styles
4. **Asset Download**: Downloads all external resources (images, fonts, scripts)
5. **HTML Generation**: Creates a standalone HTML file with all resources properly linked

## Architecture

```
src/
├── index.ts              # MCP server implementation
└── website-cloner.ts     # Core website cloning logic

dist/                     # Compiled JavaScript (generated)
```

## Development

```bash
# Build TypeScript
npm run build

# Watch mode
npm run watch

# Run directly
npm start

# Clean build artifacts
npm run clean
```

## Technical Details

### CSS Capture Strategy

1. **Stylesheet Rules**: Extracts all CSS rules from linked stylesheets
2. **Inline Styles**: Captures `<style>` tag contents
3. **Computed Styles**: For elements with utility classes (likely Tailwind), captures computed styles for:
   - Layout: display, position, flexbox, grid
   - Spacing: margin, padding, gap
   - Typography: fonts, sizes, weights, colors
   - Decorations: borders, shadows, transforms
   - Animations: transitions, animations, opacity

### Asset Management

All assets are organized in the output directory:

```
output/
├── index.html
└── assets/
    ├── css/
    │   ├── styles.css          # Combined styles
    │   └── external-*.css      # External stylesheets
    ├── js/
    │   └── script-*.js         # JavaScript files
    ├── images/
    │   └── image-*.*           # Images
    └── fonts/
        └── font-*.*            # Font files
```

## Troubleshooting

### Puppeteer Installation Issues

If Puppeteer fails to download Chrome:

```bash
npm install puppeteer --ignore-scripts
npx puppeteer browsers install chrome
```

### CORS Issues

Some stylesheets may not be accessible due to CORS. The cloner:
- Captures what's available via the CSS Object Model
- Falls back to downloading external stylesheets
- Generates computed styles for elements with utility classes

### Memory Usage

For large websites, consider:
- Using `clone_website_quick` for faster cloning
- Setting `includeImages: false` to reduce download size
- Cloning specific pages rather than entire sites

## Requirements

- Node.js 18+
- npm or bun
- Chrome/Chromium (automatically installed by Puppeteer)

## License

MIT

## Credits

Built with:
- [@modelcontextprotocol/sdk](https://github.com/modelcontextprotocol/sdk) - MCP SDK
- [Puppeteer](https://pptr.dev/) - Headless Chrome automation
- [Axios](https://axios-http.com/) - HTTP client
- [Cheerio](https://cheerio.js.org/) - HTML parsing
