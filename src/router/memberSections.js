export const memberSections = [
  { section: '', label: '下级用户列表', icon: 'M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0 M16 4a3.5 3.5 0 0 1 0 6.7 M18 15.5q4 .8 4 5', path: '/api/sub-accounts' },
  { section: 'withdrawals', label: '提现审核', icon: 'M20 8H5a2 2 0 0 1 0-4h13v4 M3 6v12q0 2 2 2h15V8 M20 12h-5v4h5', path: '/api/sub-accounts/withdraw-requests' },
  { section: 'contact', label: '联系方式', icon: 'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2 M3 7l9 6 9-6', path: '/api/parent-contact?scope=self' },
]

export function memberLocation({ section }) {
  return { name: 'sub-members', query: section ? { section } : {} }
}

export function memberSectionIndex(route) {
  return Math.max(0, memberSections.findIndex(item => item.section === route.query.section))
}
