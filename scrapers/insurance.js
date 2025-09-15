const axios = require('axios');
const { chromium } = require('playwright');
const Database = require('../database');
const config = require('../config');
require('dotenv').config();

class InsuranceScraper {
  constructor() {
    this.db = new Database();
    this.browser = null;
    this.page = null;
    this.serpApiKey = process.env.SERPAPI_KEY;
  }

  async initialize() {
    await this.db.initialize();
    this.browser = await chromium.launch({ headless: true });
    this.page = await this.browser.newPage();
  }

  async searchStormDamageCompanies() {
    const results = [];
    const searchTerms = [
      'Houston hurricane damage insurance claims 2023 2024',
      'Houston commercial property storm damage',
      'Galveston hurricane repairs contractors',
      'Houston FEMA disaster recovery projects',
      'Texas windstorm insurance claims Houston',
      'Houston building hurricane repairs',
      'commercial property hurricane damage Houston'
    ];

    for (const term of searchTerms) {
      try {
        console.log(`Searching: ${term}`);

        if (this.serpApiKey && this.serpApiKey !== 'your_serpapi_key_here') {
          const response = await axios.get('https://serpapi.com/search', {
            params: {
              q: term,
              location: 'Houston, Texas',
              hl: 'en',
              gl: 'us',
              api_key: this.serpApiKey,
              num: 15
            }
          });

          if (response.data.organic_results) {
            for (const result of response.data.organic_results) {
              const lead = this.extractInsuranceLead(result);
              if (lead) {
                results.push(lead);
                await this.db.addLead(lead);
              }
            }
          }
        } else {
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

            return results.slice(0, 10);
          });

          for (const result of searchResults) {
            const lead = this.extractInsuranceLead(result);
            if (lead) {
              results.push(lead);
              await this.db.addLead(lead);
            }
          }
        }

        await this.delay(3000);
      } catch (error) {
        console.error(`Error searching insurance leads:`, error.message);
      }
    }

    return results;
  }

  async searchInsuranceAdjusters() {
    const results = [];

    try {
      console.log('Searching for insurance adjusters and restoration companies...');

      const adjusters = [
        'public adjusters Houston TX',
        'commercial insurance adjusters Houston',
        'property insurance adjusters Galveston',
        'storm damage adjusters Houston Texas',
        'hurricane claim adjusters Houston'
      ];

      for (const search of adjusters) {
        if (this.serpApiKey && this.serpApiKey !== 'your_serpapi_key_here') {
          const response = await axios.get('https://serpapi.com/search', {
            params: {
              q: search,
              location: 'Houston, Texas',
              hl: 'en',
              gl: 'us',
              api_key: this.serpApiKey,
              num: 10
            }
          });

          if (response.data.local_results) {
            for (const result of response.data.local_results) {
              const lead = {
                company_name: result.title,
                phone: result.phone,
                address: result.address,
                city: 'Houston',
                business_type: 'insurance_adjuster',
                compliance_trigger: 'Works with storm damage claims',
                lead_score: 75,
                source: 'Insurance Adjuster Search',
                notes: 'Key partner for hurricane glass compliance requirements'
              };

              results.push(lead);
              await this.db.addLead(lead);
            }
          }
        }

        await this.delay(2000);
      }
    } catch (error) {
      console.error('Error searching adjusters:', error.message);
    }

    return results;
  }

  async searchFEMAProjects() {
    const results = [];

    try {
      console.log('Searching for FEMA-funded projects...');

      await this.page.goto('https://www.fema.gov/disaster/disaster-recovery-reform-act-2018/section-1206-grants', {
        waitUntil: 'networkidle',
        timeout: 30000
      });

      const femaData = await this.page.evaluate(() => {
        const text = document.body.innerText;
        const texasRefs = text.match(/Texas[^.]*grant[^.]*|Houston[^.]*fund[^.]*/gi) || [];
        return texasRefs;
      });

      for (const ref of femaData) {
        if (ref.toLowerCase().includes('houston') || ref.toLowerCase().includes('galveston')) {
          const lead = {
            company_name: 'FEMA Grant Recipient',
            project_type: 'FEMA Disaster Recovery',
            compliance_trigger: 'FEMA funding requires code compliance',
            lead_score: 90,
            source: 'FEMA Database',
            notes: ref
          };

          results.push(lead);
          await this.db.addLead(lead);
        }
      }
    } catch (error) {
      console.error('FEMA search error:', error.message);
    }

    return results;
  }

  extractInsuranceLead(result) {
    const insuranceKeywords = [
      'insurance claim', 'storm damage', 'hurricane', 'wind damage',
      'property damage', 'commercial repair', 'restoration', 'rebuild'
    ];

    const hasKeyword = insuranceKeywords.some(kw =>
      (result.snippet?.toLowerCase() || '').includes(kw) ||
      (result.title?.toLowerCase() || '').includes(kw)
    );

    if (hasKeyword) {
      const valueMatch = (result.snippet || '').match(/\$[\d,]+[MmKk]?|\d+\s*million/);
      const projectValue = valueMatch ? this.parseValue(valueMatch[0]) : 0;

      return {
        company_name: this.extractCompanyName(result.title || 'Unknown Company'),
        website: result.link || result.url,
        project_type: 'Insurance/Storm Recovery',
        project_value: projectValue,
        compliance_trigger: 'Insurance claim - requires compliant materials',
        lead_score: projectValue > 1000000 ? 95 : 70,
        source: 'Insurance/Storm Damage Search',
        notes: (result.snippet || '').substring(0, 500)
      };
    }

    return null;
  }

  extractCompanyName(text) {
    const cleaned = text.replace(/\s*[\|\-–]\s*.*$/, '');
    const patterns = [
      /([A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+)*)\s+(?:LLC|Inc|Corp|Company)/,
      /^([A-Z][A-Za-z]+(?:\s+[A-Z][A-Za-z]+)*)/
    ];

    for (const pattern of patterns) {
      const match = cleaned.match(pattern);
      if (match) return match[1];
    }

    return cleaned.substring(0, 50);
  }

  parseValue(valueStr) {
    const cleanStr = valueStr.replace(/[$,]/g, '');
    let value = parseFloat(cleanStr.match(/[\d.]+/)?.[0] || 0);

    if (cleanStr.toLowerCase().includes('m') || cleanStr.toLowerCase().includes('million')) {
      value *= 1000000;
    } else if (cleanStr.toLowerCase().includes('k')) {
      value *= 1000;
    }

    return value;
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

    console.log('Starting insurance and storm damage lead generation...\n');

    const stormDamageLeads = await this.searchStormDamageCompanies();
    allResults.push(...stormDamageLeads);
    console.log(`Found ${stormDamageLeads.length} storm damage leads`);

    const adjusterLeads = await this.searchInsuranceAdjusters();
    allResults.push(...adjusterLeads);
    console.log(`Found ${adjusterLeads.length} insurance adjuster leads`);

    const femaLeads = await this.searchFEMAProjects();
    allResults.push(...femaLeads);
    console.log(`Found ${femaLeads.length} FEMA project leads`);

    await this.db.run(
      'INSERT INTO scrape_logs (source, records_found, records_added, status) VALUES (?, ?, ?, ?)',
      ['Insurance Scraper', allResults.length, allResults.length, 'Success']
    );

    console.log(`\nTotal insurance-related leads: ${allResults.length}`);
    await this.close();

    return allResults;
  }
}

if (require.main === module) {
  const scraper = new InsuranceScraper();
  scraper.run().catch(console.error);
}

module.exports = InsuranceScraper;