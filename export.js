const fs = require('fs').promises;
const path = require('path');
const createCsvWriter = require('csv-writer').createObjectCsvWriter;
const Database = require('./database');

class ExportManager {
  constructor() {
    this.db = new Database();
    this.exportPath = './exports';
  }

  async initialize() {
    await this.db.initialize();
    await fs.mkdir(this.exportPath, { recursive: true });
  }

  async exportToCSV(filename = null) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    const csvFilename = filename || `houston_leads_${timestamp}.csv`;
    const filepath = path.join(this.exportPath, csvFilename);

    const leads = await this.db.all('SELECT * FROM leads ORDER BY lead_score DESC');

    const csvWriter = createCsvWriter({
      path: filepath,
      header: [
        { id: 'id', title: 'ID' },
        { id: 'company_name', title: 'Company Name' },
        { id: 'contact_name', title: 'Contact Name' },
        { id: 'email', title: 'Email' },
        { id: 'phone', title: 'Phone' },
        { id: 'address', title: 'Address' },
        { id: 'city', title: 'City' },
        { id: 'state', title: 'State' },
        { id: 'zip', title: 'ZIP' },
        { id: 'business_type', title: 'Business Type' },
        { id: 'sector', title: 'Sector' },
        { id: 'website', title: 'Website' },
        { id: 'linkedin_url', title: 'LinkedIn' },
        { id: 'coastal_distance', title: 'Coastal Distance (miles)' },
        { id: 'project_type', title: 'Project Type' },
        { id: 'project_value', title: 'Project Value ($)' },
        { id: 'permit_number', title: 'Permit Number' },
        { id: 'permit_date', title: 'Permit Date' },
        { id: 'compliance_trigger', title: 'Compliance Trigger' },
        { id: 'lead_score', title: 'Lead Score' },
        { id: 'source', title: 'Source' },
        { id: 'notes', title: 'Notes' },
        { id: 'created_at', title: 'Created Date' },
        { id: 'contacted', title: 'Contacted' },
        { id: 'response_status', title: 'Response Status' }
      ]
    });

    await csvWriter.writeRecords(leads);

    return { filepath, count: leads.length };
  }

  async exportHighValueLeads() {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    const filepath = path.join(this.exportPath, `high_value_leads_${timestamp}.csv`);

    const leads = await this.db.all(
      'SELECT * FROM leads WHERE lead_score >= 70 ORDER BY lead_score DESC'
    );

    const csvWriter = createCsvWriter({
      path: filepath,
      header: [
        { id: 'company_name', title: 'Company' },
        { id: 'lead_score', title: 'Score' },
        { id: 'project_value', title: 'Project Value' },
        { id: 'coastal_distance', title: 'Coast Distance' },
        { id: 'compliance_trigger', title: 'Trigger' },
        { id: 'email', title: 'Email' },
        { id: 'phone', title: 'Phone' },
        { id: 'city', title: 'City' },
        { id: 'business_type', title: 'Type' }
      ]
    });

    await csvWriter.writeRecords(leads);

    return { filepath, count: leads.length };
  }

  async exportEmailCampaign() {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    const filepath = path.join(this.exportPath, `email_campaign_${timestamp}.csv`);

    const leads = await this.db.all(`
      SELECT l.*, e.subject, e.body
      FROM leads l
      LEFT JOIN email_templates e ON l.id = e.lead_id
      WHERE l.contacted = 0 AND l.lead_score >= 50
      ORDER BY l.lead_score DESC
      LIMIT 500
    `);

    const csvWriter = createCsvWriter({
      path: filepath,
      header: [
        { id: 'company_name', title: 'Company' },
        { id: 'email', title: 'Email' },
        { id: 'contact_name', title: 'Contact' },
        { id: 'subject', title: 'Email Subject' },
        { id: 'lead_score', title: 'Priority Score' },
        { id: 'city', title: 'City' },
        { id: 'compliance_trigger', title: 'Compliance Issue' }
      ]
    });

    await csvWriter.writeRecords(leads);

    return { filepath, count: leads.length };
  }

  async exportJSON() {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    const filepath = path.join(this.exportPath, `houston_leads_${timestamp}.json`);

    const data = {
      export_date: new Date().toISOString(),
      statistics: await this.getExportStats(),
      leads: await this.db.all('SELECT * FROM leads ORDER BY lead_score DESC'),
      email_templates: await this.db.all('SELECT * FROM email_templates LIMIT 100')
    };

    await fs.writeFile(filepath, JSON.stringify(data, null, 2));

    return { filepath, count: data.leads.length };
  }

  async getExportStats() {
    const total = await this.db.get('SELECT COUNT(*) as count FROM leads');
    const highValue = await this.db.get('SELECT COUNT(*) as count FROM leads WHERE lead_score >= 70');
    const withEmail = await this.db.get('SELECT COUNT(*) as count FROM leads WHERE email IS NOT NULL');
    const withPhone = await this.db.get('SELECT COUNT(*) as count FROM leads WHERE phone IS NOT NULL');
    const contacted = await this.db.get('SELECT COUNT(*) as count FROM leads WHERE contacted = 1');

    return {
      total_leads: total.count,
      high_value_leads: highValue.count,
      leads_with_email: withEmail.count,
      leads_with_phone: withPhone.count,
      contacted_leads: contacted.count,
      contact_rate: total.count > 0 ? Math.round((contacted.count / total.count) * 100) : 0
    };
  }

  async exportSegmented() {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    const segments = {
      contractors: await this.db.all("SELECT * FROM leads WHERE business_type = 'contractors'"),
      developers: await this.db.all("SELECT * FROM leads WHERE business_type = 'developers'"),
      architects: await this.db.all("SELECT * FROM leads WHERE business_type = 'architects'"),
      glass_suppliers: await this.db.all("SELECT * FROM leads WHERE business_type = 'glass_suppliers'"),
      insurance: await this.db.all("SELECT * FROM leads WHERE business_type LIKE '%insurance%'"),
      coastal_urgent: await this.db.all("SELECT * FROM leads WHERE coastal_distance < 10"),
      high_value_projects: await this.db.all("SELECT * FROM leads WHERE project_value > 1000000")
    };

    const results = [];

    for (const [segment, data] of Object.entries(segments)) {
      if (data.length > 0) {
        const filepath = path.join(this.exportPath, `segment_${segment}_${timestamp}.csv`);

        const csvWriter = createCsvWriter({
          path: filepath,
          header: [
            { id: 'company_name', title: 'Company' },
            { id: 'email', title: 'Email' },
            { id: 'phone', title: 'Phone' },
            { id: 'lead_score', title: 'Score' },
            { id: 'city', title: 'City' },
            { id: 'project_value', title: 'Value' },
            { id: 'compliance_trigger', title: 'Trigger' }
          ]
        });

        await csvWriter.writeRecords(data);
        results.push({ segment, filepath, count: data.length });
      }
    }

    return results;
  }

  async generateExecutiveSummary() {
    const stats = await this.getExportStats();
    const topLeads = await this.db.all(
      'SELECT company_name, lead_score, project_value, city FROM leads ORDER BY lead_score DESC LIMIT 5'
    );

    const summary = `
HOUSTON HURRICANE GLASS LEADS - EXECUTIVE SUMMARY
Generated: ${new Date().toLocaleString()}
==================================================

KEY METRICS
-----------
Total Qualified Leads: ${stats.total_leads}
High-Priority Leads (70+ score): ${stats.high_value_leads}
Email Coverage: ${Math.round((stats.leads_with_email / stats.total_leads) * 100)}%
Phone Coverage: ${Math.round((stats.leads_with_phone / stats.total_leads) * 100)}%

TOP 5 OPPORTUNITIES
-------------------
${topLeads.map((lead, i) =>
  `${i + 1}. ${lead.company_name} (${lead.city})
   Score: ${lead.lead_score} | Value: $${(lead.project_value || 0).toLocaleString()}`
).join('\n\n')}

RECOMMENDED IMMEDIATE ACTIONS
-----------------------------
1. Contact all ${stats.high_value_leads} high-priority leads within 24 hours
2. Deploy email campaign to ${stats.leads_with_email} verified email addresses
3. Assign sales team to call ${stats.leads_with_phone} phone-verified leads
4. Schedule follow-ups for partially qualified leads

COMPLIANCE URGENCY FACTORS
--------------------------
• Hurricane season active (June-November)
• New Texas building codes in effect
• Insurance requirements tightening Q4 2024
• FEMA grant deadlines approaching

VALUE PROPOSITION REMINDER
-------------------------
Safety Plus II™ advantages:
• Miami-Dade certified (NOA #16-0708.02)
• Immediate availability
• Competitive pricing vs. Florida suppliers
• Full compliance documentation included

==================================================
For detailed lead lists, see accompanying CSV files.
`;

    const filepath = path.join(this.exportPath, `executive_summary_${new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)}.txt`);
    await fs.writeFile(filepath, summary);

    return { filepath, summary };
  }

  async close() {
    await this.db.close();
  }

  async run() {
    await this.initialize();

    console.log('Starting data export...\n');

    const mainExport = await this.exportToCSV();
    console.log(`✓ Main CSV export: ${mainExport.count} leads → ${mainExport.filepath}`);

    const highValueExport = await this.exportHighValueLeads();
    console.log(`✓ High-value leads: ${highValueExport.count} leads → ${highValueExport.filepath}`);

    const emailExport = await this.exportEmailCampaign();
    console.log(`✓ Email campaign: ${emailExport.count} leads → ${emailExport.filepath}`);

    const jsonExport = await this.exportJSON();
    console.log(`✓ JSON backup: ${jsonExport.count} leads → ${jsonExport.filepath}`);

    const segments = await this.exportSegmented();
    console.log('\n✓ Segmented exports:');
    segments.forEach(s => console.log(`  - ${s.segment}: ${s.count} leads`));

    const summary = await this.generateExecutiveSummary();
    console.log(`\n✓ Executive summary → ${summary.filepath}`);

    await this.close();

    return {
      exports: [mainExport, highValueExport, emailExport, jsonExport],
      segments,
      summary: summary.summary
    };
  }
}

if (require.main === module) {
  const exporter = new ExportManager();
  exporter.run().catch(console.error);
}

module.exports = ExportManager;