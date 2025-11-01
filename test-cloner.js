// Simple test script to verify the website cloner works
import { WebsiteCloner } from './dist/website-cloner.js';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function testCloner() {
  console.log('🧪 Testing Website Cloner...\n');
  
  const cloner = new WebsiteCloner();
  
  try {
    const outputDir = path.join(__dirname, 'test-output');
    
    console.log('📋 Test Configuration:');
    console.log('  URL: https://example.com');
    console.log(`  Output: ${outputDir}`);
    console.log('  Include Images: true');
    console.log('  Include Fonts: true');
    console.log('  Include Scripts: true\n');
    
    console.log('🚀 Starting clone...\n');
    
    const result = await cloner.cloneWebsite({
      url: 'https://example.com',
      outputDir: outputDir,
      includeImages: true,
      includeFonts: true,
      includeScripts: true,
      waitForAnimations: 2000,
      captureStyles: true
    });
    
    await cloner.close();
    
    console.log('\n📊 Results:');
    console.log(`  Success: ${result.success ? '✅' : '❌'}`);
    console.log(`  Message: ${result.message}`);
    console.log(`  Files created: ${result.files.length}`);
    
    if (result.files.length > 0) {
      console.log('\n📁 Files:');
      result.files.forEach(file => {
        console.log(`    • ${file}`);
      });
    }
    
    if (result.errors && result.errors.length > 0) {
      console.log(`\n⚠️  Warnings: ${result.errors.length}`);
      result.errors.slice(0, 3).forEach(err => {
        console.log(`    • ${err}`);
      });
    }
    
    console.log(`\n🌐 Open ${path.join(result.outputPath, 'index.html')} in your browser to view the cloned website.`);
    console.log('\n✅ Test completed successfully!');
    
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    process.exit(1);
  }
}

testCloner();
