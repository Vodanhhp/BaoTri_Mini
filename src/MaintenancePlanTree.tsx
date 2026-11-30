import { Printer, Folder, FileText } from 'lucide-react'
import type { Asset, MaintenanceTask } from './db'

type Period = 'week'|'month'|'quarter'|'year'
type Props = {
  organizationName: string
  assets: Asset[]
  tasks: MaintenanceTask[]
  period: Period
  rangeLabel: string
}

type PlanNode = { key:string; label:string; kind:'folder'|'task'; task?:MaintenanceTask; children?:PlanNode[] }

const dateVN=(value:string)=>value?new Date(value+'T00:00:00Z').toLocaleDateString('vi-VN',{timeZone:'UTC'}):'—'
const mondayOf=(value:string)=>{const d=new Date(value+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return d.toISOString().slice(0,10)}
const addDays=(value:string,days:number)=>{const d=new Date(value+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10)}
const weekLabel=(monday:string)=>'Tuần '+dateVN(monday)+' – '+dateVN(addDays(monday,6))
const monthLabel=(year:number,month:number)=>'Tháng '+String(month+1).padStart(2,'0')+'/'+year
const quarterLabel=(year:number,q:number)=>'Quý '+['I','II','III','IV'][q-1]+'/'+year

function buildTree(tasks:MaintenanceTask[],period:Period):PlanNode[]{
  const sorted=[...tasks].sort((a,b)=>a.dueDate.localeCompare(b.dueDate)||a.title.localeCompare(b.title))
  const byKey=new Map<string,MaintenanceTask[]>()
  const parts=(date:string)=>{const d=new Date(date+'T00:00:00Z');return {year:d.getUTCFullYear(),month:d.getUTCMonth(),quarter:Math.floor(d.getUTCMonth()/3)+1,week:mondayOf(date)}}
  const put=(key:string,row:MaintenanceTask)=>{const list=byKey.get(key)||[];list.push(row);byKey.set(key,list)}
  if(period==='week')sorted.forEach(row=>put('week:'+parts(row.dueDate).week,row))
  else if(period==='month')sorted.forEach(row=>put('week:'+parts(row.dueDate).week,row))
  else if(period==='quarter')sorted.forEach(row=>put('month:'+parts(row.dueDate).year+':'+parts(row.dueDate).month,row))
  else sorted.forEach(row=>put('quarter:'+parts(row.dueDate).year+':'+parts(row.dueDate).quarter,row))
  const taskNodes=(rows:MaintenanceTask[]):PlanNode[]=>rows.map(task=>({key:'task:'+task.id,label:task.title,kind:'task',task}))
  if(period==='week'){
    const monday=sorted[0]?parts(sorted[0].dueDate).week:''
    return monday?[{key:'week:'+monday,label:weekLabel(monday),kind:'folder',children:taskNodes(sorted)}]:[]
  }
  if(period==='month'){
    const weeks=[...new Set(sorted.map(row=>parts(row.dueDate).week))].sort()
    return weeks.map(week=>({key:'week:'+week,label:weekLabel(week),kind:'folder',children:taskNodes(sorted.filter(row=>parts(row.dueDate).week===week))}))
  }
  if(period==='quarter'){
    const months=[...new Set(sorted.map(row=>{const p=parts(row.dueDate);return p.year+':'+p.month}))].sort()
    return months.map(key=>{const [year,month]=key.split(':').map(Number);const rows=sorted.filter(row=>{const p=parts(row.dueDate);return p.year===year&&p.month===month});const weeks=[...new Set(rows.map(row=>parts(row.dueDate).week))].sort();return {key:'month:'+key,label:monthLabel(year,month),kind:'folder' as const,children:weeks.map(week=>({key:'week:'+week,label:weekLabel(week),kind:'folder' as const,children:taskNodes(rows.filter(row=>parts(row.dueDate).week===week))}))}})
  }
  const years=[...new Set(sorted.map(row=>parts(row.dueDate).year))].sort()
  return years.map(year=>{const quarters=[1,2,3,4].filter(q=>sorted.some(row=>{const p=parts(row.dueDate);return p.year===year&&p.quarter===q}));return {key:'year:'+year,label:'Năm '+year,kind:'folder' as const,children:quarters.map(q=>{const rows=sorted.filter(row=>{const p=parts(row.dueDate);return p.year===year&&p.quarter===q});const months=[...new Set(rows.map(row=>parts(row.dueDate).month))].sort((a,b)=>a-b);return {key:'quarter:'+year+':'+q,label:quarterLabel(year,q),kind:'folder' as const,children:months.map(month=>{const monthRows=rows.filter(row=>parts(row.dueDate).month===month);const weeks=[...new Set(monthRows.map(row=>parts(row.dueDate).week))].sort();return {key:'month:'+year+':'+month,label:monthLabel(year,month),kind:'folder' as const,children:weeks.map(week=>({key:'week:'+week,label:weekLabel(week),kind:'folder' as const,children:taskNodes(monthRows.filter(row=>parts(row.dueDate).week===week))}))}})}})}})
}

export default function MaintenancePlanTree({organizationName,assets,tasks,period,rangeLabel}:Props){
  const tree=buildTree(tasks,period)
  const assetName=(id:string)=>{const asset=assets.find(item=>item.id===id);return asset?asset.code+' · '+asset.name:'Thiết bị không còn trong danh mục'}
  const title=period==='week'?'KẾ HOẠCH BẢO TRÌ TUẦN':period==='month'?'KẾ HOẠCH BẢO TRÌ THÁNG':period==='quarter'?'KẾ HOẠCH BẢO TRÌ QUÝ':'KẾ HOẠCH BẢO TRÌ NĂM'
  const renderNodes=(nodes:PlanNode[],depth=0):React.ReactNode=>nodes.map(node=>node.kind==='folder'
    ? <div className="maintenance-plan-node" key={node.key} style={{'--plan-depth':depth} as React.CSSProperties}><div className="maintenance-plan-folder"><Folder size={15}/><b>{node.label}</b><span>{node.children?.reduce((sum,child)=>sum+(child.kind==='task'?1:child.children?.length||0),0)} mục</span></div>{node.children?.length?renderNodes(node.children,depth+1):<small className="maintenance-plan-empty">Chưa có công việc</small>}</div>
    : <div className="maintenance-plan-task" key={node.key} style={{'--plan-depth':depth} as React.CSSProperties}><FileText size={14}/><div><b>{node.task?.title}</b><small>{dateVN(node.task?.dueDate||'')} · {assetName(node.task?.assetId||'')} · {node.task?.scheduleLevel?'Cấp '+node.task.scheduleLevel:'Bảo trì'}</small></div><span className={'status '+(node.task?.status==='Hoàn thành'?'green':node.task?.status==='Quá hạn'?'red':'orange')}>{node.task?.status}</span></div>)
  const printNodes=(nodes:PlanNode[]):React.ReactNode=>nodes.map(node=>node.kind==='folder'
    ? <tbody key={node.key}><tr className="maintenance-plan-print-group"><th colSpan={6}>{node.label}</th></tr>{node.children?.map(child=>child.kind==='folder'?<React.Fragment key={child.key}>{printNodes([child])}</React.Fragment>:<tr key={child.key}><td>{dateVN(child.task?.dueDate||'')}</td><td>{assetName(child.task?.assetId||'')}</td><td>{child.task?.scheduleLevel?'Cấp '+child.task.scheduleLevel:'—'}</td><td>{child.task?.title}</td><td>{child.task?.frequency||'—'}</td><td>{child.task?.status||'—'}</td></tr>)}</tbody>
    : <tbody key={node.key}><tr><td>{dateVN(node.task?.dueDate||'')}</td><td>{assetName(node.task?.assetId||'')}</td><td>{node.task?.scheduleLevel?'Cấp '+node.task.scheduleLevel:'—'}</td><td>{node.task?.title}</td><td>{node.task?.frequency||'—'}</td><td>{node.task?.status||'—'}</td></tr></tbody>)
  return <section className="maintenance-plan-view">
    <div className="maintenance-plan-heading"><div><div className="eyebrow">CÂY KẾ HOẠCH · TỔNG HỢP THEO KỲ</div><h3>{title}</h3><p>{rangeLabel} · {tasks.length} công việc · {new Set(tasks.map(row=>row.assetId)).size} thiết bị</p></div><button type="button" className="primary-btn" onClick={()=>window.print()}><Printer size={15}/> In kế hoạch A4</button></div>
    {tasks.length? <div className="maintenance-plan-tree">{renderNodes(tree)}</div>:<div className="table-empty-state">Chưa có công việc bảo trì trong kỳ này. Khi lịch bảo trì được sinh hoặc công việc được lập, nội dung sẽ tự xuất hiện theo cây thời gian.</div>}
    <section className="maintenance-plan-print-sheet" aria-label="Kế hoạch bảo trì để in">
      <header><div><b>{organizationName||'ĐƠN VỊ / DOANH NGHIỆP'}</b><small>BAOTRI MINI · PHÂN HỆ BẢO TRÌ</small></div><span>Ngày in: {new Date().toLocaleDateString('vi-VN')}</span></header>
      <h1>{title}</h1><p className="maintenance-plan-print-range">{rangeLabel}</p>
      <div className="maintenance-plan-print-summary">Tổng số công việc: <b>{tasks.length}</b> · Thiết bị liên quan: <b>{new Set(tasks.map(row=>row.assetId)).size}</b></div>
      {tasks.length?<table><thead><tr><th>Thời gian</th><th>Thiết bị</th><th>Cấp độ</th><th>Nội dung công việc</th><th>Chu kỳ</th><th>Trạng thái</th></tr></thead>{printNodes(tree)}</table>:<p>Chưa có công việc trong kỳ.</p>}
      <footer><div><b>NGƯỜI LẬP KẾ HOẠCH</b><span>(Ký, ghi rõ họ tên)</span></div><div><b>NGƯỜI PHÊ DUYỆT</b><span>(Ký, ghi rõ họ tên)</span></div></footer>
    </section>
  </section>
}
