const axios = require('axios');
const config = require('../config');
const Database = require('../database');
require('dotenv').config();

class BusinessScraper {
  constructor() {
    this.db = new Database();
    this.serpApiKey = process.env.SERPAPI_KEY;
  }

  async initialize() {
    await this.db.initialize();
  }

  async searchBusinessType(businessType, location = 'Houston, TX') {
    const results = [];

    for (const keyword of businessType.keywords) {
      try {
        const searchQuery = `${keyword} ${location} contact information`;
        console.log(`Searching for: ${searchQuery}`);

        const response = await axios.get('https://serpapi.com/search', {
          params: {
            q: searchQuery,
            location: 'Houston, Texas',
            hl: 'en',
            gl: 'us',
            api_key: this.serpApiKey,
            num: 20
          }
        });

        if (response.data.local_results) {
          for (const result of response.data.local_results) {
            const lead = {
              company_name: result.title,
              phone: result.phone,
              address: result.address,
              city: this.extractCity(result.address),
              website: result.website,
              business_type: businessType.type,
              source: 'SerpAPI Local Search',
              lead_score: this.calculateInitialScore(result, businessType.type)
            };

            if (result.gps_coordinates) {
              lead.coastal_distance = this.calculateCoastalDistance(
                result.gps_coordinates.latitude,
                result.gps_coordinates.longitude
              );
            }

            results.push(lead);
            await this.db.addLead(lead);
          }
        }

        if (response.data.organic_results) {
          for (const result of response.data.organic_results.slice(0, 10)) {
            if (this.isRelevantBusiness(result, businessType)) {
              const lead = {
                company_name: this.extractCompanyName(result.title),
                website: result.link,
                business_type: businessType.type,
                source: 'SerpAPI Organic Search',
                notes: result.snippet,
                lead_score: 40
              };

              results.push(lead);
              await this.db.addLead(lead);
            }
          }
        }

        await this.delay(2000);
      } catch (error) {
        console.error(`Error searching ${businessType.type}:`, error.message);
      }
    }

    return results;
  }

  async searchHighValueProjects() {
    const results = [];
    const searchTerms = [
      'Houston new construction permits 2024',
      'Houston commercial building projects',
      'Houston hurricane damage repairs 2024',
      'Houston hotel construction',
      'Houston hospital expansion',
      'Houston school construction projects',
      'Galveston County construction permits',
      'Houston high-rise development 2024'
    ];

    for (const term of searchTerms) {
      try {
        console.log(`Searching for high-value projects: ${term}`);

        const response = await axios.get('https://serpapi.com/search', {
          params: {
            q: term,
            location: 'Houston, Texas',
            hl: 'en',
            gl: 'us',
            api_key: this.serpApiKey,
            num: 20
          }
        });

        if (response.data.organic_results) {
          for (const result of response.data.organic_results) {
            const projectInfo = this.extractProjectInfo(result);
            if (projectInfo) {
              results.push(projectInfo);
              await this.db.addLead(projectInfo);
            }
          }
        }

        await this.delay(2000);
      } catch (error) {
        console.error(`Error searching projects:`, error.message);
      }
    }

    return results;
  }

  extractProjectInfo(searchResult) {
    const valueMatch = searchResult.snippet?.match(/\$[\d,]+[MmKk]?|\d+\s*(million|Million)/);
    const projectValue = valueMatch ? this.parseProjectValue(valueMatch[0]) : null;

    if (projectValue && projectValue > 500000) {
      return {
        company_name: this.extractCompanyName(searchResult.title),
        website: searchResult.link,
        project_type: 'Construction/Development',
        project_value: projectValue,
        compliance_trigger: 'High-value construction project',
        lead_score: projectValue > 1000000 ? 80 : 60,
        source: 'SerpAPI Project Search',
        notes: searchResult.snippet
      };
    }

    return null;
  }

  parseProjectValue(valueStr) {
    const cleanStr = valueStr.replace(/[$,]/g, '');
    let value = parseFloat(cleanStr.match(/[\d.]+/)[0]);

    if (cleanStr.toLowerCase().includes('m') || cleanStr.toLowerCase().includes('million')) {
      value *= 1000000;
    } else if (cleanStr.toLowerCase().includes('k')) {
      value *= 1000;
    }

    return value;
  }

  calculateCoastalDistance(lat, lng) {
    const galvestonCoords = { lat: 29.3013, lng: -94.7977 };
    const R = 3959;
    const dLat = (galvestonCoords.lat - lat) * Math.PI / 180;
    const dLng = (galvestonCoords.lng - lng) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat * Math.PI / 180) * Math.cos(galvestonCoords.lat * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  calculateInitialScore(business, type) {
    let score = 30;

    if (type === 'glass_suppliers' || type === 'contractors') score += 20;
    if (type === 'developers' || type === 'architects') score += 15;
    if (business.gps_coordinates) {
      const distance = this.calculateCoastalDistance(
        business.gps_coordinates.latitude,
        business.gps_coordinates.longitude
      );
      if (distance < 10) score += 30;
      else if (distance < 30) score += 20;
      else if (distance < 50) score += 10;
    }

    return Math.min(score, 100);
  }

  extractCity(address) {
    const cityMatch = address?.match(/,\s*([^,]+),\s*TX/);
    return cityMatch ? cityMatch[1].trim() : 'Houston';
  }

  extractCompanyName(title) {
    return title.replace(/\s*[\|\-–]\s*.*$/, '').trim();
  }

  isRelevantBusiness(result, businessType) {
    const relevant = businessType.keywords.some(keyword =>
      result.title?.toLowerCase().includes(keyword.toLowerCase()) ||
      result.snippet?.toLowerCase().includes(keyword.toLowerCase())
    );
    return relevant;
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async run() {
    await this.initialize();
    const allResults = [];

    console.log('Starting Houston business scraping...');

    for (const businessType of config.targetBusinessTypes) {
      console.log(`\nScraping ${businessType.type}...`);
      const results = await this.searchBusinessType(businessType);
      allResults.push(...results);
      console.log(`Found ${results.length} ${businessType.type} leads`);
    }

    console.log('\nSearching for high-value projects...');
    const projectResults = await this.searchHighValueProjects();
    allResults.push(...projectResults);
    console.log(`Found ${projectResults.length} project leads`);

    await this.db.run(
      'INSERT INTO scrape_logs (source, records_found, records_added, status) VALUES (?, ?, ?, ?)',
      ['Business Scraper', allResults.length, allResults.length, 'Success']
    );

    console.log(`\nTotal leads found: ${allResults.length}`);
    await this.db.close();

    return allResults;
  }
}

if (require.main === module) {
  const scraper = new BusinessScraper();
  scraper.run().catch(console.error);
}

module.exports = BusinessScraper;