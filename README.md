# Houston Hurricane Glass Lead Generation System

## Glass Strategies - Safety Plus II™ Lead Generator

This specialized lead generation system targets Houston/Galveston area businesses that need Miami-Dade certified hurricane glass for compliance with new building codes and insurance requirements.

## Key Features

### 🎯 Targeted Lead Discovery
- **Business Scraper**: Finds glass suppliers, contractors, developers, architects
- **Permit Scraper**: Identifies active construction projects requiring compliance
- **Insurance Scraper**: Locates storm damage repairs and insurance claims
- **Coastal Analysis**: Prioritizes businesses within hurricane zones

### 📊 Intelligent Lead Scoring
- Scores 0-100 based on:
  - Coastal proximity (closer = higher urgency)
  - Project value (larger = higher priority)
  - Compliance triggers (permits, insurance, FEMA)
  - Business type relevance
  - Contact information availability

### ✉️ Personalized Email Generation
- Custom templates based on:
  - Business type (supplier vs contractor vs developer)
  - Compliance urgency (insurance deadlines, permit requirements)
  - Project value and scope
  - Geographic risk factors

### 📈 Comprehensive Reporting
- Executive summaries
- Segmented lead lists
- Analytics dashboards
- Export to CSV/JSON

## Quick Start

### Installation

```bash
# Install dependencies
npm install

# Configure environment variables
# Edit .env file with your API keys:
# - SERPAPI_KEY (for search results)
# - GOOGLE_MAPS_API_KEY (optional, for enhanced location data)
```

### Running the System

```bash
# Full automated lead generation
npm start

# Individual scrapers
npm run scrape:permits      # Permit and construction data
npm run scrape:businesses   # Business directory scraping
npm run scrape:insurance    # Insurance and storm damage

# Analysis and export
npm run analyze             # Score and analyze leads
npm run export              # Generate CSV/JSON exports
```

## Target Profile

### Primary Targets
- **Glass Suppliers & Distributors**: Partnership opportunities
- **General Contractors**: Large commercial projects
- **Property Developers**: New construction requiring compliance
- **Architects & Design Firms**: Specification influencers
- **Window Installation Companies**: Direct installers

### Secondary Targets
- **Insurance Adjusters**: Storm damage assessment
- **Property Management Companies**: Retrofit projects
- **Building Inspectors**: Compliance verification
- **Restoration Companies**: Post-storm repairs

## Lead Scoring Matrix

| Score Range | Priority | Action |
|------------|----------|--------|
| 80-100 | URGENT | Immediate phone + email |
| 60-79 | HIGH | Email within 24 hours |
| 40-59 | MEDIUM | Email within 3 days |
| 20-39 | LOW | Add to nurture campaign |

## Compliance Triggers

The system identifies leads based on:
- Active building permits (especially >$500k)
- Storm damage insurance claims
- FEMA disaster recovery projects
- Properties within 10 miles of coast
- New construction in hurricane zones
- Code violation notices
- Insurance renewal requirements

## Email Campaign Strategy

### Subject Line Examples
- "Critical: Miami-Dade Glass Certification Required for Your $2M Project"
- "Insurance Compliance Alert: Hurricane Glass Requirements"
- "Avoid Project Delays: Hurricane Glass Code Update"

### Key Messaging Points
- Miami-Dade certification (NOA #16-0708.02)
- Insurance premium reductions
- Code compliance deadlines
- Project delay prevention
- Competitive advantage

## Data Structure

```javascript
Lead {
  company_name: String,
  contact_name: String,
  email: String,
  phone: String,
  address: String,
  city: String,
  coastal_distance: Number,  // miles from coast
  business_type: String,
  project_value: Number,
  compliance_trigger: String,
  lead_score: Number,        // 0-100
  source: String
}
```

## Output Files

Generated in `/exports` directory:
- `houston_leads_[timestamp].csv` - Full database
- `high_value_leads_[timestamp].csv` - Score 70+ only
- `email_campaign_[timestamp].csv` - Email-ready list
- `segment_[type]_[timestamp].csv` - Segmented by business type
- `executive_summary_[timestamp].txt` - Management report

## Performance Metrics

Target Goals:
- 2,000 qualified leads by end of weekend
- 10,000 leads by end of October
- 5%+ email open rate
- Focus on quality over quantity

## Customization

### Add New Cities
Edit `config.js`:
```javascript
hurricaneZones: [
  'Houston', 'Galveston', 'Your City Here'
]
```

### Adjust Scoring Weights
Modify `analyze.js` `calculateLeadScore()` function

### Custom Email Templates
Edit `email-generator.js` template sections

## Houston Market Intelligence

### Key Compliance Dates
- Hurricane Season: June 1 - November 30
- New building codes: Effective 2024
- Insurance renewal cycles: Quarterly
- FEMA grant deadlines: Varies by program

### Competitive Landscape
- Primary competitor uses liquid laminate (inferior)
- Florida suppliers have higher shipping costs
- Local suppliers lack Miami-Dade certification

### Value Propositions
- Local inventory (vs Florida shipping delays)
- Superior product (vs liquid laminate)
- Full compliance documentation
- Competitive pricing
- Technical support included

## Troubleshooting

### No API Key
- System will fallback to web scraping
- Slower but functional
- Consider getting SerpAPI key for better results

### Low Lead Count
- Expand search terms in config.js
- Increase search radius
- Add more business types

### Database Issues
- Delete `leads.db` to reset
- Check write permissions
- Ensure SQLite3 installed

## Legal & Compliance

- Respects robots.txt
- Follows CAN-SPAM guidelines
- No personal data harvesting
- Business information only
- Public records focus

## Support

Glass Strategies
- Phone: (503) 544-6677
- Email: info@glassstrategies.com
- Website: https://glassstrategies.com
- Product: https://glassstrategies.com/hurricane-glass-safety-plus-ii/

---

*Developed for Glass Strategies - Portland, OR*
*Targeting Houston/Galveston Hurricane Zone*
*Safety Plus II™ - Miami-Dade Certified Hurricane Glass*