import { Fragment } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { Printer, Folder, FileText } from 'lucide-react'
import type { Asset, MaintenanceTask } from './db'

type Period = 'week' | 'month' | 'quarter' | 'year' | 'all'
type Props = {
  organizationName: string
  userLabel: string
  userRoleLabel: string
  assets: Asset[]
  tasks: MaintenanceTask[]
  period: Period
  rangeLabel: string
}

type PlanNode = {
  key: string
  label: string
  kind: 'folder' | 'task'
  task?: MaintenanceTask
  children?: PlanNode[]
}

const dateVN = (value: string) =>
  value
    ? new Date(value + 'T00:00:00Z').toLocaleDateString('vi-VN', { timeZone: 'UTC' })
    : '—'

const mondayOf = (value: string) => {
  const date = new Date(value + 'T00:00:00Z')
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7))
  return date.toISOString().slice(0, 10)
}

const addDays = (value: string, days: number) => {
  const date = new Date(value + 'T00:00:00Z')
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

const weekLabel = (monday: string) =>
  'Tuần ' + dateVN(monday) + ' – ' + dateVN(addDays(monday, 6))
const monthLabel = (year: number, month: number) =>
  'Tháng ' + String(month + 1).padStart(2, '0') + '/' + year
const quarterLabel = (year: number, quarter: number) =>
  'Quý ' + ['I', 'II', 'III', 'IV'][quarter - 1] + '/' + year

function buildTree(tasks: MaintenanceTask[], period: Period): PlanNode[] {
  const sorted = [...tasks].sort(
    (a, b) => a.dueDate.localeCompare(b.dueDate) || a.title.localeCompare(b.title)
  )
  const parts = (value: string) => {
    const date = new Date(value + 'T00:00:00Z')
    const month = date.getUTCMonth()
    return {
      year: date.getUTCFullYear(),
      month,
      quarter: Math.floor(month / 3) + 1,
      week: mondayOf(value),
    }
  }
  const taskNodes = (rows: MaintenanceTask[]): PlanNode[] =>
    rows.map(task => ({
      key: 'task:' + task.id,
      label: task.title,
      kind: 'task',
      task,
    }))

  if (period === 'week') {
    const monday = sorted[0] ? parts(sorted[0].dueDate).week : ''
    return monday
      ? [{ key: 'week:' + monday, label: weekLabel(monday), kind: 'folder', children: taskNodes(sorted) }]
      : []
  }

  if (period === 'month') {
    const weeks = [...new Set(sorted.map(row => parts(row.dueDate).week))].sort()
    return weeks.map(week => ({
      key: 'week:' + week,
      label: weekLabel(week),
      kind: 'folder',
      children: taskNodes(sorted.filter(row => parts(row.dueDate).week === week)),
    }))
  }

  if (period === 'quarter') {
    const monthKeys = [...new Set(sorted.map(row => {
      const value = parts(row.dueDate)
      return value.year + ':' + value.month
    }))].sort((a, b) => {
      const [yearA, monthA] = a.split(':').map(Number)
      const [yearB, monthB] = b.split(':').map(Number)
      return yearA - yearB || monthA - monthB
    })

    return monthKeys.map(key => {
      const [year, month] = key.split(':').map(Number)
      const monthRows = sorted.filter(row => {
        const value = parts(row.dueDate)
        return value.year === year && value.month === month
      })
      const weeks = [...new Set(monthRows.map(row => parts(row.dueDate).week))].sort()
      return {
        key: 'month:' + key,
        label: monthLabel(year, month),
        kind: 'folder' as const,
        children: weeks.map(week => ({
          key: 'week:' + week,
          label: weekLabel(week),
          kind: 'folder' as const,
          children: taskNodes(monthRows.filter(row => parts(row.dueDate).week === week)),
        })),
      }
    })
  }

  const years = [...new Set(sorted.map(row => parts(row.dueDate).year))].sort((a, b) => a - b)
  return years.map(year => {
    const quarters = [1, 2, 3, 4].filter(quarter =>
      sorted.some(row => {
        const value = parts(row.dueDate)
        return value.year === year && value.quarter === quarter
      })
    )
    return {
      key: 'year:' + year,
      label: 'Năm ' + year,
      kind: 'folder' as const,
      children: quarters.map(quarter => {
        const quarterRows = sorted.filter(row => {
          const value = parts(row.dueDate)
          return value.year === year && value.quarter === quarter
        })
        const months = [...new Set(quarterRows.map(row => parts(row.dueDate).month))].sort((a, b) => a - b)
        return {
          key: 'quarter:' + year + ':' + quarter,
          label: quarterLabel(year, quarter),
          kind: 'folder' as const,
          children: months.map(month => {
            const monthRows = quarterRows.filter(row => parts(row.dueDate).month === month)
            const weeks = [...new Set(monthRows.map(row => parts(row.dueDate).week))].sort()
            return {
              key: 'month:' + year + ':' + month,
              label: monthLabel(year, month),
              kind: 'folder' as const,
              children: weeks.map(week => ({
                key: 'week:' + week,
                label: weekLabel(week),
                kind: 'folder' as const,
                children: taskNodes(monthRows.filter(row => parts(row.dueDate).week === week)),
              })),
            }
          }),
        }
      }),
    }
  })
}

export default function MaintenancePlanTree({
  organizationName,
  userLabel,
  userRoleLabel,
  assets,
  tasks,
  period,
  rangeLabel,
}: Props) {
  const tree = buildTree(tasks, period)
  const assetName = (id: string) => {
    const asset = assets.find(item => item.id === id)
    return asset ? asset.code + ' · ' + asset.name : 'Thiết bị không còn trong danh mục'
  }
  const title =
    period === 'week'
      ? 'KẾ HOẠCH BẢO TRÌ TUẦN'
      : period === 'month'
        ? 'KẾ HOẠCH BẢO TRÌ THÁNG'
        : period === 'quarter'
          ? 'KẾ HOẠCH BẢO TRÌ QUÝ'
          : period === 'all'
            ? 'KẾ HOẠCH BẢO TRÌ TỔNG HỢP'
            : 'KẾ HOẠCH BẢO TRÌ NĂM'
  const countTasks = (node: PlanNode): number =>
    node.kind === 'task'
      ? 1
      : (node.children || []).reduce((sum, child) => sum + countTasks(child), 0)

  const renderNodes = (nodes: PlanNode[], depth = 0): ReactNode =>
    nodes.map(node =>
      node.kind === 'folder' ? (
        <div
          className="maintenance-plan-node"
          key={node.key}
          style={{ '--plan-depth': depth } as CSSProperties}
        >
          <div className="maintenance-plan-folder">
            <Folder size={15} />
            <b>{node.label}</b>
            <span>{countTasks(node)} việc</span>
          </div>
          {node.children?.length
            ? renderNodes(node.children, depth + 1)
            : <small className="maintenance-plan-empty">Chưa có công việc</small>}
        </div>
      ) : (
        <div
          className="maintenance-plan-task"
          key={node.key}
          style={{ '--plan-depth': depth } as CSSProperties}
        >
          <FileText size={14} />
          <div>
            <b>{node.task?.title}</b>
            <small>
              {dateVN(node.task?.dueDate || '')} · {assetName(node.task?.assetId || '')} ·{' '}
              {node.task?.scheduleLevel ? 'Cấp ' + node.task.scheduleLevel : 'Bảo trì'}
            </small>
          </div>
          <span
            className={
              'status ' +
              (node.task?.status === 'Hoàn thành'
                ? 'green'
                : node.task?.status === 'Quá hạn'
                  ? 'red'
                  : 'orange')
            }
          >
            {node.task?.status}
          </span>
        </div>
      )
    )

  const printNodes = (nodes: PlanNode[]): ReactNode =>
    nodes.map(node =>
      node.kind === 'folder' ? (
        <Fragment key={node.key}>
          <tr className="maintenance-plan-print-group">
            <th colSpan={6}>{node.label}</th>
          </tr>
          {printNodes(node.children || [])}
        </Fragment>
      ) : (
        <tr key={node.key}>
          <td>{dateVN(node.task?.dueDate || '')}</td>
          <td>{assetName(node.task?.assetId || '')}</td>
          <td>{node.task?.scheduleLevel ? 'Cấp ' + node.task.scheduleLevel : '—'}</td>
          <td>{node.task?.title}</td>
          <td>{node.task?.frequency || '—'}</td>
          <td>{node.task?.status || '—'}</td>
        </tr>
      )
    )

  const assetCount = new Set(tasks.map(task => task.assetId).filter(Boolean)).size
  const completedCount = tasks.filter(task => task.status === 'Hoàn thành').length

  return (
    <section className="maintenance-plan-view">
      <div className="maintenance-plan-heading">
        <div>
          <h3>{title}</h3>
          <p>{rangeLabel}</p>
        </div>
        <button type="button" className="soft-btn" onClick={() => window.print()}>
          <Printer size={15} /> In kế hoạch A4
        </button>
      </div>

      <div className="maintenance-plan-tree">
        {tree.length > 0 ? (
          renderNodes(tree)
        ) : (
          <div className="table-empty-state">Không có công việc bảo trì trong kỳ đã chọn.</div>
        )}
      </div>

      <section className="maintenance-plan-print-sheet" aria-hidden="true">
        <header className="maintenance-plan-print-header">
          <div>
            <b className="baotri-print-org-name">{organizationName || 'ĐƠN VỊ SỬ DỤNG'}</b>
            <small className="baotri-print-brand">BAOTRI MINI · PHÂN HỆ QUẢN LÝ BẢO TRÌ</small>
          </div>
          <span>Ngày in: {dateVN(new Date().toISOString().slice(0, 10))}</span>
        </header>
        <h1>{title}</h1>
        <p className="maintenance-plan-print-range">{rangeLabel}</p>
        <p className="maintenance-plan-print-summary">
          Tổng số: <b>{tasks.length}</b> công việc · <b>{assetCount}</b> thiết bị ·{' '}
          <b>{completedCount}</b> công việc đã hoàn thành
        </p>
        <table>
          <thead>
            <tr>
              <th>Thời gian</th>
              <th>Thiết bị</th>
              <th>Cấp độ</th>
              <th>Nội dung công việc</th>
              <th>Tần suất</th>
              <th>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {tasks.length > 0
              ? printNodes(tree)
              : <tr><td colSpan={6}>Không có công việc trong kỳ đã chọn.</td></tr>}
          </tbody>
        </table>
        <footer>
          <div>
            <b>NGƯỜI LẬP KẾ HOẠCH</b>
            <span>(Ký, ghi rõ họ tên)</span>
          </div>
          <div>
            <b>NGƯỜI PHÊ DUYỆT</b>
            <span>(Ký, ghi rõ họ tên)</span>
          </div>
        </footer>
        <p className="maintenance-plan-print-requester">Người yêu cầu in: <b>{userRoleLabel} — {userLabel}</b></p>
      </section>
    </section>
  )
}
