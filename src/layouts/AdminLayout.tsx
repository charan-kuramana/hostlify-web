import {
  LayoutDashboard,
  ClipboardList,
  Users,
  CreditCard,
  MessageSquare,
  Receipt,
  Bell,
  UtensilsCrossed,
  CalendarX,
  Map,
  Car,
  SprayCan,
  Settings,
  UserCog,
  BarChart3,
  Star,
  UserCircle,
  Wrench,
  Building2,
  Wallet,
  Megaphone,
  Inbox,
  ChefHat,
  DoorOpen,
  Package,
  CalendarCheck,
  Gauge,
  Crown,
  KeyRound,
  LogOut,
  Siren,
} from 'lucide-react'
import SosBanner from '../components/safety/SosBanner'
import PortalLayout, { type NavEntry, type NavGroup, type NavItem } from './PortalLayout'
import { useAuthStore } from '../store/authStore'

const NAV: NavEntry[] = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  {
    label: 'Hostel',
    icon: Building2,
    children: [
      { label: 'Hostel Setup', to: '/admin/hostel-setup', icon: Building2 },
      { label: 'Occupancy Map', to: '/admin/occupancy', icon: Map },
      { label: 'Settings', to: '/admin/settings', icon: Settings },
    ],
  },
  {
    label: 'Residents',
    icon: Users,
    children: [
      { label: 'Enquiries', to: '/admin/enquiries', icon: Inbox },
      { label: 'Allocations', to: '/admin/allocations', icon: ClipboardList },
      { label: 'Members', to: '/admin/members', icon: Users },
      { label: 'Leave', to: '/admin/leave', icon: CalendarX },
      { label: 'Visitors', to: '/admin/visitors', icon: DoorOpen },
      { label: 'Parcels', to: '/admin/parcels', icon: Package },
      { label: 'Check-outs', to: '/admin/checkouts', icon: LogOut },
      { label: 'Safety', to: '/admin/safety', icon: Siren },
    ],
  },
  {
    label: 'Finance',
    icon: Wallet,
    children: [
      { label: 'Payments', to: '/admin/payments', icon: CreditCard },
      { label: 'Expenses', to: '/admin/expenses', icon: Receipt },
      { label: 'Revenue Report', to: '/admin/revenue', icon: BarChart3 },
      { label: 'Meter Readings', to: '/admin/meters', icon: Gauge },
      { label: 'Payment Gateways', to: '/admin/gateways', icon: KeyRound },
    ],
  },
  {
    label: 'Operations',
    icon: Wrench,
    children: [
      { label: 'Complaints', to: '/admin/complaints', icon: MessageSquare },
      { label: 'Maintenance', to: '/admin/maintenance', icon: Wrench },
      { label: 'Menu', to: '/admin/menu', icon: UtensilsCrossed },
      { label: 'Mess', to: '/admin/mess', icon: ChefHat },
      { label: 'Cleaning', to: '/admin/cleaning', icon: SprayCan },
      { label: 'Vehicle Parking', to: '/admin/parking', icon: Car },
    ],
  },
  {
    label: 'Engagement',
    icon: Megaphone,
    children: [
      { label: 'Announcements', to: '/admin/announcements', icon: Bell },
      { label: 'Reviews', to: '/admin/reviews', icon: Star },
    ],
  },
  { label: 'Staff & Employees', to: '/admin/staff', icon: UserCog },
  { label: 'Staff Attendance', to: '/admin/attendance', icon: CalendarCheck },
  { label: 'Plan & Billing', to: '/admin/billing', icon: Crown },
  { label: 'My Account', to: '/admin/account', icon: UserCircle },
]

// Finance-related routes hidden for SUPERVISOR sub_role
const FINANCE_ROUTES = new Set(['/admin/payments', '/admin/expenses', '/admin/employees', '/admin/revenue', '/admin/staff',
  '/admin/attendance', '/admin/meters', '/admin/billing', '/admin/gateways'])

// Same tiers as the API (HostelAccess): money, management, front desk
const FINANCE_ROLES = ['OWNER', 'ADMIN', 'MANAGER', 'RECEPTIONIST']
const MANAGEMENT_ROLES = ['OWNER', 'ADMIN', 'MANAGER']
const FRONT_DESK_ROLES = [...FINANCE_ROLES, 'SUPERVISOR']

function hiddenRoutes(subRole: string | null): Set<string> {
  const hidden = new Set<string>()
  const r = subRole ?? ''
  if (!MANAGEMENT_ROLES.includes(r)) FINANCE_ROUTES.forEach((p) => { if (p !== '/admin/payments') hidden.add(p) })
  if (!FINANCE_ROLES.includes(r)) hidden.add('/admin/payments')
  if (!FRONT_DESK_ROLES.includes(r)) { hidden.add('/admin/allocations'); hidden.add('/admin/checkouts') }
  return hidden
}

function withoutRoutes(entries: NavEntry[], hidden: Set<string>): NavEntry[] {
  if (!hidden.size) return entries
  return entries
    .map((e) => {
      if ('children' in e) {
        const kids = (e as NavGroup).children.filter((c) => !hidden.has(c.to))
        return kids.length ? { ...e, children: kids } : null
      }
      return hidden.has((e as NavItem).to) ? null : e
    })
    .filter(Boolean) as NavEntry[]
}

export default function AdminLayout() {
  const subRole = useAuthStore((s) => s.subRole)
  // Plan & Billing is for the owner and admins only
  const byRole = subRole === 'OWNER' || subRole === 'ADMIN' ? NAV : NAV.filter((e) => !('to' in e) || (e as NavItem).to !== '/admin/billing')
  // Payment gateways hold the owner's own account keys: owner only
  const visible = subRole === 'OWNER' ? byRole : byRole.map((e) => 'children' in e
    ? { ...e, children: (e as NavGroup).children.filter((c) => c.to !== '/admin/gateways') } : e)
  const hidden = hiddenRoutes(subRole)
  const navItems = withoutRoutes(visible, hidden)

  const bottomNav: NavItem[] = [
    { label: 'Home', to: '/admin/dashboard', icon: LayoutDashboard },
    hidden.has('/admin/allocations')
      ? { label: 'Visitors', to: '/admin/visitors', icon: DoorOpen }
      : { label: 'Allocations', to: '/admin/allocations', icon: ClipboardList },
    { label: 'Members', to: '/admin/members', icon: Users },
    hidden.has('/admin/payments')
      ? { label: 'Complaints', to: '/admin/complaints', icon: MessageSquare }
      : { label: 'Payments', to: '/admin/payments', icon: CreditCard },
  ]

  return <PortalLayout navItems={navItems} portalName="Staff" bottomNav={bottomNav} profilePath="/admin/account" banner={<SosBanner />} />
}
