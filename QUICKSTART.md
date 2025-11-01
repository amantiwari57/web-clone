# Quick Start Guide

## Setup (5 minutes)

### 1. Install Dependencies
```bash
npm install
```

### 2. Build the Project
```bash
npm run build
```

### 3. Configure Claude Desktop

**Location:** `%APPDATA%\Claude\claude_desktop_config.json`

Add this configuration:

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

**Important:** Replace `C:\\Users\\amand\\OneDrive\\Desktop\\web-clone` with your actual project path.

### 4. Restart Claude Desktop

Close and reopen Claude Desktop completely.

## Usage Examples

### Example 1: Clone a Website with Everything

In Claude Desktop, ask:

```
Clone https://tailwindcss.com to C:\cloned-sites\tailwind
```

This will:
- ✅ Download all HTML, CSS, and JavaScript
- ✅ Download all images and fonts
- ✅ Capture Tailwind classes and animations
- ✅ Wait 2 seconds for animations to load

### Example 2: Quick Clone (CSS Only)

Ask Claude:

```
Use clone_website_quick to clone https://example.com to C:\output
```

This is faster but only includes HTML and CSS.

### Example 3: Clone Without Images

Ask Claude:

```
Clone https://website.com to C:\output but don't include images
```

## Testing the Server

### Test 1: Check if MCP Server is Running

In Claude Desktop, look for the 🔌 icon in the bottom right. You should see "website-cloner" listed.

### Test 2: Clone a Simple Site

Ask Claude:

```
Clone https://example.com to C:\test-clone
```

Expected result:
- Creates `C:\test-clone\index.html`
- Creates `C:\test-clone\assets\` folder with CSS

### Test 3: Open the Cloned Site

Navigate to `C:\test-clone\index.html` and open it in your browser. It should look identical to the original site.

## Common Issues

### Issue: "Cannot find module"

**Solution:** Make sure you ran `npm run build` before configuring Claude Desktop.

### Issue: "Permission denied"

**Solution:** Run as administrator or choose an output directory you have write access to.

### Issue: Puppeteer won't install

**Solution:**
```bash
npm install puppeteer --ignore-scripts
npx puppeteer browsers install chrome
```

### Issue: Cloned site doesn't look right

**Possible causes:**
1. The original site loads content dynamically - increase `waitForAnimations` to 5000ms
2. CORS blocks some stylesheets - the cloner will capture computed styles as a fallback
3. The site uses JavaScript for rendering - make sure `includeScripts: true`

## Advanced Usage

### Custom Animation Wait Time

Ask Claude:

```
Clone https://animated-site.com with waitForAnimations set to 5000
```

### Clone to Temp Directory

If you don't specify an output directory, the cloner will use a temp directory. Ask Claude:

```
Clone https://website.com
```

Claude will tell you where the files were saved.

## File Structure After Cloning

```
output-directory/
├── index.html              # Main HTML file
└── assets/
    ├── css/
    │   ├── styles.css       # All combined styles
    │   └── external-0.css   # External stylesheets
    ├── js/
    │   └── script-0.js      # JavaScript files
    ├── images/
    │   ├── image-0.jpg
    │   └── image-1.png
    └── fonts/
        └── font-0.woff2
```

## Tips for Best Results

1. **Wait for animations:** Use `waitForAnimations: 3000` or higher for sites with loading animations
2. **Check file size:** Large sites can create big output folders - use `includeImages: false` if needed
3. **Test in browser:** Always open the cloned `index.html` in a browser to verify accuracy
4. **CORS-protected sites:** Some enterprise sites may block cloning - this is expected behavior

## Next Steps

- Read the full [README.md](README.md) for detailed documentation
- Explore the [source code](src/) to understand how it works
- Check [mcp-config-example.json](mcp-config-example.json) for configuration examples

## Support

If you encounter issues:

1. Check the Claude Desktop console for error messages
2. Verify the output directory exists and is writable
3. Make sure the URL is accessible and starts with http:// or https://
4. Try cloning a simple site like https://example.com first
