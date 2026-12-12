// EstateSphere Manage sign-in accounts.
// One account per person in the sample data. Each person signs in with their own
// email and password and only sees their own portal (manager, tenant, owner or vendor).
// A readable copy of this list is in DEMO_CREDENTIALS.md at the project root.
// Note: these are sample accounts for a front-end demo. In production, passwords must be
// checked on a server and stored hashed, never shipped in the browser bundle.

export const ACCOUNTS = [
  { role: 'manager', id: null, name: 'Sadia Karim', label: 'Property manager', email: 'sadia@estatesphere.demo', password: 'Sadia@5320' },
  { role: 'tenant', id: 't-usman', name: 'Usman Ali', label: 'Tenant, Apartment 1A', email: 'usman.ali@example.com', password: 'Usman@9853' },
  { role: 'tenant', id: 't-sana', name: 'Sana Iqbal', label: 'Tenant, Apartment 1B', email: 'sana.iqbal@example.com', password: 'Sana@6574' },
  { role: 'tenant', id: 't-kashif', name: 'Kashif Mehmood', label: 'Tenant, Apartment 2A', email: 'kashif.m@example.com', password: 'Kashif@2251' },
  { role: 'tenant', id: 't-mariam', name: 'Mariam Javed', label: 'Tenant, Apartment 3A', email: 'mariam.j@example.com', password: 'Mariam@4300' },
  { role: 'tenant', id: 't-hira', name: 'Hira Shahid', label: 'Tenant, Apartment 3B', email: 'hira.shahid@example.com', password: 'Hira@8113' },
  { role: 'tenant', id: 't-faisal', name: 'Faisal Khan', label: 'Tenant, Flat 101', email: 'faisal.khan@example.com', password: 'Faisal@5194' },
  { role: 'tenant', id: 't-rabia', name: 'Rabia Anwar', label: 'Tenant, Flat 102', email: 'rabia.anwar@example.com', password: 'Rabia@5191' },
  { role: 'tenant', id: 't-danish', name: 'Danish Ahmed', label: 'Tenant, Flat 201', email: 'danish.ahmed@example.com', password: 'Danish@5080' },
  { role: 'tenant', id: 't-javed', name: 'Javed Hussain', label: 'Tenant, Whole house', email: 'javed.hussain@example.com', password: 'Javed@9973' },
  { role: 'tenant', id: 't-becker', name: 'Thomas Becker', label: 'Tenant, Ground portion', email: 't.becker@example.org', password: 'Thomas@2014' },
  { role: 'tenant', id: 't-zainab', name: 'Zainab Raza', label: 'Tenant, Upper portion', email: 'zainab.raza@example.com', password: 'Zainab@4531' },
  { role: 'tenant', id: 't-nexa', name: 'Nexa Software (Pvt) Ltd', label: 'Tenant, Suite 301', email: 'admin@nexa.example.com', password: 'Nexa@7660' },
  { role: 'tenant', id: 't-greenleaf', name: 'GreenLeaf Pharma', label: 'Tenant, Suite 302', email: 'office@greenleaf.example.com', password: 'GreenLeaf@6433' },
  { role: 'owner', id: 'o-nadeem', name: 'Nadeem Akhtar', label: 'Owner', email: 'nadeem.akhtar@example.com', password: 'Nadeem@6034' },
  { role: 'owner', id: 'o-farah', name: 'Farah Siddiqui', label: 'Owner', email: 'farah.s@example.com', password: 'Farah@9271' },
  { role: 'owner', id: 'o-crescent', name: 'Crescent Holdings (Pvt) Ltd', label: 'Owner', email: 'accounts@crescent.example.com', password: 'Crescent@3040' },
  { role: 'vendor', id: 'v-rafiq', name: 'Rafiq Plumbing Services', label: 'Vendor, Plumbing, Gas', email: 'rafiq@example.com', password: 'Rafiq@6493' },
  { role: 'vendor', id: 'v-spark', name: 'Bright Spark Electricals', label: 'Vendor, Electrical', email: 'spark@estatesphere.demo', password: 'Bright@8254' },
  { role: 'vendor', id: 'v-coolbreeze', name: 'CoolBreeze AC Services', label: 'Vendor, Air conditioning', email: 'coolbreeze@estatesphere.demo', password: 'CoolBreeze@1411' },
  { role: 'vendor', id: 'v-fixright', name: 'FixRight Maintenance', label: 'Vendor, General repairs, Carpentry, Painting', email: 'fixright@estatesphere.demo', password: 'FixRight@9220' },
  { role: 'vendor', id: 'v-karachifix', name: 'Karachi Fix-It', label: 'Vendor, Plumbing, General repairs, Electrical', email: 'karachifix@estatesphere.demo', password: 'Karachi@1153' },
  { role: 'vendor', id: 'v-safehome', name: 'SafeHome Pest Control', label: 'Vendor, Pest control', email: 'safehome@estatesphere.demo', password: 'SafeHome@8674' },
  { role: 'vendor', id: 'v-margalla', name: 'Margalla Maintenance', label: 'Vendor, General repairs, Carpentry, Plumbing', email: 'margalla@estatesphere.demo', password: 'Margalla@7951' },
  { role: 'vendor', id: 'v-liftco', name: 'Capital Lift Services', label: 'Vendor, Lifts', email: 'liftco@estatesphere.demo', password: 'Capital@8200' },
]

/** Returns the account for this email and password, or null. Email is not case sensitive. */
export function findAccount(email, password) {
  const m = String(email || '').trim().toLowerCase()
  return ACCOUNTS.find((a) => a.email.toLowerCase() === m && a.password === password) || null
}
