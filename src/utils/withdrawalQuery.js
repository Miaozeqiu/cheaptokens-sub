export const withdrawalStatuses = {
  pending: '待审核',
  approved: '已通过',
  rejected: '已拒绝',
}

export function withdrawalQuery({ status, keyword, days }) {
  const params = new URLSearchParams()
  if (status) params.set('status', status)
  if (keyword) params.set('keyword', keyword)
  if (days) {
    const start = new Date()
    start.setHours(0, 0, 0, 0)
    start.setDate(start.getDate() - days + 1)
    params.set('start_at', start.toISOString())
  }
  return params
}

// 兼容只支持 status 的旧接口。只在使用搜索或日期筛选时按需读取后续页。
export async function filterLegacyWithdrawals(fetchPage, params, page, size, isCurrent) {
  const text = params.get('keyword')?.toLowerCase()
  const start = Date.parse(params.get('start_at'))
  const offset = (page - 1) * size
  const items = []
  let total = 0
  for (let n = 1; isCurrent(); n++) {
    const data = await fetchPage(n)
    const rows = data.items || []
    for (const row of rows) {
      if (start && Date.parse(row.created_at) < start) return { items, total }
      if (text && ![row.user_name, row.user_email, row.remark].some(v => v?.toLowerCase().includes(text))) continue
      if (total >= offset && items.length < size) items.push(row)
      total++
    }
    if (!rows.length || n * (data.page_size || 50) >= (data.total ?? rows.length)) break
  }
  return { items, total }
}
