import axios from 'axios';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

async function fetchAndSaveWebpage(url, filename) {
    try {
        console.log(`Fetching webpage from: ${url}`);
        
        // Fetch the webpage using axios
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            },
            timeout: 30000 // 30 second timeout
        });

        // Get the HTML content
        const htmlContent = response.data;
        
        // Create the filename if not provided
        if (!filename) {
            const urlObj = new URL(url);
            filename = `${urlObj.hostname.replace(/\./g, '_')}_${Date.now()}.html`;
        }
        
        // Ensure filename has .html extension
        if (!filename.endsWith('.html')) {
            filename += '.html';
        }

        // Save the HTML content to file
        await fs.writeFile(filename, htmlContent, 'utf8');
        
        console.log(`✅ Successfully saved webpage to: ${filename}`);
        console.log(`📊 File size: ${(htmlContent.length / 1024).toFixed(2)} KB`);
        console.log(`🌐 URL: ${url}`);
        
        return filename;
        
    } catch (error) {
        console.error('❌ Error fetching webpage:', error.message);
        
        if (error.code === 'ENOTFOUND') {
            console.error('   → Could not resolve hostname. Check your internet connection and URL.');
        } else if (error.code === 'ECONNREFUSED') {
            console.error('   → Connection refused. The server might be down.');
        } else if (error.code === 'ETIMEDOUT') {
            console.error('   → Request timed out. Try again later.');
        } else if (error.response) {
            console.error(`   → HTTP ${error.response.status}: ${error.response.statusText}`);
        }
        
        throw error;
    }
}

// Main execution
async function main() {
    // You can modify these values or pass them as command line arguments
    const url = process.argv[2] || 'https://example.com';
    const filename = process.argv[3] || null;
    
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        console.error('❌ Please provide a valid URL starting with http:// or https://');
        console.log('Usage: node fetch-webpage.js <url> [filename]');
        console.log('Example: node fetch-webpage.js https://example.com my-page.html');
        process.exit(1);
    }
    
    try {
        await fetchAndSaveWebpage(url, filename);
    } catch (error) {
        process.exit(1);
    }
}

// Get current file path for ES modules
const __filename = fileURLToPath(import.meta.url);

// Run the script if called directly
if (process.argv[1] === __filename) {
    main();
}

export { fetchAndSaveWebpage };
