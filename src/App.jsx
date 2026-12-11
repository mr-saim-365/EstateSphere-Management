import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import Shell from './components/Shell'
import Login from './pages/Login'
import Dashboard from './pages/manager/Dashboard'

const L = (imp, name) => lazy(() => imp().then((m) => ({ default: name ? m[name] : m.default })))
const props = () => import('./pages/manager/Properties')
const people = () => import('./pages/manager/People')
const ops = () => import('./pages/manager/Ops')
const comms = () => import('./pages/manager/Comms')
const reports = () => import('./pages/manager/Reports')
const tenant = () => import('./pages/Tenant')
const owner = () => import('./pages/Owner')
const vendor = () => import('./pages/Vendor')

const P = {
  PropertiesList: L(props, 'PropertiesList'), PropertyDetail: L(props, 'PropertyDetail'), UnitDetail: L(props, 'UnitDetail'),
  Tenants: L(people, 'Tenants'), TenantDetail: L(people, 'TenantDetail'), Owners: L(people, 'Owners'), OwnerDetail: L(people, 'OwnerDetail'),
  Leases: L(() => import('./pages/manager/Leases')), Rent: L(() => import('./pages/manager/Rent')),
  WorkOrders: L(() => import('./pages/manager/WorkOrders')), WorkOrderDetail: L(() => import('./pages/manager/WorkOrders'), 'WorkOrderDetail'),
  Vendors: L(ops, 'Vendors'), Inspections: L(ops, 'Inspections'), Expenses: L(ops, 'Expenses'),
  Messages: L(comms, 'Messages'), Documents: L(comms, 'Documents'), Reports: L(reports, 'Reports'), Settings: L(reports, 'Settings'),
  Print: L(() => import('./pages/Print')),
  TenantHome: L(tenant, 'TenantHome'), TenantRent: L(tenant, 'TenantRent'), TenantNewRequest: L(tenant, 'TenantNewRequest'), TenantRequests: L(tenant, 'TenantRequests'),
  TenantRequestDetail: L(tenant, 'TenantRequestDetail'), TenantMessages: L(tenant, 'TenantMessages'), TenantDocuments: L(tenant, 'TenantDocuments'), TenantLease: L(tenant, 'TenantLease'), TenantHelp: L(tenant, 'TenantHelp'),
  OwnerHome: L(owner, 'OwnerHome'), OwnerProperties: L(owner, 'OwnerProperties'), OwnerStatements: L(owner, 'OwnerStatements'), OwnerApprovals: L(owner, 'OwnerApprovals'), OwnerDocuments: L(owner, 'OwnerDocuments'),
  VendorJobs: L(vendor, 'VendorJobs'), VendorJob: L(vendor, 'VendorJob'),
}
const Loading = () => <div className="py-24 grid place-items-center text-slate">Loading…</div>
const S = (C) => <Suspense fallback={<Loading />}><C /></Suspense>

export default function App() {
  return (
    <Routes>
      <Route path="login" element={<Login />} />
      <Route path="print/:kind/:a/:b?" element={S(P.Print)} />
      <Route path="tenant" element={<Shell role="tenant" />}>
        <Route index element={S(P.TenantHome)} />
        <Route path="rent" element={S(P.TenantRent)} />
        <Route path="requests" element={S(P.TenantRequests)} />
        <Route path="requests/new" element={S(P.TenantNewRequest)} />
        <Route path="requests/:id" element={S(P.TenantRequestDetail)} />
        <Route path="messages" element={S(P.TenantMessages)} />
        <Route path="documents" element={S(P.TenantDocuments)} />
        <Route path="lease" element={S(P.TenantLease)} />
        <Route path="help" element={S(P.TenantHelp)} />
      </Route>
      <Route path="owner" element={<Shell role="owner" />}>
        <Route index element={S(P.OwnerHome)} />
        <Route path="properties" element={S(P.OwnerProperties)} />
        <Route path="statements" element={S(P.OwnerStatements)} />
        <Route path="approvals" element={S(P.OwnerApprovals)} />
        <Route path="documents" element={S(P.OwnerDocuments)} />
      </Route>
      <Route path="vendor" element={<Shell role="vendor" />}>
        <Route index element={S(P.VendorJobs)} />
        <Route path="jobs/:id" element={S(P.VendorJob)} />
      </Route>
      <Route element={<Shell role="manager" />}>
        <Route index element={<Dashboard />} />
        <Route path="properties" element={S(P.PropertiesList)} />
        <Route path="properties/:id" element={S(P.PropertyDetail)} />
        <Route path="units/:id" element={S(P.UnitDetail)} />
        <Route path="tenants" element={S(P.Tenants)} />
        <Route path="tenants/:id" element={S(P.TenantDetail)} />
        <Route path="owners" element={S(P.Owners)} />
        <Route path="owners/:id" element={S(P.OwnerDetail)} />
        <Route path="leases" element={S(P.Leases)} />
        <Route path="rent" element={S(P.Rent)} />
        <Route path="work-orders" element={S(P.WorkOrders)} />
        <Route path="work-orders/:id" element={S(P.WorkOrderDetail)} />
        <Route path="vendors" element={S(P.Vendors)} />
        <Route path="inspections" element={S(P.Inspections)} />
        <Route path="expenses" element={S(P.Expenses)} />
        <Route path="messages" element={S(P.Messages)} />
        <Route path="documents" element={S(P.Documents)} />
        <Route path="reports" element={S(P.Reports)} />
        <Route path="settings" element={S(P.Settings)} />
        <Route path="*" element={<div className="py-20 text-center"><h1 className="text-2xl font-semibold">Page not found</h1></div>} />
      </Route>
    </Routes>
  )
}
