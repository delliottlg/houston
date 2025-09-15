const BusinessScraper = require('./scrapers/businesses');
const PermitScraper = require('./scrapers/permits');
const InsuranceScraper = require('./scrapers/insurance');
const EmailGenerator = require('./email-generator');
const LeadAnalyzer = require('./analyze');
const ExportManager = require('./export');
const Database = require('./database');
require('dotenv').config();

class HoustonLeadGenerator {
  constructor() {
    this.db = new Database();
    this.stats = {
      startTime: Date.now(),
      leadsGenerated: 0,
      emailsCreated: 0,
      errors: []
    };
  }

  async initialize() {
    console.log(`
╔══════════════════════════════════════════════════════════════╗
║     HOUSTON HURRICANE GLASS LEAD GENERATION SYSTEM          ║
║           Glass Strategies - Safety Plus II™                ║
╚══════════════════════════════════════════════════════════════╝

Target: Houston/Galveston Coastal Region
Product: Miami-Dade Certified Hurricane Glass
Mission: Generate 2,000+ qualified leads

Starting lead generation at ${new Date().toLocaleString()}...
`);

    await this.db.initialize();
  }

  async runScrapers() {
    console.log('\n═══════════════════════════════════════════════════════');
    console.log('PHASE 1: DATA COLLECTION');
    console.log('═══════════════════════════════════════════════════════\n');

    const scrapers = [
      { name: 'Business & Contractor Scraper', class: BusinessScraper },
      { name: 'Permit & Construction Scraper', class: PermitScraper },
      { name: 'Insurance & Storm Damage Scraper', class: InsuranceScraper }
    ];

    const results = {
      businesses: 0,
      permits: 0,
      insurance: 0
    };

    for (const scraperConfig of scrapers) {
      try {
        console.log(`\n▶ Running ${scraperConfig.name}...`);
        console.log('─'.repeat(50));

        const scraper = new scraperConfig.class();
        const leads = await scraper.run();

        if (scraperConfig.name.includes('Business')) {
          results.businesses = leads.length;
        } else if (scraperConfig.name.includes('Permit')) {
          results.permits = leads.length;
        } else if (scraperConfig.name.includes('Insurance')) {
          results.insurance = leads.length;
        }

        this.stats.leadsGenerated += leads.length;
        console.log(`✓ Completed: ${leads.length} leads found`);

      } catch (error) {
        console.error(`✗ Error in ${scraperConfig.name}:`, error.message);
        this.stats.errors.push({ scraper: scraperConfig.name, error: error.message });
      }
    }

    return results;
  }

  async analyzeAndScore() {
    console.log('\n═══════════════════════════════════════════════════════');
    console.log('PHASE 2: LEAD ANALYSIS & SCORING');
    console.log('═══════════════════════════════════════════════════════\n');

    try {
      const analyzer = new LeadAnalyzer();
      await analyzer.initialize();

      console.log('▶ Calculating lead scores...');
      const updated = await analyzer.updateAllLeadScores();
      console.log(`✓ Scored ${updated} leads`);

      console.log('\n▶ Generating analytics report...');
      const report = await analyzer.generateReport();

      await analyzer.close();

      return report;
    } catch (error) {
      console.error('✗ Error in analysis:', error.message);
      this.stats.errors.push({ phase: 'analysis', error: error.message });
    }
  }

  async generateEmails() {
    console.log('\n═══════════════════════════════════════════════════════');
    console.log('PHASE 3: EMAIL CAMPAIGN GENERATION');
    console.log('═══════════════════════════════════════════════════════\n');

    try {
      const generator = new EmailGenerator();
      await generator.initialize();

      console.log('▶ Generating personalized emails...');
      const emails = await generator.generateEmailsForLeads(100);
      this.stats.emailsCreated = emails.length;

      console.log(`✓ Generated ${emails.length} personalized emails`);

      const highPriority = emails.filter(e => {
        const factors = JSON.parse(e.personalization_factors);
        return factors.score >= 70;
      });

      console.log(`  • High-priority emails: ${highPriority.length}`);
      console.log(`  • Medium-priority emails: ${emails.length - highPriority.length}`);

      await generator.close();

      return emails;
    } catch (error) {
      console.error('✗ Error generating emails:', error.message);
      this.stats.errors.push({ phase: 'email', error: error.message });
    }
  }

  async exportData() {
    console.log('\n═══════════════════════════════════════════════════════');
    console.log('PHASE 4: DATA EXPORT');
    console.log('═══════════════════════════════════════════════════════\n');

    try {
      const exporter = new ExportManager();
      await exporter.initialize();

      console.log('▶ Exporting lead data...');
      const exports = await exporter.run();

      await exporter.close();

      return exports;
    } catch (error) {
      console.error('✗ Error exporting data:', error.message);
      this.stats.errors.push({ phase: 'export', error: error.message });
    }
  }

  async generateFinalReport() {
    const duration = Math.round((Date.now() - this.stats.startTime) / 1000);
    const minutes = Math.floor(duration / 60);
    const seconds = duration % 60;

    const finalStats = await this.db.get(`
      SELECT
        COUNT(*) as total,
        COUNT(CASE WHEN lead_score >= 70 THEN 1 END) as high_value,
        COUNT(CASE WHEN email IS NOT NULL THEN 1 END) as with_email,
        COUNT(CASE WHEN phone IS NOT NULL THEN 1 END) as with_phone,
        AVG(lead_score) as avg_score
      FROM leads
    `);

    const report = `
╔══════════════════════════════════════════════════════════════╗
║                    FINAL EXECUTION REPORT                    ║
╚══════════════════════════════════════════════════════════════╝

EXECUTION TIME: ${minutes}m ${seconds}s
COMPLETION: ${new Date().toLocaleString()}

LEAD GENERATION RESULTS
───────────────────────
Total Leads Generated: ${finalStats.total}
High-Value Leads (70+): ${finalStats.high_value}
Average Lead Score: ${Math.round(finalStats.avg_score)}
Leads with Email: ${finalStats.with_email} (${Math.round(finalStats.with_email / finalStats.total * 100)}%)
Leads with Phone: ${finalStats.with_phone} (${Math.round(finalStats.with_phone / finalStats.total * 100)}%)

EMAIL CAMPAIGN
──────────────
Emails Generated: ${this.stats.emailsCreated}
Ready for Deployment: YES

DATA EXPORTS
────────────
✓ Full lead database (CSV & JSON)
✓ High-value segment
✓ Email campaign list
✓ Executive summary

ERRORS & WARNINGS
─────────────────
${this.stats.errors.length === 0 ? '✓ No errors encountered' : this.stats.errors.map(e => `✗ ${e.phase || e.scraper}: ${e.error}`).join('\n')}

NEXT STEPS
──────────
1. Review high-value leads in exports/
2. Deploy email campaign to top 100 leads
3. Assign sales team to phone outreach
4. Schedule follow-up scraping for next week

═══════════════════════════════════════════════════════════════
             Glass Strategies Lead Generation System
                    Houston Operation Complete
═══════════════════════════════════════════════════════════════
`;

    return report;
  }

  async close() {
    await this.db.close();
  }

  async run() {
    try {
      await this.initialize();

      await this.runScrapers();

      await this.analyzeAndScore();

      await this.generateEmails();

      await this.exportData();

      const finalReport = await this.generateFinalReport();
      console.log(finalReport);

      await this.close();

      return {
        success: true,
        stats: this.stats,
        report: finalReport
      };

    } catch (error) {
      console.error('\n✗ CRITICAL ERROR:', error.message);
      this.stats.errors.push({ phase: 'main', error: error.message });

      await this.close();

      return {
        success: false,
        stats: this.stats,
        error: error.message
      };
    }
  }
}

if (require.main === module) {
  const generator = new HoustonLeadGenerator();
  generator.run()
    .then(result => {
      if (result.success) {
        console.log('\n✓ Lead generation completed successfully!');
      } else {
        console.log('\n✗ Lead generation completed with errors.');
      }
      process.exit(result.success ? 0 : 1);
    })
    .catch(error => {
      console.error('\n✗ Fatal error:', error);
      process.exit(1);
    });
}

module.exports = HoustonLeadGenerator;