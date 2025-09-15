const { chromium } = require('playwright');
const Database = require('../database');
const config = require('../config');

class PermitScraper {
  constructor() {
    this.db = new Database();
    this.browser = null;
    this.page = null;
  }

  async initialize() {
    await this.db.initialize();
    this.browser = await chromium.launch({ headless: true });
    this.page = await this.browser.newPage();
  }

  async scrapeHoustonPermits() {
    const results = [];

    try {
      console.log('Accessing Houston permit portal...');
      await this.page.goto('https://www.houstontx.gov/planning/forms/plng_permit_status.html', {
        waitUntil: 'networkidle'
      });

      const permitData = await this.page.evaluate(() => {
        const permits = [];
        const rows = document.querySelectorAll('table tr');

        rows.forEach(row => {
          const cells = row.querySelectorAll('td');
          if (cells.length > 0) {
            const permitText = row.innerText;
            if (permitText.includes('commercial') ||
                permitText.includes('renovation') ||
                permitText.includes('new construction')) {
              permits.push({
                text: permitText,
                type: 'construction'
              });
            }
          }
        });

        return permits;
      });

      for (const permit of permitData) {
        const lead = this.parsePermitData(permit);
        if (lead) {
          results.push(lead);
          await this.db.addLead(lead);
        }
      }
    } catch (error) {
      console.error('Error scraping Houston permits:', error.message);
    }

    return results;
  }

  async scrapeGalvestonCountyPermits() {
    const results = [];

    try {
      console.log('Searching Galveston County permits...');

      const searchTerms = [
        'Galveston County building permits 2024',
        'League City construction permits',
        'Texas City building permits',
        'Clear Lake construction projects'
      ];

      for (const term of searchTerms) {
        await this.page.goto(`https://www.google.com/search?q=${encodeURIComponent(term)}`, {
          waitUntil: 'networkidle'
        });

        const searchResults = await this.page.evaluate(() => {
          const results = [];
          const elements = document.querySelectorAll('.g');

          elements.forEach(el => {
            const title = el.querySelector('h3')?.innerText;
            const snippet = el.querySelector('.VwiC3b')?.innerText;
            const link = el.querySelector('a')?.href;

            if (title && snippet) {
              results.push({ title, snippet, link });
            }
          });

          return results;
        });

        for (const result of searchResults) {
          const lead = this.extractPermitLead(result);
          if (lead) {
            results.push(lead);
            await this.db.addLead(lead);
          }
        }

        await this.delay(3000);
      }
    } catch (error) {
      console.error('Error scraping Galveston County permits:', error.message);
    }

    return results;
  }

  parsePermitData(permit) {
    const valueMatch = permit.text.match(/\$[\d,]+/);
    const value = valueMatch ? parseFloat(valueMatch[0].replace(/[$,]/g, '')) : 0;

    if (value > 500000 || permit.text.toLowerCase().includes('commercial')) {
      return {
        company_name: this.extractCompanyFromPermit(permit.text),
        project_type: 'Building Permit',
        project_value: value,
        permit_date: new Date().toISOString().split('T')[0],
        compliance_trigger: 'Active building permit',
        lead_score: value > 1000000 ? 85 : 65,
        source: 'Houston Permit Portal',
        notes: permit.text.substring(0, 500)
      };
    }

    return null;
  }

  extractPermitLead(searchResult) {
    const keywords = ['permit', 'construction', 'building', 'development'];
    const hasKeyword = keywords.some(kw =>
      searchResult.snippet.toLowerCase().includes(kw)
    );

    if (hasKeyword) {
      return {
        company_name: this.extractCompanyFromPermit(searchResult.title),
        website: searchResult.link,
        project_type: 'Construction Project',
        compliance_trigger: 'Construction activity',
        lead_score: 50,
        source: 'Galveston County Search',
        notes: searchResult.snippet.substring(0, 500)
      };
    }

    return null;
  }

  extractCompanyFromPermit(text) {
    const patterns = [
      /([A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+)*)\s+(?:LLC|Inc|Corp|Company|Construction|Builders|Development)/,
      /for\s+([A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+)*)/,
      /by\s+([A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+)*)/
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (match) return match[1];
    }

    return 'Unnamed Construction Project';
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
    }
    await this.db.close();
  }

  async run() {
    await this.initialize();
    const allResults = [];

    console.log('Starting permit scraping...');

    const houstonPermits = await this.scrapeHoustonPermits();
    allResults.push(...houstonPermits);
    console.log(`Found ${houstonPermits.length} Houston permits`);

    const galvestonPermits = await this.scrapeGalvestonCountyPermits();
    allResults.push(...galvestonPermits);
    console.log(`Found ${galvestonPermits.length} Galveston County permits`);

    await this.db.run(
      'INSERT INTO scrape_logs (source, records_found, records_added, status) VALUES (?, ?, ?, ?)',
      ['Permit Scraper', allResults.length, allResults.length, 'Success']
    );

    console.log(`Total permit leads: ${allResults.length}`);
    await this.close();

    return allResults;
  }
}

if (require.main === module) {
  const scraper = new PermitScraper();
  scraper.run().catch(console.error);
}

module.exports = PermitScraper;