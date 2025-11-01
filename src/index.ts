#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import { WebsiteCloner, CloneOptions } from './website-cloner.js';
import * as path from 'path';
import * as os from 'os';

// MCP Server for Website Cloning
class WebsiteClonerMCPServer {
  private server: Server;
  private cloner: WebsiteCloner;

  constructor() {
    this.server = new Server(
      {
        name: 'website-cloner',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
        },
      }
    );

    this.cloner = new WebsiteCloner();

    this.setupHandlers();
    this.setupErrorHandling();
  }

  private setupErrorHandling(): void {
    this.server.onerror = (error) => {
      console.error('[MCP Error]', error);
    };

    process.on('SIGINT', async () => {
      await this.cloner.close();
      await this.server.close();
      process.exit(0);
    });
  }

  private setupHandlers(): void {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      const tools: Tool[] = [
        {
          name: 'clone_website',
          description: 'Clone a complete website with all CSS, Tailwind classes, animations, images, fonts, and scripts. Captures 100% of the visual appearance including computed styles.',
          inputSchema: {
            type: 'object',
            properties: {
              url: {
                type: 'string',
                description: 'The URL of the website to clone (must start with http:// or https://)',
              },
              outputDir: {
                type: 'string',
                description: 'The output directory path where the cloned website will be saved. If not provided, uses a temp directory.',
              },
              includeImages: {
                type: 'boolean',
                description: 'Whether to download images (default: true)',
                default: true,
              },
              includeFonts: {
                type: 'boolean',
                description: 'Whether to download fonts (default: true)',
                default: true,
              },
              includeScripts: {
                type: 'boolean',
                description: 'Whether to download JavaScript files (default: true)',
                default: true,
              },
              waitForAnimations: {
                type: 'number',
                description: 'Milliseconds to wait for animations to complete before capturing (default: 2000)',
                default: 2000,
              },
            },
            required: ['url'],
          },
        },
        {
          name: 'clone_website_quick',
          description: 'Quickly clone a website with only HTML and CSS (no images, fonts, or scripts). Faster but less complete.',
          inputSchema: {
            type: 'object',
            properties: {
              url: {
                type: 'string',
                description: 'The URL of the website to clone',
              },
              outputDir: {
                type: 'string',
                description: 'The output directory path',
              },
            },
            required: ['url'],
          },
        },
      ];

      return { tools };
    });

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      try {
        const { name, arguments: args } = request.params;

        if (name === 'clone_website') {
          return await this.handleCloneWebsite(args);
        } else if (name === 'clone_website_quick') {
          return await this.handleCloneWebsiteQuick(args);
        } else {
          throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        return {
          content: [
            {
              type: 'text',
              text: `Error: ${errorMessage}`,
            },
          ],
          isError: true,
        };
      }
    });
  }

  private async handleCloneWebsite(args: any) {
    const url = args.url as string;
    
    if (!url || (!url.startsWith('http://') && !url.startsWith('https://'))) {
      throw new Error('Invalid URL. Must start with http:// or https://');
    }

    // Generate output directory if not provided
    const outputDir = args.outputDir 
      ? path.resolve(args.outputDir as string)
      : path.join(os.tmpdir(), 'web-clone-' + Date.now());

    const options: CloneOptions = {
      url,
      outputDir,
      includeImages: args.includeImages !== false,
      includeFonts: args.includeFonts !== false,
      includeScripts: args.includeScripts !== false,
      waitForAnimations: args.waitForAnimations || 2000,
      captureStyles: true,
    };

    console.error(`[MCP] Starting website clone: ${url}`);
    console.error(`[MCP] Output directory: ${outputDir}`);

    const result = await this.cloner.cloneWebsite(options);

    // Close browser after cloning
    await this.cloner.close();

    if (result.success) {
      let message = `✅ Successfully cloned website!\n\n`;
      message += `📁 Output Directory: ${result.outputPath}\n`;
      message += `📄 Files Created: ${result.files.length}\n\n`;
      message += `Files:\n`;
      message += result.files.map(f => `  • ${f}`).join('\n');

      if (result.errors && result.errors.length > 0) {
        message += `\n\n⚠️  Warnings (${result.errors.length}):\n`;
        message += result.errors.slice(0, 5).map(e => `  • ${e}`).join('\n');
        if (result.errors.length > 5) {
          message += `\n  ... and ${result.errors.length - 5} more`;
        }
      }

      message += `\n\n🌐 Open ${path.join(result.outputPath, 'index.html')} in your browser to view the cloned website.`;

      return {
        content: [
          {
            type: 'text',
            text: message,
          },
        ],
      };
    } else {
      throw new Error(result.message);
    }
  }

  private async handleCloneWebsiteQuick(args: any) {
    const url = args.url as string;
    
    if (!url || (!url.startsWith('http://') && !url.startsWith('https://'))) {
      throw new Error('Invalid URL. Must start with http:// or https://');
    }

    const outputDir = args.outputDir 
      ? path.resolve(args.outputDir as string)
      : path.join(os.tmpdir(), 'web-clone-quick-' + Date.now());

    const options: CloneOptions = {
      url,
      outputDir,
      includeImages: false,
      includeFonts: false,
      includeScripts: false,
      waitForAnimations: 500,
      captureStyles: true,
    };

    console.error(`[MCP] Starting quick website clone: ${url}`);
    console.error(`[MCP] Output directory: ${outputDir}`);

    const result = await this.cloner.cloneWebsite(options);
    await this.cloner.close();

    if (result.success) {
      return {
        content: [
          {
            type: 'text',
            text: `✅ Quick clone completed!\n\n📁 ${result.outputPath}\n📄 Files: ${result.files.length}\n\n🌐 Open ${path.join(result.outputPath, 'index.html')} to view.`,
          },
        ],
      };
    } else {
      throw new Error(result.message);
    }
  }

  async run(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('Website Cloner MCP Server running on stdio');
  }
}

// Start the server
const server = new WebsiteClonerMCPServer();
server.run().catch((error) => {
  console.error('Fatal error running server:', error);
  process.exit(1);
});
