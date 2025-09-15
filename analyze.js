const Database = require('./database');
const config = require('./config');

class LeadAnalyzer {
  constructor() {
    this.db = new Database();
  }

  async initialize() {
    await this.db.initialize();
  }

  calculateLeadScore(lead) {
    let score = 0;

    if (lead.project_value) {
      if (lead.project_value > 5000000) score += 40;
      else if (lead.project_value > 1000000) score += 30;
      else if (lead.project_value > 500000) score += 20;
      else if (lead.project_value > 100000) score += 10;
    }

    if (lead.coastal_distance) {
      if (lead.coastal_distance < 5) score += 30;
      else if (lead.coastal_distance < 10) score += 25;
      else if (lead.coastal_distance < 20) score += 20;
      else if (lead.coastal_distance < 30) score += 15;
      else if (lead.coastal_distance < 50) score += 10;
    }

    const highValueTypes = ['glass_suppliers', 'contractors', 'developers', 'architects'];
    if (highValueTypes.includes(lead.business_type)) {
      score += 15;
    }

    const mediumValueTypes = ['insurance_adjusters', 'property_managers', 'restoration_companies'];
    if (mediumValueTypes.includes(lead.business_type)) {
      score += 10;
    }

    if (lead.compliance_trigger) {
      if (lead.compliance_trigger.includes('insurance')) score += 20;
      if (lead.compliance_trigger.includes('permit')) score += 15;
      if (lead.compliance_trigger.includes('FEMA')) score += 25;
      if (lead.compliance_trigger.includes('storm damage')) score += 20;
      if (lead.compliance_trigger.includes('hurricane')) score += 15;
    }

    const highValueSectors = ['hospitals', 'hotels', 'government_buildings', 'schools'];
    if (highValueSectors.includes(lead.sector)) {
      score += 20;
    }

    if (lead.permit_date) {
      const daysOld = Math.floor((Date.now() - new Date(lead.permit_date)) / (1000 * 60 * 60 * 24));
      if (daysOld < 30) score += 15;
      else if (daysOld < 60) score += 10;
      else if (daysOld < 90) score += 5;
    }

    const hurricaneCities = config.houston.hurricaneZones;
    if (hurricaneCities.includes(lead.city)) {
      score += 10;
    }

    if (lead.email && lead.email.includes('@')) {
      score += 5;
    }

    if (lead.phone) {
      score += 5;
    }

    if (lead.contact_name) {
      score += 10;
    }

    return Math.min(score, 100);
  }

  async updateAllLeadScores() {
    const leads = await this.db.all('SELECT * FROM leads');
    let updated = 0;

    for (const lead of leads) {
      const newScore = this.calculateLeadScore(lead);
      if (newScore !== lead.lead_score) {
        await this.db.run(
          'UPDATE leads SET lead_score = ? WHERE id = ?',
          [newScore, lead.id]
        );
        updated++;
      }
    }

    return updated;
  }

  async getLeadStats() {
    const stats = {
      total: 0,
      byScore: {
        high: 0,
        medium: 0,
        low: 0
      },
      byType: {},
      bySector: {},
      byCity: {},
      bySource: {},
      withEmail: 0,
      withPhone: 0,
      contacted: 0,
      averageScore: 0,
      averageProjectValue: 0,
      averageCoastalDistance: 0
    };

    const leads = await this.db.all('SELECT * FROM leads');
    stats.total = leads.length;

    let totalScore = 0;
    let totalValue = 0;
    let valueCount = 0;
    let totalDistance = 0;
    let distanceCount = 0;

    for (const lead of leads) {
      if (lead.lead_score >= 70) stats.byScore.high++;
      else if (lead.lead_score >= 40) stats.byScore.medium++;
      else stats.byScore.low++;

      stats.byType[lead.business_type] = (stats.byType[lead.business_type] || 0) + 1;
      stats.bySector[lead.sector] = (stats.bySector[lead.sector] || 0) + 1;
      stats.byCity[lead.city] = (stats.byCity[lead.city] || 0) + 1;
      stats.bySource[lead.source] = (stats.bySource[lead.source] || 0) + 1;

      if (lead.email) stats.withEmail++;
      if (lead.phone) stats.withPhone++;
      if (lead.contacted) stats.contacted++;

      totalScore += lead.lead_score || 0;

      if (lead.project_value) {
        totalValue += lead.project_value;
        valueCount++;
      }

      if (lead.coastal_distance) {
        totalDistance += lead.coastal_distance;
        distanceCount++;
      }
    }

    stats.averageScore = stats.total > 0 ? Math.round(totalScore / stats.total) : 0;
    stats.averageProjectValue = valueCount > 0 ? Math.round(totalValue / valueCount) : 0;
    stats.averageCoastalDistance = distanceCount > 0 ? Math.round(totalDistance / distanceCount) : 0;

    return stats;
  }

  async getTopLeads(limit = 20) {
    return this.db.all(
      `SELECT * FROM leads
       WHERE contacted = 0
       ORDER BY lead_score DESC, project_value DESC
       LIMIT ?`,
      [limit]
    );
  }

  async getLeadsByUrgency() {
    const urgent = await this.db.all(
      `SELECT * FROM leads
       WHERE lead_score >= 80
       AND contacted = 0
       AND (compliance_trigger LIKE '%insurance%'
            OR compliance_trigger LIKE '%FEMA%'
            OR coastal_distance < 10)
       ORDER BY lead_score DESC`
    );

    const high = await this.db.all(
      `SELECT * FROM leads
       WHERE lead_score BETWEEN 60 AND 79
       AND contacted = 0
       ORDER BY lead_score DESC`
    );

    const medium = await this.db.all(
      `SELECT * FROM leads
       WHERE lead_score BETWEEN 40 AND 59
       AND contacted = 0
       ORDER BY lead_score DESC`
    );

    return { urgent, high, medium };
  }

  async findDuplicates() {
    const duplicates = await this.db.all(
      `SELECT company_name, COUNT(*) as count, GROUP_CONCAT(id) as ids
       FROM leads
       GROUP BY company_name
       HAVING COUNT(*) > 1`
    );

    return duplicates;
  }

  async enrichLead(leadId) {
    const lead = await this.db.get('SELECT * FROM leads WHERE id = ?', [leadId]);
    if (!lead) return null;

    const enriched = { ...lead };

    if (!enriched.coastal_distance && enriched.city) {
      const cityDistances = {
        'Houston': 30,
        'Galveston': 0,
        'League City': 15,
        'Texas City': 10,
        'Baytown': 25,
        'Pasadena': 28,
        'Clear Lake': 18,
        'Pearland': 35,
        'Friendswood': 30,
        'Kemah': 5,
        'Seabrook': 8,
        'La Porte': 20,
        'Deer Park': 22,
        'Dickinson': 12
      };

      enriched.coastal_distance = cityDistances[enriched.city] || 40;
    }

    if (!enriched.lead_score) {
      enriched.lead_score = this.calculateLeadScore(enriched);
    }

    if (!enriched.compliance_trigger && enriched.project_type) {
      if (enriched.project_type.includes('permit')) {
        enriched.compliance_trigger = 'Active building permit';
      } else if (enriched.project_type.includes('insurance')) {
        enriched.compliance_trigger = 'Insurance claim - requires compliant materials';
      }
    }

    await this.db.run(
      `UPDATE leads
       SET coastal_distance = ?, lead_score = ?, compliance_trigger = ?
       WHERE id = ?`,
      [enriched.coastal_distance, enriched.lead_score, enriched.compliance_trigger, leadId]
    );

    return enriched;
  }

  async generateReport() {
    const stats = await this.getLeadStats();
    const topLeads = await this.getTopLeads(10);
    const urgencyGroups = await this.getLeadsByUrgency();

    const report = `
HOUSTON HURRICANE GLASS LEAD GENERATION REPORT
Generated: ${new Date().toLocaleString()}
================================================

OVERVIEW STATISTICS
-------------------
Total Leads: ${stats.total}
Average Lead Score: ${stats.averageScore}/100
High-Value Leads (70+): ${stats.byScore.high}
Medium-Value Leads (40-69): ${stats.byScore.medium}
Low-Value Leads (<40): ${stats.byScore.low}

Leads with Email: ${stats.withEmail} (${Math.round(stats.withEmail / stats.total * 100)}%)
Leads with Phone: ${stats.withPhone} (${Math.round(stats.withPhone / stats.total * 100)}%)
Already Contacted: ${stats.contacted}

PROJECT METRICS
---------------
Average Project Value: $${stats.averageProjectValue.toLocaleString()}
Average Coastal Distance: ${stats.averageCoastalDistance} miles

LEAD DISTRIBUTION BY TYPE
-------------------------
${Object.entries(stats.byType)
  .sort((a, b) => b[1] - a[1])
  .map(([type, count]) => `${type}: ${count}`)
  .join('\n')}

TOP CITIES
----------
${Object.entries(stats.byCity)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 10)
  .map(([city, count]) => `${city}: ${count}`)
  .join('\n')}

URGENT ACTION REQUIRED (${urgencyGroups.urgent.length} leads)
------------------------------------------------------
These leads require immediate attention due to:
- Insurance compliance deadlines
- FEMA requirements
- Extreme coastal proximity (<10 miles)
- Lead scores 80+

${urgencyGroups.urgent.slice(0, 5).map(lead =>
  `• ${lead.company_name} (Score: ${lead.lead_score}) - ${lead.compliance_trigger || 'High priority'}`
).join('\n')}

TOP 10 OVERALL LEADS
--------------------
${topLeads.map((lead, i) =>
  `${i + 1}. ${lead.company_name}
   Score: ${lead.lead_score} | Value: $${(lead.project_value || 0).toLocaleString()}
   Type: ${lead.business_type} | City: ${lead.city}
   ${lead.compliance_trigger || 'General opportunity'}`
).join('\n\n')}

RECOMMENDED ACTIONS
------------------
1. Immediately contact all ${urgencyGroups.urgent.length} urgent leads
2. Prioritize ${stats.byScore.high} high-value leads for this week
3. Focus on ${stats.byType.glass_suppliers || 0} glass suppliers for partnership opportunities
4. Target ${stats.byType.contractors || 0} contractors before hurricane season

DATA QUALITY NOTES
-----------------
- ${Math.round((stats.withEmail / stats.total) * 100)}% of leads have email addresses
- ${Math.round((stats.withPhone / stats.total) * 100)}% of leads have phone numbers
- Consider enrichment for ${stats.total - stats.withEmail} leads missing contact info

================================================
End of Report
`;

    return report;
  }

  async close() {
    await this.db.close();
  }

  async run() {
    await this.initialize();

    console.log('Analyzing and scoring leads...\n');

    const updated = await this.updateAllLeadScores();
    console.log(`Updated scores for ${updated} leads`);

    const report = await this.generateReport();
    console.log(report);

    await this.close();

    return report;
  }
}

if (require.main === module) {
  const analyzer = new LeadAnalyzer();
  analyzer.run().catch(console.error);
}

module.exports = LeadAnalyzer;