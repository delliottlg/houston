const sqlite3 = require('sqlite3').verbose();
const path = require('path');

class Database {
  constructor() {
    this.db = null;
  }

  async initialize() {
    return new Promise((resolve, reject) => {
      this.db = new sqlite3.Database('./leads.db', (err) => {
        if (err) {
          reject(err);
        } else {
          this.createTables().then(resolve).catch(reject);
        }
      });
    });
  }

  async createTables() {
    const queries = [
      `CREATE TABLE IF NOT EXISTS leads (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        company_name TEXT NOT NULL,
        contact_name TEXT,
        email TEXT,
        phone TEXT,
        address TEXT,
        city TEXT,
        state TEXT DEFAULT 'TX',
        zip TEXT,
        business_type TEXT,
        sector TEXT,
        website TEXT,
        linkedin_url TEXT,
        coastal_distance REAL,
        project_type TEXT,
        project_value REAL,
        permit_number TEXT,
        permit_date DATE,
        compliance_trigger TEXT,
        lead_score INTEGER,
        source TEXT,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        contacted BOOLEAN DEFAULT 0,
        contacted_date DATETIME,
        response_status TEXT,
        UNIQUE(company_name, address)
      )`,

      `CREATE TABLE IF NOT EXISTS email_templates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        lead_id INTEGER,
        template_type TEXT,
        subject TEXT,
        body TEXT,
        personalization_factors TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        sent BOOLEAN DEFAULT 0,
        sent_date DATETIME,
        FOREIGN KEY (lead_id) REFERENCES leads(id)
      )`,

      `CREATE TABLE IF NOT EXISTS scrape_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        source TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        records_found INTEGER,
        records_added INTEGER,
        errors TEXT,
        status TEXT
      )`
    ];

    for (const query of queries) {
      await this.run(query);
    }
  }

  run(query, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(query, params, function(err) {
        if (err) reject(err);
        else resolve({ id: this.lastID, changes: this.changes });
      });
    });
  }

  get(query, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(query, params, (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  all(query, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(query, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  async addLead(lead) {
    const query = `
      INSERT OR IGNORE INTO leads (
        company_name, contact_name, email, phone, address, city, zip,
        business_type, sector, website, linkedin_url, coastal_distance,
        project_type, project_value, permit_number, permit_date,
        compliance_trigger, lead_score, source, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    return this.run(query, [
      lead.company_name, lead.contact_name, lead.email, lead.phone,
      lead.address, lead.city, lead.zip, lead.business_type, lead.sector,
      lead.website, lead.linkedin_url, lead.coastal_distance,
      lead.project_type, lead.project_value, lead.permit_number,
      lead.permit_date, lead.compliance_trigger, lead.lead_score,
      lead.source, lead.notes
    ]);
  }

  async getUncontactedLeads(limit = 100) {
    return this.all(
      'SELECT * FROM leads WHERE contacted = 0 ORDER BY lead_score DESC LIMIT ?',
      [limit]
    );
  }

  async getHighValueLeads() {
    return this.all(
      'SELECT * FROM leads WHERE lead_score >= 60 AND contacted = 0 ORDER BY lead_score DESC'
    );
  }

  close() {
    return new Promise((resolve, reject) => {
      this.db.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }
}

module.exports = Database;