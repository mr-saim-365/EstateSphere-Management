# EstateSphere Manage

The property management application of the EstateSphere platform (Deliverable 2).
It is a separate app from EstateSphere Sales (the agency website and back office).

Who uses it:
- Property manager: portfolio, units, tenants, owners, leases, rent, work orders, vendors, inspections, expenses, messages, documents, reports
- Tenant portal: pay rent, report repairs with photos, track them, lease, documents, help assistant
- Owner portal: income, occupancy, monthly statements, repair approvals
- Vendor view: assigned jobs, accept, arrive, complete with photos and invoice

## Run it

```
npm install
npm run dev
```

Opens on http://localhost:5174 (Sales runs on 5173, so both can run together).
Sign in at /login with one of the demo users. All data is fictional and stored in the browser; use "Reset demo" to start again.
