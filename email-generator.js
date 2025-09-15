const Database = require('./database');
const config = require('./config');

class EmailGenerator {
  constructor() {
    this.db = new Database();
  }

  async initialize() {
    await this.db.initialize();
  }

  generateSubjectLine(lead) {
    const subjectTemplates = [
      {
        condition: lead.project_value > 1000000,
        subject: `Critical: Miami-Dade Glass Certification Required for Your ${this.formatValue(lead.project_value)} Project`
      },
      {
        condition: lead.compliance_trigger?.includes('insurance'),
        subject: `Insurance Compliance Alert: Hurricane Glass Requirements for ${lead.company_name}`
      },
      {
        condition: lead.compliance_trigger?.includes('permit'),
        subject: `Urgent: Building Permit Glass Requirements - ${lead.city || 'Houston'} Code Update`
      },
      {
        condition: lead.coastal_distance < 10,
        subject: `Coastal Construction Alert: New Hurricane Glass Mandates Within ${Math.round(lead.coastal_distance)} Miles`
      },
      {
        condition: lead.business_type === 'glass_suppliers',
        subject: `Partnership Opportunity: Miami-Dade Certified Safety Plus II™ for Your Clients`
      },
      {
        condition: lead.business_type === 'contractors',
        subject: `Avoid Project Delays: Hurricane Glass Compliance for ${lead.city || 'Houston'} Construction`
      },
      {
        condition: lead.business_type === 'architects',
        subject: `Design Specification Update: Miami-Dade Hurricane Glass Now Required`
      },
      {
        condition: true,
        subject: `Important: Hurricane Glass Code Changes Affecting ${lead.city || 'Houston'} Projects`
      }
    ];

    const template = subjectTemplates.find(t => t.condition);
    return template.subject;
  }

  generateEmailBody(lead) {
    const intro = this.generateIntro(lead);
    const problemSection = this.generateProblemSection(lead);
    const solutionSection = this.generateSolutionSection(lead);
    const urgencySection = this.generateUrgencySection(lead);
    const cta = this.generateCTA(lead);
    const signature = this.generateSignature();

    return `${intro}

${problemSection}

${solutionSection}

${urgencySection}

${cta}

${signature}`;
  }

  generateIntro(lead) {
    const intros = {
      high_value: `Dear ${lead.contact_name || 'Construction Professional'},

I noticed your ${this.formatValue(lead.project_value)} project in ${lead.city || 'Houston'} and wanted to alert you to critical hurricane glass requirements that could impact your timeline and budget.`,

      insurance_related: `Dear ${lead.contact_name || 'Property Manager'},

Following recent storm damage claims in the Houston area, insurance carriers are now mandating Miami-Dade certified hurricane glass for coverage renewal. This directly affects your property${lead.address ? ' at ' + lead.address : ''}.`,

      permit_based: `Dear ${lead.contact_name || 'Developer'},

Your recent permit application${lead.permit_number ? ' (#' + lead.permit_number + ')' : ''} triggers new hurricane glass compliance requirements under updated ${lead.city || 'Houston'} building codes.`,

      coastal: `Dear ${lead.contact_name || 'Building Owner'},

As a property located just ${Math.round(lead.coastal_distance)} miles from the coast, your building falls within the mandatory hurricane glass installation zone established by recent Texas legislation.`,

      supplier_partner: `Dear ${lead.contact_name || 'Glass Industry Partner'},

As a leading glass supplier in ${lead.city || 'Houston'}, you're likely fielding increased requests for Miami-Dade certified hurricane glass. We can help you meet this demand with our Safety Plus II™ product line.`,

      default: `Dear ${lead.contact_name || 'Building Professional'},

Recent changes to hurricane safety codes in the ${lead.city || 'Houston'} area require immediate attention for your construction and renovation projects.`
    };

    if (lead.project_value > 1000000) return intros.high_value;
    if (lead.compliance_trigger?.includes('insurance')) return intros.insurance_related;
    if (lead.permit_number) return intros.permit_based;
    if (lead.coastal_distance && lead.coastal_distance < 15) return intros.coastal;
    if (lead.business_type === 'glass_suppliers') return intros.supplier_partner;

    return intros.default;
  }

  generateProblemSection(lead) {
    const problems = [];

    if (lead.project_value > 500000) {
      problems.push(`• Projects over $500,000 face automatic inspection failures without certified glass`);
    }

    if (lead.coastal_distance < 30) {
      problems.push(`• Properties within 30 miles of coast must meet FEMA wind resistance standards`);
    }

    if (lead.compliance_trigger?.includes('insurance')) {
      problems.push(`• Insurance carriers denying claims for non-compliant glass installations`);
      problems.push(`• Premium increases of 15-30% for buildings without certified hurricane glass`);
    }

    if (lead.business_type === 'contractors') {
      problems.push(`• Contractors liable for retrofit costs if non-compliant glass is installed`);
      problems.push(`• Stop-work orders issued for projects using non-certified materials`);
    }

    if (problems.length === 0) {
      problems.push(`• Non-compliance results in project delays averaging 4-6 weeks`);
      problems.push(`• Retrofit costs 3x higher than initial installation with certified glass`);
    }

    return `THE COMPLIANCE CHALLENGE:
${problems.join('\n')}`;
  }

  generateSolutionSection(lead) {
    return `OUR SOLUTION - SAFETY PLUS II™:
• Miami-Dade County certified (NOA #16-0708.02)
• Exceeds ANSI Z97.1 and 16 CFR 1201 standards
• Immediate availability for Houston-area projects
• ${lead.business_type === 'glass_suppliers' ? 'Wholesale pricing and partner program available' : 'Competitive pricing with contractor discounts'}
• Technical support for specification and installation
• Documentation package for permits and insurance`;
  }

  generateUrgencySection(lead) {
    const urgencyFactors = [];
    const currentMonth = new Date().getMonth();

    if (currentMonth >= 4 && currentMonth <= 10) {
      urgencyFactors.push('🌀 Hurricane season is NOW - installations needed before next storm');
    }

    if (lead.permit_date) {
      const permitAge = Math.floor((Date.now() - new Date(lead.permit_date)) / (1000 * 60 * 60 * 24));
      if (permitAge < 30) {
        urgencyFactors.push(`⏰ Your permit was issued ${permitAge} days ago - compliance window closing`);
      }
    }

    if (lead.project_value > 1000000) {
      urgencyFactors.push('💰 Protect your investment - non-compliance voids contractor warranties');
    }

    if (lead.coastal_distance < 20) {
      urgencyFactors.push('📍 High-risk coastal zone requires immediate action');
    }

    urgencyFactors.push('📅 Limited installation slots available - book before month end');

    return `TIME-SENSITIVE FACTORS:
${urgencyFactors.join('\n')}`;
  }

  generateCTA(lead) {
    const ctas = {
      high_value: `IMMEDIATE ACTION REQUIRED:
Reply to this email or call (503) 544-6677 to:
1. Schedule a compliance consultation (FREE for projects over $1M)
2. Receive detailed specifications for Safety Plus II™
3. Lock in Q4 2024 pricing before increases

Visit: https://glassstrategies.com/hurricane-glass-safety-plus-ii/`,

      supplier: `PARTNER WITH US:
Let's discuss how Safety Plus II™ can help you:
• Win more commercial projects
• Differentiate from competitors
• Access exclusive territory pricing

Call Lance Bon directly: (503) 544-6677
Or reply to schedule a partnership discussion`,

      default: `NEXT STEPS:
1. Reply for a FREE compliance assessment
2. Call (503) 544-6677 for immediate assistance
3. Visit: https://glassstrategies.com/hurricane-glass-safety-plus-ii/

Don't wait until inspection - secure your Miami-Dade certified glass now.`
    };

    if (lead.project_value > 1000000) return ctas.high_value;
    if (lead.business_type === 'glass_suppliers') return ctas.supplier;
    return ctas.default;
  }

  generateSignature() {
    return `Best regards,

Lance Bon
Owner, Glass Strategies
Miami-Dade Certified Hurricane Glass Specialist
📞 (503) 544-6677
📧 info@glassstrategies.com
🌐 https://glassstrategies.com

P.S. We're the Pacific Northwest's leading supplier of Safety Plus II™ - the same glass protecting Miami's skyline. Don't let your competition get there first.

⚠️ COMPLIANCE NOTE: This message contains important safety and regulatory information for construction professionals in hurricane-prone areas.`;
  }

  formatValue(value) {
    if (!value) return 'current';
    if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `$${Math.round(value / 1000)}K`;
    return `$${value.toLocaleString()}`;
  }

  async generateEmailsForLeads(limit = 100) {
    const leads = await this.db.getUncontactedLeads(limit);
    const emails = [];

    for (const lead of leads) {
      const email = {
        lead_id: lead.id,
        to: lead.email || `${lead.company_name.toLowerCase().replace(/\s+/g, '.')}@company.com`,
        subject: this.generateSubjectLine(lead),
        body: this.generateEmailBody(lead),
        personalization_factors: JSON.stringify({
          score: lead.lead_score,
          coastal_distance: lead.coastal_distance,
          project_value: lead.project_value,
          compliance_trigger: lead.compliance_trigger,
          business_type: lead.business_type
        })
      };

      emails.push(email);

      await this.db.run(
        `INSERT INTO email_templates (lead_id, template_type, subject, body, personalization_factors)
         VALUES (?, ?, ?, ?, ?)`,
        [email.lead_id, 'initial_outreach', email.subject, email.body, email.personalization_factors]
      );
    }

    return emails;
  }

  async generateFollowUpEmail(lead, previousEmailDate) {
    const daysSince = Math.floor((Date.now() - new Date(previousEmailDate)) / (1000 * 60 * 60 * 24));

    const subject = `Re: ${this.generateSubjectLine(lead)} - Urgent Update`;

    const body = `Dear ${lead.contact_name || 'Building Professional'},

It's been ${daysSince} days since our last communication about hurricane glass compliance for your ${lead.city || 'Houston'} project.

NEW DEVELOPMENTS:
• Houston Building Department issued 47 stop-work orders last week for non-compliant glass
• Insurance carriers announced stricter enforcement starting next month
• Our Safety Plus II™ inventory for Q4 is now 65% committed

Your project${lead.address ? ' at ' + lead.address : ''} remains at risk for:
✗ Inspection failures
✗ Insurance coverage gaps
✗ Construction delays

SPECIAL OFFER (Valid 48 Hours):
• 10% discount on Safety Plus II™ orders placed this week
• Free compliance documentation package
• Priority installation scheduling

This is likely our final notice before inventory constraints limit availability.

Reply now or call (503) 544-6677.

Lance Bon
Glass Strategies
https://glassstrategies.com`;

    return { subject, body };
  }

  async close() {
    await this.db.close();
  }

  async run() {
    await this.initialize();

    console.log('Generating personalized emails for leads...');

    const emails = await this.generateEmailsForLeads(50);

    console.log(`Generated ${emails.length} personalized emails`);

    const highValueEmails = emails.filter(e => {
      const factors = JSON.parse(e.personalization_factors);
      return factors.score >= 70;
    });

    console.log(`High-priority emails (score 70+): ${highValueEmails.length}`);

    await this.close();

    return emails;
  }
}

if (require.main === module) {
  const generator = new EmailGenerator();
  generator.run().catch(console.error);
}

module.exports = EmailGenerator;