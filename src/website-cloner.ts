import puppeteer, { Browser, Page } from 'puppeteer';
import * as fs from 'fs/promises';
import * as path from 'path';
import axios from 'axios';
import { URL } from 'url';

export interface CloneOptions {
  url: string;
  outputDir: string;
  includeImages?: boolean;
  includeFonts?: boolean;
  includeVideos?: boolean;
  includeScripts?: boolean;
  waitForAnimations?: number; // milliseconds to wait for animations
  captureStyles?: boolean;
}

export interface CloneResult {
  success: boolean;
  outputPath: string;
  files: string[];
  message: string;
  errors?: string[];
}

export class WebsiteCloner {
  private browser: Browser | null = null;
  private baseUrl: string = '';
  private outputDir: string = '';
  private downloadedAssets: Set<string> = new Set();
  private errors: string[] = [];

  async initialize(): Promise<void> {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });
    }
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  async cloneWebsite(options: CloneOptions): Promise<CloneResult> {
    try {
      this.errors = [];
      this.downloadedAssets.clear();
      this.baseUrl = options.url;
      this.outputDir = options.outputDir;

      // Ensure output directory exists
      await fs.mkdir(this.outputDir, { recursive: true });
      await fs.mkdir(path.join(this.outputDir, 'assets'), { recursive: true });
      await fs.mkdir(path.join(this.outputDir, 'assets', 'css'), { recursive: true });
      await fs.mkdir(path.join(this.outputDir, 'assets', 'js'), { recursive: true });
      await fs.mkdir(path.join(this.outputDir, 'assets', 'images'), { recursive: true });
      await fs.mkdir(path.join(this.outputDir, 'assets', 'fonts'), { recursive: true });

      await this.initialize();

      if (!this.browser) {
        throw new Error('Failed to initialize browser');
      }

      const page = await this.browser.newPage();
      
      // Set viewport for consistent rendering
      await page.setViewport({ width: 1920, height: 1080 });

      console.log(`Navigating to ${options.url}...`);
      await page.goto(options.url, {
        waitUntil: 'networkidle0',
        timeout: 60000
      });

      // Wait for animations if specified
      if (options.waitForAnimations) {
        console.log(`Waiting ${options.waitForAnimations}ms for animations...`);
        await new Promise(resolve => setTimeout(resolve, options.waitForAnimations));
      }

      const files: string[] = [];

      // Extract and save all CSS (including Tailwind)
      if (options.captureStyles !== false) {
        console.log('Capturing CSS styles...');
        await this.captureAllStyles(page, files);
      }

      // Download external resources
      if (options.includeImages !== false) {
        console.log('Downloading images...');
        await this.downloadImages(page, files);
      }

      if (options.includeFonts !== false) {
        console.log('Downloading fonts...');
        await this.downloadFonts(page, files);
      }

      if (options.includeScripts !== false) {
        console.log('Downloading scripts...');
        await this.downloadScripts(page, files);
      }

      // Get the complete HTML with inline styles
      console.log('Generating final HTML...');
      const html = await this.getCompleteHTML(page);

      // Save the HTML file
      const htmlPath = path.join(this.outputDir, 'index.html');
      await fs.writeFile(htmlPath, html, 'utf-8');
      files.push('index.html');

      console.log(`✅ Website cloned successfully to ${this.outputDir}`);

      return {
        success: true,
        outputPath: this.outputDir,
        files,
        message: `Successfully cloned website with ${files.length} files`,
        errors: this.errors.length > 0 ? this.errors : undefined
      };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('Error cloning website:', errorMessage);
      return {
        success: false,
        outputPath: this.outputDir,
        files: [],
        message: `Failed to clone website: ${errorMessage}`,
        errors: [errorMessage, ...this.errors]
      };
    }
  }

  private async captureAllStyles(page: Page, files: string[]): Promise<void> {
    try {
      // Get all computed styles from the page
      const allStyles = await page.evaluate(() => {
        const styles: string[] = [];
        
        // Get all stylesheets
        const styleSheets = Array.from(document.styleSheets);
        
        for (const sheet of styleSheets) {
          try {
            const rules = Array.from(sheet.cssRules || []);
            const cssText = rules.map(rule => rule.cssText).join('\n');
            if (cssText) {
              styles.push(cssText);
            }
          } catch (e) {
            // CORS or other access issues
            console.warn('Could not access stylesheet:', sheet.href);
          }
        }

        // Get inline styles
        const inlineStyles = Array.from(document.querySelectorAll('style'))
          .map(style => style.textContent || '')
          .filter(text => text.trim());
        
        styles.push(...inlineStyles);

        // Capture computed styles for all elements with Tailwind classes
        const elementsWithClasses = Array.from(document.querySelectorAll('[class]'));
        const computedStylesMap: { [key: string]: string } = {};

        elementsWithClasses.forEach((element, index) => {
          const classes = element.className;
          if (typeof classes === 'string' && classes.includes('-')) {
            // Likely Tailwind classes
            const computed = window.getComputedStyle(element);
            const selector = `.computed-style-${index}`;
            const cssProperties: string[] = [];
            
            // Get important computed properties
            const importantProps = [
              'display', 'position', 'width', 'height', 'margin', 'padding',
              'flex', 'flexDirection', 'flexWrap', 'justifyContent', 'alignItems',
              'grid', 'gridTemplateColumns', 'gridTemplateRows', 'gap',
              'color', 'backgroundColor', 'border', 'borderRadius',
              'fontSize', 'fontWeight', 'fontFamily', 'lineHeight',
              'textAlign', 'textDecoration', 'textTransform',
              'opacity', 'transform', 'transition', 'animation',
              'boxShadow', 'zIndex', 'overflow', 'cursor'
            ];

            importantProps.forEach(prop => {
              const value = computed.getPropertyValue(prop);
              if (value && value !== 'none' && value !== 'normal') {
                cssProperties.push(`  ${prop}: ${value};`);
              }
            });

            if (cssProperties.length > 0) {
              element.classList.add(`computed-style-${index}`);
              computedStylesMap[selector] = `${selector} {\n${cssProperties.join('\n')}\n}`;
            }
          }
        });

        if (Object.keys(computedStylesMap).length > 0) {
          styles.push(Object.values(computedStylesMap).join('\n\n'));
        }

        return styles;
      });

      // Save combined styles
      const combinedCSS = allStyles.join('\n\n');
      if (combinedCSS.trim()) {
        const cssPath = path.join(this.outputDir, 'assets', 'css', 'styles.css');
        await fs.writeFile(cssPath, combinedCSS, 'utf-8');
        files.push('assets/css/styles.css');
      }

      // Download external stylesheets
      const stylesheetUrls = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
          .map(link => (link as HTMLLinkElement).href)
          .filter(href => href && href.startsWith('http'));
      });

      for (let i = 0; i < stylesheetUrls.length; i++) {
        try {
          const cssUrl = stylesheetUrls[i];
          if (!cssUrl) continue;

          const response = await axios.get(cssUrl, { responseType: 'text' });
          const filename = `external-${i}.css`;
          const cssPath = path.join(this.outputDir, 'assets', 'css', filename);
          await fs.writeFile(cssPath, response.data, 'utf-8');
          files.push(`assets/css/${filename}`);
        } catch (error) {
          const msg = `Failed to download stylesheet ${stylesheetUrls[i]}: ${error}`;
          console.warn(msg);
          this.errors.push(msg);
        }
      }

    } catch (error) {
      const msg = `Error capturing styles: ${error}`;
      console.error(msg);
      this.errors.push(msg);
    }
  }

  private async downloadImages(page: Page, files: string[]): Promise<void> {
    try {
      const imageUrls = await page.evaluate(() => {
        const urls: string[] = [];
        
        // Get img src
        document.querySelectorAll('img').forEach(img => {
          if (img.src && img.src.startsWith('http')) urls.push(img.src);
          if (img.srcset) {
            img.srcset.split(',').forEach(src => {
              const url = src.trim().split(' ')[0];
              if (url && url.startsWith('http')) urls.push(url);
            });
          }
        });

        // Get background images
        document.querySelectorAll('*').forEach(el => {
          const style = window.getComputedStyle(el);
          const bgImage = style.backgroundImage;
          if (bgImage && bgImage !== 'none') {
            const match = bgImage.match(/url\(['"]?([^'"]+)['"]?\)/);
            if (match && match[1] && match[1].startsWith('http')) {
              urls.push(match[1]);
            }
          }
        });

        return [...new Set(urls)];
      });

      for (let i = 0; i < imageUrls.length; i++) {
        try {
          const imageUrl = imageUrls[i];
          if (!imageUrl || this.downloadedAssets.has(imageUrl)) continue;

          const urlObj = new URL(imageUrl);
          const ext = path.extname(urlObj.pathname) || '.jpg';
          const filename = `image-${i}${ext}`;
          const imagePath = path.join(this.outputDir, 'assets', 'images', filename);

          const response = await axios.get(imageUrl, { responseType: 'arraybuffer' });
          await fs.writeFile(imagePath, Buffer.from(response.data));
          
          files.push(`assets/images/${filename}`);
          this.downloadedAssets.add(imageUrl);
        } catch (error) {
          const msg = `Failed to download image ${imageUrls[i]}: ${error}`;
          console.warn(msg);
          this.errors.push(msg);
        }
      }
    } catch (error) {
      const msg = `Error downloading images: ${error}`;
      console.error(msg);
      this.errors.push(msg);
    }
  }

  private async downloadFonts(page: Page, files: string[]): Promise<void> {
    try {
      const fontUrls = await page.evaluate(() => {
        const urls: string[] = [];
        
        Array.from(document.styleSheets).forEach(sheet => {
          try {
            const rules = Array.from(sheet.cssRules || []);
            rules.forEach(rule => {
              if (rule instanceof CSSFontFaceRule) {
                const src = rule.style.getPropertyValue('src');
                const matches = src.matchAll(/url\(['"]?([^'"]+)['"]?\)/g);
                for (const match of matches) {
                  if (match[1] && match[1].startsWith('http')) {
                    urls.push(match[1]);
                  }
                }
              }
            });
          } catch (e) {
            // CORS issues
          }
        });

        return [...new Set(urls)];
      });

      for (let i = 0; i < fontUrls.length; i++) {
        try {
          const fontUrl = fontUrls[i];
          if (!fontUrl || this.downloadedAssets.has(fontUrl)) continue;

          const urlObj = new URL(fontUrl);
          const ext = path.extname(urlObj.pathname) || '.woff2';
          const filename = `font-${i}${ext}`;
          const fontPath = path.join(this.outputDir, 'assets', 'fonts', filename);

          const response = await axios.get(fontUrl, { responseType: 'arraybuffer' });
          await fs.writeFile(fontPath, Buffer.from(response.data));
          
          files.push(`assets/fonts/${filename}`);
          this.downloadedAssets.add(fontUrl);
        } catch (error) {
          const msg = `Failed to download font ${fontUrls[i]}: ${error}`;
          console.warn(msg);
          this.errors.push(msg);
        }
      }
    } catch (error) {
      const msg = `Error downloading fonts: ${error}`;
      console.error(msg);
      this.errors.push(msg);
    }
  }

  private async downloadScripts(page: Page, files: string[]): Promise<void> {
    try {
      const scriptUrls = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('script[src]'))
          .map(script => (script as HTMLScriptElement).src)
          .filter(src => src && src.startsWith('http'));
      });

      for (let i = 0; i < scriptUrls.length; i++) {
        try {
          const scriptUrl = scriptUrls[i];
          if (!scriptUrl || this.downloadedAssets.has(scriptUrl)) continue;

          const response = await axios.get(scriptUrl, { responseType: 'text' });
          const filename = `script-${i}.js`;
          const scriptPath = path.join(this.outputDir, 'assets', 'js', filename);
          await fs.writeFile(scriptPath, response.data, 'utf-8');
          
          files.push(`assets/js/${filename}`);
          this.downloadedAssets.add(scriptUrl);
        } catch (error) {
          const msg = `Failed to download script ${scriptUrls[i]}: ${error}`;
          console.warn(msg);
          this.errors.push(msg);
        }
      }
    } catch (error) {
      const msg = `Error downloading scripts: ${error}`;
      console.error(msg);
      this.errors.push(msg);
    }
  }

  private async getCompleteHTML(page: Page): Promise<string> {
    // Get the full HTML with all modifications
    const html = await page.evaluate(() => {
      // Add the captured styles link
      const head = document.head;
      const existingLink = document.querySelector('link[href*="assets/css/styles.css"]');
      if (!existingLink) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = 'assets/css/styles.css';
        head.insertBefore(link, head.firstChild);
      }

      return document.documentElement.outerHTML;
    });

    return `<!DOCTYPE html>\n${html}`;
  }
}
