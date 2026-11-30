import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { CalendarDays, Check, ClipboardList, Download, History, Plus, Printer, Wrench, X } from 'lucide-react'
import { db, now, uid, type Asset, type MaintenanceRequest, type MaintenanceTask, type MaintenanceHistory, type ChecklistRun } from './db'
import type { SupabaseClient } from '@supabase/supabase-js'
import { loadMaintenanceRequests, saveMaintenanceRequest, completeMaintenanceRequest, saveMaintenanceTask, updateMaintenanceTaskStatus, importLegacyMaintenanceData } from './lib/maintenanceCloud'
import { loadChecklistCloud } from './lib/checklistCloud'
import MaintenanceScheduleManager from './MaintenanceScheduleManager'
import MaintenancePlanTree from './MaintenancePlanTree'

type Props = {
  organizationId: string
  organizationName: string
  assets: Asset[]
  userId?: string
  userLabel: string
  userRoleLabel: string
  canView: boolean
  canCreate: boolean
  canUpdate: boolean
  canManage: boolean
  supabaseClient?: SupabaseClient | null
  mode: 'repair' | 'maintenance'
}

const today = () => { const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()); const part=(type:string)=>parts.find(item=>item.type===type)?.value||''; return part('year')+'-'+part('month')+'-'+part('day') }
const dateLabel = (value?: string) => value ? new Date(value + 'T00:00:00').toLocaleDateString('vi-VN') : '—'
const emptyRequest = (organizationId: string, userLabel: string): MaintenanceRequest => ({
  id: uid(), organizationId, assetId: '', targetKind: 'equipment', targetLabel: '', targetLocation: '', requestDate: today(), dueDate: '', kind: 'Sửa chữa',
  description: '', parts: '', readings: '', requestedBy: userLabel, status: 'Chưa hoàn thành',
  result: '', performedBy: '', createdAt: now(), updatedAt: now()
})
const emptyTask = (organizationId: string): MaintenanceTask => ({
  id: uid(), organizationId, assetId: '', title: '', dueDate: today(), frequency: 'Một lần',
  status: 'Chờ thực hiện', checklist: '', readings: '', notes: '', createdAt: now(), updatedAt: now()
})

export default function MaintenancePanel({ organizationId, organizationName, assets, userId, userLabel, userRoleLabel, canView, canCreate, canUpdate, canManage, supabaseClient, mode }: Props) {
  const tab=mode==='maintenance'?'schedule':'requests'
  const [requests, setRequests] = useState<MaintenanceRequest[]>([])
  const [tasks, setTasks] = useState<MaintenanceTask[]>([])
  const [history, setHistory] = useState<MaintenanceHistory[]>([])
  const [requestEditor, setRequestEditor] = useState<MaintenanceRequest|null>(null)
  const [taskEditor, setTaskEditor] = useState<MaintenanceTask|null>(null)
  const [historyFor, setHistoryFor] = useState<string|null>(null)
  const [filter, setFilter] = useState<'all'|'open'|'done'>('all')
  const [taskPeriod,setTaskPeriod]=useState<'week'|'month'|'quarter'|'year'|'all'>('month')
  const [maintenanceView,setMaintenanceView]=useState<'plan'|'tasks'>('plan')
  const [error, setError] = useState('')
  const [notice,setNotice]=useState('')
  const [busy, setBusy] = useState(false)
  const [printRequest, setPrintRequest] = useState<MaintenanceRequest|null>(null)
  const [completionEditor, setCompletionEditor] = useState<{row:MaintenanceRequest;performedBy:string;completionReadings:string;conditionAfterRepair:string;result:MaintenanceRequest['result']}|null>(null)
  const [legacyLocalCounts,setLegacyLocalCounts]=useState<{requests:number;tasks:number;history:number}|null>(null)
  const [importingLegacy,setImportingLegacy]=useState(false)

  useEffect(()=>{
    if(!printRequest)return
    const timer=window.setTimeout(()=>window.print(),140)
    const onAfterPrint=()=>setPrintRequest(null)
    window.addEventListener('afterprint',onAfterPrint)
    return()=>{window.clearTimeout(timer);window.removeEventListener('afterprint',onAfterPrint)}
  },[printRequest])

  const reload = async (isCurrent: () => boolean = () => true) => {
    if (!canView) { setRequests([]);setTasks([]);setHistory([]);setLegacyLocalCounts(null);return }
    if (!organizationId) {
      if (isCurrent()) { setRequests([]); setTasks([]); setHistory([]);setLegacyLocalCounts(null) }
      return
    }
    const cloudBundle=supabaseClient&&organizationId!=='local-preview'
      ? await loadMaintenanceRequests(supabaseClient,organizationId) : null
    let requestRows:MaintenanceRequest[]
    let taskRows:MaintenanceTask[]
    let historyRows:MaintenanceHistory[]
    if(cloudBundle){
      requestRows=cloudBundle.requests;taskRows=cloudBundle.tasks;historyRows=cloudBundle.history
    }else{
      [requestRows,taskRows,historyRows]=await Promise.all([
        db.maintenanceRequests.where('organizationId').equals(organizationId).toArray(),
        db.maintenanceTasks.where('organizationId').equals(organizationId).toArray(),
        db.maintenanceHistory.where('organizationId').equals(organizationId).toArray()
      ])
    }
    // A previous organization's IndexedDB read may finish after the user switches tenants.
    // Never let that stale result replace the currently selected organization's view.
    if (!isCurrent()) return
    setRequests(requestRows.sort((a,b)=>b.requestDate.localeCompare(a.requestDate)||b.updatedAt.localeCompare(a.updatedAt)))
    setTasks(taskRows.sort((a,b)=>a.dueDate.localeCompare(b.dueDate)))
    setHistory(historyRows.sort((a,b)=>b.occurredAt.localeCompare(a.occurredAt)))
    if(cloudBundle){
      const [localRequests,localTasks,localHistory]=await Promise.all([
        db.maintenanceRequests.where('organizationId').equals(organizationId).toArray(),
        db.maintenanceTasks.where('organizationId').equals(organizationId).toArray(),
        db.maintenanceHistory.where('organizationId').equals(organizationId).toArray()
      ])
      if(!isCurrent())return
      const cloudRequestIds=new Set(requestRows.map(row=>row.id)),cloudTaskIds=new Set(taskRows.map(row=>row.id)),cloudHistoryIds=new Set(historyRows.map(row=>row.id))
      setLegacyLocalCounts({
        requests:localRequests.filter(row=>!cloudRequestIds.has(row.id)).length,
        tasks:localTasks.filter(row=>!cloudTaskIds.has(row.id)).length,
        history:localHistory.filter(row=>!cloudHistoryIds.has(row.id)).length
      })
    }else setLegacyLocalCounts(null)
  }
  useEffect(()=>{
    let active=true
    setRequests([]);setTasks([]);setHistory([]);setLegacyLocalCounts(null)
    const refresh=()=>{void reload(()=>active).catch(e=>{if(active)setError(e instanceof Error?e.message:String(e))})}
    refresh()
    window.addEventListener('baotri:maintenance-updated',refresh)
    return()=>{active=false;window.removeEventListener('baotri:maintenance-updated',refresh)}
  },[organizationId,supabaseClient,canView])

  const importLegacyData=async()=>{
    if(!supabaseClient||organizationId==='local-preview'||!canManage||importingLegacy)return
    setImportingLegacy(true);setError('');setNotice('')
    try{
      const [localRequests,localTasks,localHistory,cloud]=await Promise.all([
        db.maintenanceRequests.where('organizationId').equals(organizationId).toArray(),
        db.maintenanceTasks.where('organizationId').equals(organizationId).toArray(),
        db.maintenanceHistory.where('organizationId').equals(organizationId).toArray(),
        loadMaintenanceRequests(supabaseClient,organizationId)
      ])
      const cloudRequestIds=new Set(cloud.requests.map(row=>row.id)),cloudTaskIds=new Set(cloud.tasks.map(row=>row.id)),cloudHistoryIds=new Set(cloud.history.map(row=>row.id))
      const requestsToImport=localRequests.filter(row=>!cloudRequestIds.has(row.id))
      const tasksToImport=localTasks.filter(row=>!cloudTaskIds.has(row.id))
      const historyToImport=localHistory.filter(row=>!cloudHistoryIds.has(row.id))
      const result=await importLegacyMaintenanceData(supabaseClient,organizationId,requestsToImport,tasksToImport,historyToImport,[...cloudRequestIds],[...cloudTaskIds])
      setNotice('Đã chuyển lên Cloud: '+result.requestsImported+' Phiếu yêu cầu, '+result.tasksImported+' lịch bảo dưỡng và '+result.historyImported+' sự kiện lịch sử.')
      if(result.errors.length)setError(result.errors.slice(0,4).join(' · ')+(result.errors.length>4?' · …':''))
      await reload()
    }catch(cause){setError(cause instanceof Error?cause.message:String(cause))}
    finally{setImportingLegacy(false)}
  }

  const selectableAssets = assets.filter(asset => !asset.deletedAt && !asset.archivedAt)
  const assetName = (id:string) => { const asset=assets.find(item=>item.id===id); return asset ? asset.code+' · '+asset.name : 'Thiết bị không còn trong danh sách' }
  const requestTargetName = (row:MaintenanceRequest) => row.assetId ? assetName(row.assetId) : [row.targetLabel||'Đối tượng chưa xác định',row.targetLocation].filter(Boolean).join(' · ')
  const visibleRequests = useMemo(()=>requests.filter(row=>row.kind==='Sửa chữa'&&(filter==='all'||(filter==='open'?row.status!=='Hoàn thành':row.status==='Hoàn thành'))),[requests,filter])
  const openRequests = requests.filter(row=>row.kind==='Sửa chữa'&&row.status!=='Hoàn thành')
  const dueToday = openRequests.filter(row=>row.dueDate===today())
  const overdue = openRequests.filter(row=>row.dueDate!==undefined&&row.dueDate<today())
  const openTasks = tasks.filter(row=>row.status!=='Hoàn thành')
  const tasksDueToday = openTasks.filter(row=>row.dueDate===today())
  const tasksOverdue = openTasks.filter(row=>row.status==='Quá hạn'||row.dueDate<today())
  const planRange=useMemo(()=>{
    const d=new Date(today()+'T00:00:00Z');let from=new Date(d),to=new Date(d)
    if(taskPeriod==='week'){const offset=(d.getUTCDay()+6)%7;from.setUTCDate(d.getUTCDate()-offset);to=new Date(from);to.setUTCDate(from.getUTCDate()+6)}
    else if(taskPeriod==='month'){from.setUTCDate(1);to=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0))}
    else if(taskPeriod==='quarter'){const month=Math.floor(d.getUTCMonth()/3)*3;from=new Date(Date.UTC(d.getUTCFullYear(),month,1));to=new Date(Date.UTC(d.getUTCFullYear(),month+3,0))}
    else if(taskPeriod==='year'){from=new Date(Date.UTC(d.getUTCFullYear(),0,1));to=new Date(Date.UTC(d.getUTCFullYear(),11,31))}
    return {from:from.toISOString().slice(0,10),to:to.toISOString().slice(0,10)}
  },[taskPeriod])
  const visibleTasks=taskPeriod==='all'?tasks:tasks.filter(row=>row.dueDate>=planRange.from&&row.dueDate<=planRange.to)

  const addHistory = async (recordType:'request'|'task', recordId:string, eventType:MaintenanceHistory['eventType'], summary:string, before?:unknown, after?:unknown) => {
    await db.maintenanceHistory.add({
      id:uid(), organizationId, recordType, recordId, eventType, summary,
      actorUserId:userId, actorLabel:userLabel, occurredAt:now(),
      beforeSnapshot:before?JSON.stringify(before):undefined,
      afterSnapshot:after?JSON.stringify(after):undefined
    })
  }
  const saveRequest = async (event:FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if(!requestEditor||busy)return
    const existingRequest=requests.some(row=>row.id===requestEditor.id)
    if(existingRequest?!canUpdate:!canCreate)return
    if(((requestEditor.targetKind||'equipment')==='equipment'&&!requestEditor.assetId)||((requestEditor.targetKind||'equipment')!=='equipment'&&!requestEditor.targetLabel?.trim())||!requestEditor.description.trim()||!requestEditor.requestedBy.trim()){setError('Chọn thiết bị hoặc nhập đối tượng cần sửa chữa, nội dung và người yêu cầu.');return}
    if((requestEditor.targetKind||'equipment')==='equipment'&&!selectableAssets.some(asset=>asset.id===requestEditor.assetId)){setError('Thiết bị đã lưu trữ hoặc đã xóa khỏi danh sách quản lý. Hãy chọn thiết bị đang được quản lý.');return}
    setBusy(true);setError('')
    try{
      const value:MaintenanceRequest={...requestEditor,organizationId,description:requestEditor.description.trim(),requestedBy:requestEditor.requestedBy.trim(),performedBy:requestEditor.performedBy.trim(),dueDate:requestEditor.dueDate||undefined,updatedAt:now()}
      if(supabaseClient&&organizationId!=='local-preview'){
        await saveMaintenanceRequest(supabaseClient,organizationId,value,requests.some(row=>row.id===value.id))
      }else{
        const previous=await db.maintenanceRequests.get(requestEditor.id)
        await db.transaction('rw',[db.maintenanceRequests,db.maintenanceHistory],async()=>{
          await db.maintenanceRequests.put(value)
          await addHistory('request',value.id,previous?(previous.status!==value.status?'status_changed':'updated'):'created',previous?'Cập nhật Phiếu sửa chữa':'Tạo phiếu sửa chữa',previous,value)
        })
      }
      setRequestEditor(null);await reload();window.dispatchEvent(new Event('baotri:maintenance-updated'))
    }catch(e){setError(e instanceof Error?e.message:String(e))}finally{setBusy(false)}
  }
  const saveTask = async (event:FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if(!taskEditor||busy)return
    const existingTask=tasks.some(row=>row.id===taskEditor.id)
    if(existingTask?!canUpdate:!canCreate)return
    if(!taskEditor.assetId||!taskEditor.title.trim()){setError('Chọn thiết bị và nhập nội dung công việc.');return}
    if(!selectableAssets.some(asset=>asset.id===taskEditor.assetId)){setError('Thiết bị đã lưu trữ hoặc đã xóa khỏi danh sách quản lý. Hãy chọn thiết bị đang được quản lý.');return}
    setBusy(true);setError('')
    try{
      const previous=tasks.find(row=>row.id===taskEditor.id)||await db.maintenanceTasks.get(taskEditor.id)
      const value:MaintenanceTask={...taskEditor,organizationId,title:taskEditor.title.trim(),updatedAt:now()}
      if(supabaseClient&&organizationId!=='local-preview'){
        await saveMaintenanceTask(supabaseClient,organizationId,value)
      }else{
        await db.transaction('rw',[db.maintenanceTasks,db.maintenanceHistory],async()=>{
          await db.maintenanceTasks.put(value)
          await addHistory('task',value.id,previous?'updated':'created',previous?'Cập nhật lịch bảo dưỡng định kỳ':'Tạo lịch bảo dưỡng định kỳ',previous,value)
        })
      }
      setTaskEditor(null);await reload();window.dispatchEvent(new Event('baotri:maintenance-updated'))
    }catch(e){setError(e instanceof Error?e.message:String(e))}finally{setBusy(false)}
  }
  const completeRequest = (row:MaintenanceRequest) => {
    if(!canUpdate||row.status==='Hoàn thành')return
    setError('')
    setCompletionEditor({row,performedBy:userLabel,completionReadings:row.completionReadings||'',conditionAfterRepair:row.conditionAfterRepair||'',result:row.result||'Đạt'})
  }
  const saveCompletion = async (event:FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if(!completionEditor||busy||!canUpdate)return
    const performedBy=completionEditor.performedBy.trim()
    const completionReadings=completionEditor.completionReadings.trim()
    const conditionAfterRepair=completionEditor.conditionAfterRepair.trim()
    if(!performedBy||!completionReadings||!conditionAfterRepair||!completionEditor.result){
      setError('Bắt buộc nhập người thực hiện, thông số sau sửa chữa, tình trạng thiết bị sau sửa chữa và kết quả.')
      return
    }
    setBusy(true);setError('')
    try{
      const row=completionEditor.row
      const value:MaintenanceRequest={...row,status:'Hoàn thành',result:completionEditor.result,performedBy,completionReadings,conditionAfterRepair,completedAt:now(),updatedAt:now()}
      if(supabaseClient&&organizationId!=='local-preview'){
        await completeMaintenanceRequest(supabaseClient,organizationId,row.id,{performedBy,completionReadings,conditionAfterRepair,result:completionEditor.result})
      }else{
        await db.transaction('rw',[db.maintenanceRequests,db.maintenanceHistory],async()=>{
          await db.maintenanceRequests.put(value)
          await addHistory('request',row.id,'completed','Hoàn thành Phiếu YC – đã ghi nhận thông số và tình trạng sau xử lý',row,value)
        })
      }
      setCompletionEditor(null);await reload();window.dispatchEvent(new Event('baotri:maintenance-updated'))
    }catch(e){setError(e instanceof Error?e.message:String(e))}finally{setBusy(false)}
  }
  const updateTaskStatus = async (row:MaintenanceTask,status:MaintenanceTask['status']) => {
    if(!canUpdate)return
    const value={...row,status,completedAt:status==='Hoàn thành'?now():undefined,updatedAt:now()}
    try{
      setError('')
      if(supabaseClient&&organizationId!=='local-preview'){
        await updateMaintenanceTaskStatus(supabaseClient,organizationId,row.id,status)
      }else{
        await db.transaction('rw',[db.maintenanceTasks,db.maintenanceHistory],async()=>{
          await db.maintenanceTasks.put(value)
          await addHistory('task',row.id,'status_changed','Cập nhật trạng thái công việc: '+status,row,value)
        })
      }
      await reload();window.dispatchEvent(new Event('baotri:maintenance-updated'))
    }catch(cause){setError(cause instanceof Error?cause.message:String(cause))}
  }
  const exportTasks = async () => {
    if(!tasks.length){setError('Chưa có lịch bảo dưỡng để xuất Excel.');return}
    try{
      setError('')
      const {downloadExcelReport}=await import('./lib/excelExport')
      const headers=['Ngày đến hạn','Mã thiết bị','Tên thiết bị','Công việc','Chu kỳ','Trạng thái','Các bước','Thông số','Ghi chú']
      const rows=tasks.map(row=>{const asset=assets.find(item=>item.id===row.assetId);return {'Ngày đến hạn':dateLabel(row.dueDate),'Mã thiết bị':asset?.code||'','Tên thiết bị':asset?.name||'','Công việc':row.title,'Chu kỳ':row.frequency,'Trạng thái':row.status,'Các bước':row.checklist||'','Thông số':row.readings||'','Ghi chú':row.notes||''}})
      await downloadExcelReport(rows,'lich-bao-duong-dinh-ky.xlsx','LỊCH BẢO DƯỠNG ĐỊNH KỲ','Lịch bảo dưỡng',headers,'landscape',organizationName)
    }catch(cause){setError('Xuất Excel lịch bảo dưỡng thất bại: '+(cause instanceof Error?cause.message:String(cause)))}
  }
  const exportRequests = async () => {
    if(!visibleRequests.length){setError('Không có Phiếu YC trong danh sách hiện tại để xuất Excel.');return}
    try{
      setError('')
      const {downloadExcelReport}=await import('./lib/excelExport')
      const headers=['Ngày yêu cầu','Hạn hoàn thành','Loại đối tượng','Đối tượng','Vị trí','Mã thiết bị','Tên thiết bị','Loại yêu cầu','Nội dung','Thông số ban đầu','Thông số sau xử lý','Tình trạng sau xử lý','Vật tư / phụ tùng','Trạng thái','Kết quả','Người yêu cầu','Người hoàn thành']
      const rows=visibleRequests.map(row=>{const asset=assets.find(item=>item.id===row.assetId);return {'Ngày yêu cầu':dateLabel(row.requestDate),'Hạn hoàn thành':dateLabel(row.dueDate),'Loại đối tượng':row.targetKind||'equipment','Đối tượng':row.targetLabel||'','Vị trí':row.targetLocation||'','Mã thiết bị':asset?.code||'','Tên thiết bị':asset?.name||'','Loại yêu cầu':row.kind,'Nội dung':row.description,'Thông số ban đầu':row.readings||'','Thông số sau xử lý':row.completionReadings||'','Tình trạng sau xử lý':row.conditionAfterRepair||'','Vật tư / phụ tùng':row.parts||'','Trạng thái':row.status,'Kết quả':row.result||'','Người yêu cầu':row.requestedBy,'Người hoàn thành':row.performedBy||''}})
      await downloadExcelReport(rows,'phieu-bao-duong-sua-chua.xlsx','PHIẾU YÊU CẦU SỬA CHỮA','Phiếu yêu cầu',headers,'landscape',organizationName)
    }catch(cause){setError('Xuất Excel Phiếu YC thất bại: '+(cause instanceof Error?cause.message:String(cause)))}
  }

  if(!canView)return <section className="panel"><h2>Không có quyền xem phân hệ {mode==='repair'?'Sửa chữa':'Bảo trì'}</h2></section>
  return <div className="maintenance-workspace">
    <section className="welcome"><div><div className="eyebrow">BAOTRI MINI · {mode==='repair'?'SỬA CHỮA':'BẢO TRÌ'}</div><h2>{mode==='repair'?'Sửa chữa':'Bảo trì – Bảo dưỡng'}</h2><p>{mode==='repair'?'Tiếp nhận, xử lý và theo dõi các yêu cầu sửa chữa phát sinh.':'Lập và theo dõi lịch bảo trì, bảo dưỡng định kỳ theo từng thiết bị.'}</p><small className="maintenance-local-note">Dữ liệu được lưu trên Cloud và liên kết với lịch sử chung của thiết bị.</small></div><div className="welcome-icon"><Wrench size={40}/></div></section>
    <div className="maintenance-alert-grid">
      {mode==='repair'?<>
        <div className="stat-card"><div className="stat-icon red"><ClipboardList size={19}/></div><div><small>Phiếu sửa chữa chưa hoàn thành</small><strong>{openRequests.length}</strong><span>Theo dõi đến khi xác nhận kết quả</span></div></div>
        <div className="stat-card"><div className="stat-icon orange"><CalendarDays size={19}/></div><div><small>Phiếu đến hạn hôm nay</small><strong>{dueToday.length}</strong><span>{dateLabel(today())}</span></div></div>
        <div className="stat-card"><div className="stat-icon red"><Wrench size={19}/></div><div><small>Phiếu quá hạn</small><strong>{overdue.length}</strong><span>Cần ưu tiên xử lý</span></div></div>
      </>:<>
        <div className="stat-card"><div className="stat-icon blue"><CalendarDays size={19}/></div><div><small>Công việc bảo trì chưa hoàn thành</small><strong>{openTasks.length}</strong><span>Trong các lịch đã lập</span></div></div>
        <div className="stat-card"><div className="stat-icon orange"><CalendarDays size={19}/></div><div><small>Đến hạn hôm nay</small><strong>{tasksDueToday.length}</strong><span>{dateLabel(today())}</span></div></div>
        <div className="stat-card"><div className="stat-icon red"><Wrench size={19}/></div><div><small>Quá hạn</small><strong>{tasksOverdue.length}</strong><span>Cần ưu tiên thực hiện</span></div></div>
      </>}
    </div>
    <div className="panel maintenance-panel">
      <div className="panel-head"><div><h2>{mode==='repair'?'Phiếu sửa chữa':'Kế hoạch và lịch bảo trì'}</h2><p>{mode==='repair'?'Ghi nhận các sự cố phát sinh, không phụ thuộc kế hoạch định kỳ.':'Theo dõi công việc theo thiết bị, chu kỳ và ngày đến hạn.'}</p></div><div className="top-actions">
        <button type="button" className="soft-btn" onClick={()=>void (mode==='repair'?exportRequests():exportTasks())}><Download size={15}/> Xuất Excel</button>
        {canCreate&&<button type="button" className="primary-btn" onClick={()=>{setError('');mode==='repair'?setRequestEditor(emptyRequest(organizationId,userLabel)):setTaskEditor(emptyTask(organizationId))}}><Plus size={15}/> {mode==='repair'?'Tạo phiếu sửa chữa':'Thêm công việc bảo trì'}</button>}
      </div></div>
      {legacyLocalCounts&&(legacyLocalCounts.requests+legacyLocalCounts.tasks+legacyLocalCounts.history)>0&&<section className="panel maintenance-legacy-warning">
      <b>Phát hiện dữ liệu bảo trì cũ chỉ lưu trên trình duyệt này</b>
      <p>{legacyLocalCounts.requests} Phiếu yêu cầu · {legacyLocalCounts.tasks} lịch bảo dưỡng · {legacyLocalCounts.history} sự kiện lịch sử chưa có trên Cloud. Bản Local sẽ được giữ nguyên; không xóa dữ liệu trình duyệt cho đến khi đối chiếu xong.</p>
      {canManage&&<button type="button" className="primary-btn" onClick={()=>void importLegacyData()} disabled={importingLegacy}>{importingLegacy?'Đang chuyển dữ liệu…':'Chuyển dữ liệu cũ lên Cloud'}</button>}
    </section>}
    {notice&&<div className="maintenance-success-notice">{notice}</div>}

      {tab==='requests'?<>
        <div className="maintenance-toolbar"><label>Trạng thái <select value={filter} onChange={event=>setFilter(event.target.value as typeof filter)}><option value="all">Tất cả</option><option value="open">Chưa hoàn thành</option><option value="done">Hoàn thành</option></select></label></div>
        <div className="table-wrap table-standard-wrap"><table className="table-standard maintenance-table"><thead><tr><th>Ngày YC</th><th>Hạn hoàn thành</th><th>Đối tượng</th><th>Loại</th><th>Nội dung yêu cầu</th><th>Trạng thái</th><th>Kết quả</th><th>Người yêu cầu</th><th>Người hoàn thành</th><th>Thao tác</th></tr></thead><tbody>
          {visibleRequests.map(row=><tr key={row.id} className={row.status!=='Hoàn thành'?'maintenance-open-row':''}><td>{dateLabel(row.requestDate)}</td><td>{dateLabel(row.dueDate)}</td><td>{requestTargetName(row)}</td><td>{row.kind}</td><td>{row.description}</td><td><span className={'status '+(row.status==='Hoàn thành'?'green':'red')}>{row.status}</span></td><td>{row.result||'Đang chờ xử lý'}{row.conditionAfterRepair&&<small>{row.conditionAfterRepair}</small>}</td><td>{row.requestedBy}</td><td>{row.performedBy||'—'}{row.completedAt&&<small>{new Date(row.completedAt).toLocaleString('vi-VN')}</small>}</td><td className="actions"><button className="text-btn" onClick={()=>setPrintRequest(row)}><Printer size={13}/> In phiếu</button>{canUpdate&&<>{row.status!=='Hoàn thành'&&<><button className="text-btn" onClick={()=>setRequestEditor(row)}>Sửa</button><button className="text-btn success-text" onClick={()=>void completeRequest(row)}>Hoàn thành</button></>}</>}<button className="text-btn" onClick={()=>setHistoryFor(historyFor===row.id?null:row.id)}><History size={13}/> Lịch sử</button></td></tr>)}
          {visibleRequests.length===0&&<tr><td colSpan={10}><div className="table-empty-state">Chưa có Phiếu YC phù hợp.</div></td></tr>}
        </tbody></table></div>
        {historyFor&&<section className="maintenance-history"><h3>Lịch sử thao tác · {requests.find(row=>row.id===historyFor)?requestTargetName(requests.find(row=>row.id===historyFor)!):'Phiếu yêu cầu'}</h3>{history.filter(item=>item.recordType==='request'&&item.recordId===historyFor).map(item=><div key={item.id}><b>{item.summary}</b><small>{item.actorLabel} · {new Date(item.occurredAt).toLocaleString('vi-VN')}</small></div>)}{history.filter(item=>item.recordType==='request'&&item.recordId===historyFor).length===0&&<p>Chưa có lịch sử.</p>}</section>}
      </>:<>
        {supabaseClient&&organizationId!=='local-preview'&&<MaintenanceScheduleManager organizationId={organizationId} assets={assets} client={supabaseClient} canCreate={canCreate} canUpdate={canUpdate} onGenerated={()=>{void reload();window.dispatchEvent(new Event('baotri:maintenance-updated'))}}/>}
        <div className="maintenance-plan-toolbar">
          <label>Kỳ xem kế hoạch <select value={taskPeriod} onChange={event=>setTaskPeriod(event.target.value as typeof taskPeriod)}><option value="week">Tuần hiện tại</option><option value="month">Tháng hiện tại</option><option value="quarter">Quý hiện tại</option><option value="year">Năm hiện tại</option><option value="all">Toàn bộ lịch</option></select></label>
          <div className="maintenance-view-switch"><button type="button" className={maintenanceView==='plan'?'active':''} onClick={()=>setMaintenanceView('plan')}>Cây kế hoạch</button><button type="button" className={maintenanceView==='tasks'?'active':''} onClick={()=>setMaintenanceView('tasks')}>Danh sách công việc</button></div>
          <span>{taskPeriod==='all'?'Toàn bộ lịch bảo trì':'Từ '+dateLabel(planRange.from)+' đến '+dateLabel(planRange.to)}</span>
        </div>
        {maintenanceView==='plan'
          ? <MaintenancePlanTree organizationName={organizationName} userLabel={userLabel} userRoleLabel={userRoleLabel} assets={assets} tasks={visibleTasks} period={taskPeriod} rangeLabel={taskPeriod==='all'?'Toàn bộ lịch bảo trì':'Từ '+dateLabel(planRange.from)+' đến '+dateLabel(planRange.to)}/>
          : <div className="table-wrap table-standard-wrap"><table className="table-standard maintenance-table"><thead><tr><th>Ngày đến hạn</th><th>Thiết bị</th><th>Cấp độ</th><th>Công việc</th><th>Chu kỳ</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>
          {visibleTasks.map(row=><tr key={row.id}><td>{dateLabel(row.dueDate)}</td><td>{assetName(row.assetId)}</td><td>{row.scheduleLevel?'Cấp '+row.scheduleLevel:'—'}</td><td>{row.title}</td><td>{row.frequency}</td><td><span className={'status '+(row.status==='Hoàn thành'?'green':row.status==='Quá hạn'?'red':'orange')}>{row.status}</span></td><td className="actions">{canUpdate&&<>{!row.scheduleConfigId&&row.status!=='Hoàn thành'&&<button className="text-btn" onClick={()=>setTaskEditor(row)}>Sửa</button>}<select disabled={row.status==='Hoàn thành'} aria-label="Cập nhật trạng thái lịch bảo dưỡng" value={row.status} onChange={event=>void updateTaskStatus(row,event.target.value as MaintenanceTask['status'])}><option>Chờ thực hiện</option><option>Đang thực hiện</option><option>Hoàn thành</option><option>Quá hạn</option></select></>}<button className="text-btn" onClick={()=>setHistoryFor(historyFor===row.id?null:row.id)}><History size={13}/> Lịch sử</button></td></tr>)}
          {visibleTasks.length===0&&<tr><td colSpan={7}><div className="table-empty-state">Không có công việc trong kỳ đã chọn.</div></td></tr>}
        </tbody></table></div>}
        {historyFor&&<section className="maintenance-history"><h3>Lịch sử lịch bảo dưỡng · {assetName(tasks.find(row=>row.id===historyFor)?.assetId||'')}</h3>{history.filter(item=>item.recordType==='task'&&item.recordId===historyFor).map(item=><div key={item.id}><b>{item.summary}</b><small>{item.actorLabel} · {new Date(item.occurredAt).toLocaleString('vi-VN')}</small></div>)}{history.filter(item=>item.recordType==='task'&&item.recordId===historyFor).length===0&&<p>Chưa có lịch sử.</p>}</section>}
      </>}
      {error&&<div className="auth-error">{error}</div>}
      <div className="footnote"><History size={14}/> Mọi lần tạo, sửa và đổi trạng thái được ghi vào lịch sử riêng của phân hệ. Viewer chỉ được xem.</div>
    </div>
    {printRequest&&<section className="maintenance-print-sheet" aria-label="Phiếu sửa chữa">
      <header className="maintenance-print-header"><div><strong className="baotri-print-org-name">{organizationName||'ĐƠN VỊ / DOANH NGHIỆP'}</strong><span className="baotri-print-brand">BAOTRI MINI · PHIẾU SỬA CHỮA</span></div><small>Ngày in: {new Date().toLocaleString('vi-VN')}</small></header>
      <h1>PHIẾU YÊU CẦU SỬA CHỮA</h1>
      <p className="maintenance-print-number">Mã phiếu: <b>{printRequest.id.slice(0,8).toUpperCase()}</b> · Ngày yêu cầu: <b>{dateLabel(printRequest.requestDate)}</b></p>
      <h2>1. Thông tin thiết bị và yêu cầu</h2>
      <table><tbody><tr><th>Loại đối tượng</th><td>{printRequest.targetKind==='system'?'Hệ thống / hạ tầng / khu vực':'Thiết bị'}</td><th>Đối tượng</th><td>{requestTargetName(printRequest)}</td></tr><tr><th>Loại yêu cầu</th><td>{printRequest.kind}</td><th>Hạn hoàn thành</th><td>{dateLabel(printRequest.dueDate)}</td></tr><tr><th>Người yêu cầu</th><td>{printRequest.requestedBy||'—'}</td><th>Trạng thái</th><td>{printRequest.status}</td></tr></tbody></table>
      <h2>2. Nội dung yêu cầu</h2><div className="maintenance-print-text">{printRequest.description||'—'}</div>
      <h2>3. Thông số trước khi xử lý</h2><div className="maintenance-print-text">{printRequest.readings||'Chưa ghi nhận.'}</div>
      <h2>4. Vật tư / phụ tùng đề xuất hoặc đã sử dụng</h2><div className="maintenance-print-text">{printRequest.parts||'Không ghi nhận.'}</div>
      <h2>5. Kết quả sau xử lý</h2><div className="maintenance-print-text"><b>Thông số sau sửa chữa / bảo dưỡng:</b><br/>{printRequest.completionReadings||'Chưa ghi nhận.'}<br/><b>Tình trạng thiết bị sau sửa chữa / bảo dưỡng:</b><br/>{printRequest.conditionAfterRepair||'Chưa ghi nhận.'}</div><table><tbody><tr><th>Người thực hiện</th><td>{printRequest.performedBy||'—'}</td><th>Kết quả</th><td>{printRequest.result||'Chưa xác nhận'}</td></tr><tr><th>Thời điểm hoàn thành</th><td colSpan={3}>{printRequest.completedAt?new Date(printRequest.completedAt).toLocaleString('vi-VN'):'—'}</td></tr></tbody></table>
      <div className="maintenance-print-signatures"><div><b>NGƯỜI YÊU CẦU</b><span>(Ký, ghi rõ họ tên)</span></div><div><b>NGƯỜI TIẾP NHẬN</b><span>(Ký, ghi rõ họ tên)</span></div><div><b>NGƯỜI THỰC HIỆN</b><span>(Ký, ghi rõ họ tên)</span></div><div><b>XÁC NHẬN / NGHIỆM THU</b><span>(Ký, ghi rõ họ tên)</span></div></div>
      <footer><span>Phiếu được trích xuất từ dữ liệu Sửa chữa BAOTRI MINI.</span><strong>Người yêu cầu in: {userRoleLabel} — {userLabel}</strong></footer>
    </section>}
    {completionEditor&&<div className="modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget&&!busy)setCompletionEditor(null)}}><section className="modal maintenance-modal"><div className="modal-head"><div><h2>Ghi nhận kết quả sau sửa chữa / bảo dưỡng</h2><p>{requestTargetName(completionEditor.row)} · {completionEditor.row.description}</p></div><button type="button" className="icon-btn" disabled={busy} onClick={()=>setCompletionEditor(null)}><X size={17}/></button></div><form className="form-grid" onSubmit={saveCompletion}>
      <label className="field full-field">Người thực hiện *<input required value={completionEditor.performedBy} onChange={event=>setCompletionEditor({...completionEditor,performedBy:event.target.value})}/></label>
      <label className="field full-field">Thông số sau sửa chữa / bảo dưỡng *<textarea required rows={4} value={completionEditor.completionReadings} onChange={event=>setCompletionEditor({...completionEditor,completionReadings:event.target.value})} placeholder="Ví dụ: điện áp, dòng điện, áp suất, nhiệt độ, tốc độ, độ rung... Ghi rõ giá trị và đơn vị đo."/></label>
      <label className="field full-field">Tình trạng thiết bị sau sửa chữa / bảo dưỡng *<textarea required rows={3} value={completionEditor.conditionAfterRepair} onChange={event=>setCompletionEditor({...completionEditor,conditionAfterRepair:event.target.value})} placeholder="Mô tả tình trạng chạy thử, hoạt động ổn định hay còn lỗi, các hạng mục đã xử lý..."/></label>
      <label className="field">Kết quả *<select required value={completionEditor.result} onChange={event=>setCompletionEditor({...completionEditor,result:event.target.value as MaintenanceRequest['result']})}><option value="">-- Chọn kết quả --</option><option value="Đạt">Đạt</option><option value="Không đạt">Không đạt</option></select></label>
      <div className="modal-actions"><button type="button" className="soft-btn" disabled={busy} onClick={()=>setCompletionEditor(null)}>Hủy</button><button className="primary-btn" disabled={busy}><Check size={15}/> Lưu kết quả và hoàn thành phiếu</button></div>
    </form></section></div>}
    {requestEditor&&<div className="modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)setRequestEditor(null)}}><section className="modal maintenance-modal"><div className="modal-head"><div><h2>{requests.some(row=>row.id===requestEditor.id)?'Cập nhật Phiếu YC':'Tạo Phiếu YC Bảo dưỡng – Sửa chữa'}</h2><p>Phiếu có thể gắn với thiết bị hoặc một hệ thống / khu vực.</p></div><button className="icon-btn" onClick={()=>setRequestEditor(null)}><X size={17}/></button></div><form className="form-grid" onSubmit={saveRequest}>
      <label className="field">Loại đối tượng *<select value={requestEditor.targetKind||"equipment"} onChange={event=>setRequestEditor({...requestEditor,targetKind:event.target.value as "equipment"|"system",assetId:event.target.value==="equipment"?requestEditor.assetId:""})}><option value="equipment">Thiết bị</option><option value="system">Hệ thống / hạ tầng / khu vực</option></select></label>{(requestEditor.targetKind||"equipment")==="equipment"?<label className="field full-field">Thiết bị *<select required value={requestEditor.assetId} onChange={event=>setRequestEditor({...requestEditor,assetId:event.target.value})}><option value="">-- Chọn thiết bị --</option>{selectableAssets.map(asset=><option key={asset.id} value={asset.id}>{asset.code} · {asset.name}</option>)}</select></label>:<><label className="field full-field">Tên hệ thống / hạng mục *</label><input className="field-input" required value={requestEditor.targetLabel||""} onChange={event=>setRequestEditor({...requestEditor,targetLabel:event.target.value})} placeholder="Ví dụ: Hệ thống điện tầng 2"/><label className="field full-field">Vị trí<input value={requestEditor.targetLocation||""} onChange={event=>setRequestEditor({...requestEditor,targetLocation:event.target.value})} placeholder="Ví dụ: Tầng 2, khu văn phòng"/></label></>}
      <label className="field">Ngày yêu cầu *<input required type="date" value={requestEditor.requestDate} onChange={event=>setRequestEditor({...requestEditor,requestDate:event.target.value})}/></label>
      <label className="field">Hạn hoàn thành<input type="date" value={requestEditor.dueDate||''} onChange={event=>setRequestEditor({...requestEditor,dueDate:event.target.value})}/></label>
      <div className="field"><span>Loại nghiệp vụ</span><strong>Sửa chữa</strong></div>
      <label className="field full-field">Nội dung yêu cầu *<textarea required rows={3} value={requestEditor.description} onChange={event=>setRequestEditor({...requestEditor,description:event.target.value})} placeholder="Mô tả hiện tượng, lỗi hoặc công việc cần thực hiện"/></label>
      <label className="field">Người yêu cầu *<input required value={requestEditor.requestedBy} onChange={event=>setRequestEditor({...requestEditor,requestedBy:event.target.value})}/></label>
      <label className="field">Thông số ghi nhận<input value={requestEditor.readings} onChange={event=>setRequestEditor({...requestEditor,readings:event.target.value})}/></label>
      <label className="field full-field">Vật tư / phụ tùng<textarea rows={2} value={requestEditor.parts} onChange={event=>setRequestEditor({...requestEditor,parts:event.target.value})}/></label>
      {requestEditor.status==='Hoàn thành'&&<><label className="field">Người hoàn thành<input value={requestEditor.performedBy} onChange={event=>setRequestEditor({...requestEditor,performedBy:event.target.value})}/></label><label className="field">Kết quả<select value={requestEditor.result} onChange={event=>setRequestEditor({...requestEditor,result:event.target.value as MaintenanceRequest['result']})}><option value="">Chưa xác nhận</option><option>Đạt</option><option>Không đạt</option></select></label></>}
      <div className="modal-actions"><button type="button" className="soft-btn" onClick={()=>setRequestEditor(null)}>Hủy</button><button className="primary-btn" disabled={busy}><Check size={15}/> Lưu Phiếu YC</button></div>
    </form></section></div>}
    {taskEditor&&<div className="modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)setTaskEditor(null)}}><section className="modal maintenance-modal"><div className="modal-head"><div><h2>{tasks.some(row=>row.id===taskEditor.id)?'Cập nhật lịch bảo dưỡng':'Thêm lịch bảo dưỡng định kỳ'}</h2><p>Gắn lịch với thiết bị cụ thể.</p></div><button className="icon-btn" onClick={()=>setTaskEditor(null)}><X size={17}/></button></div><form className="form-grid" onSubmit={saveTask}>
      <label className="field full-field">Thiết bị *<select required value={taskEditor.assetId} onChange={event=>setTaskEditor({...taskEditor,assetId:event.target.value})}><option value="">-- Chọn thiết bị --</option>{selectableAssets.map(asset=><option key={asset.id} value={asset.id}>{asset.code} · {asset.name}</option>)}</select></label>
      <label className="field full-field">Nội dung công việc *<input required value={taskEditor.title} onChange={event=>setTaskEditor({...taskEditor,title:event.target.value})}/></label>
      <label className="field">Ngày đến hạn *<input required type="date" value={taskEditor.dueDate} onChange={event=>setTaskEditor({...taskEditor,dueDate:event.target.value})}/></label>
      <label className="field">Chu kỳ<select value={taskEditor.frequency} onChange={event=>setTaskEditor({...taskEditor,frequency:event.target.value})}>{['Một lần','Hàng ngày','Hàng tuần','Hàng tháng','Hàng quý','6 tháng','Hàng năm'].map(value=><option key={value}>{value}</option>)}</select></label>
      <label className="field">Trạng thái<select value={taskEditor.status} onChange={event=>setTaskEditor({...taskEditor,status:event.target.value as MaintenanceTask['status']})}>{['Chờ thực hiện','Đang thực hiện','Hoàn thành','Quá hạn'].map(value=><option key={value}>{value}</option>)}</select></label>
      <label className="field full-field">Các bước công việc<textarea rows={4} value={taskEditor.checklist} onChange={event=>setTaskEditor({...taskEditor,checklist:event.target.value})} placeholder="Mỗi dòng một hạng mục"/></label>
      <label className="field">Thông số ghi nhận<input value={taskEditor.readings} onChange={event=>setTaskEditor({...taskEditor,readings:event.target.value})}/></label>
      <label className="field full-field">Ghi chú<textarea rows={2} value={taskEditor.notes} onChange={event=>setTaskEditor({...taskEditor,notes:event.target.value})}/></label>
      <div className="modal-actions"><button type="button" className="soft-btn" onClick={()=>setTaskEditor(null)}>Hủy</button><button className="primary-btn" disabled={busy}><Check size={15}/> Lưu lịch</button></div>
    </form></section></div>}
  </div>
}


export function MaintenanceDashboardSummary({organizationId,assets,onOpen,supabaseClient}:{organizationId:string;assets:Asset[];onOpen:()=>void;supabaseClient?:SupabaseClient|null}) {
  const [pendingRequests,setPendingRequests]=useState<MaintenanceRequest[]>([])
  const [openTasks,setOpenTasks]=useState<MaintenanceTask[]>([])
  useEffect(()=>{
    let active=true
    const load=async()=>{
      try{
        let requests:MaintenanceRequest[],tasks:MaintenanceTask[]
        if(supabaseClient&&organizationId!=='local-preview'){
          const bundle=await loadMaintenanceRequests(supabaseClient,organizationId)
          requests=bundle.requests;tasks=bundle.tasks
        }else{
          [requests,tasks]=await Promise.all([
            db.maintenanceRequests.where('organizationId').equals(organizationId).toArray(),
            db.maintenanceTasks.where('organizationId').equals(organizationId).toArray()
          ])
        }
        if(!active)return
        setPendingRequests(requests.filter(row=>row.status!=='Hoàn thành').sort((a,b)=>(a.dueDate||a.requestDate).localeCompare(b.dueDate||b.requestDate)))
        setOpenTasks(tasks.filter(row=>row.status!=='Hoàn thành').sort((a,b)=>a.dueDate.localeCompare(b.dueDate)))
      }catch{if(active){setPendingRequests([]);setOpenTasks([])}}
    }
    void load()
    const refresh=()=>{void load()}
    window.addEventListener('baotri:maintenance-updated',refresh)
    return()=>{active=false;window.removeEventListener('baotri:maintenance-updated',refresh)}
  },[organizationId,supabaseClient])
  const name=(assetId:string,targetLabel?:string,targetLocation?:string)=>{const asset=assets.find(item=>item.id===assetId);return asset?asset.code+' · '+asset.name:[targetLabel||'Đối tượng chưa xác định',targetLocation].filter(Boolean).join(' · ')}
  const totalOpen=pendingRequests.length+openTasks.length
  return <section className="overview-section maintenance-dashboard-section dashboard-clickable" role="button" tabIndex={0} aria-label="Mở Bảo dưỡng – Sửa chữa" onClick={onOpen} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();onOpen()}}}>
    <div className="overview-section-head"><div><h2>Bảo dưỡng – Sửa chữa</h2><p>{pendingRequests.length} Phiếu yêu cầu chưa hoàn thành · {openTasks.length} lịch bảo dưỡng chưa hoàn thành</p></div></div>
    <div className="stat-grid maintenance-dashboard-stats">
      <div className="stat-card"><div className="stat-icon red"><ClipboardList size={19}/></div><div><small>Việc đang chờ</small><strong>{totalOpen}</strong><span>Phiếu yêu cầu và lịch bảo dưỡng</span></div></div>
      <div className="stat-card"><div className="stat-icon orange"><CalendarDays size={19}/></div><div><small>Lịch bảo dưỡng quá hạn</small><strong>{openTasks.filter(row=>row.status==='Quá hạn'||row.dueDate<today()).length}</strong><span>Cần ưu tiên xử lý</span></div></div>
    </div>
    {totalOpen===0?<div className="maintenance-dashboard-empty">Không có Phiếu yêu cầu hoặc lịch bảo dưỡng đang chờ.</div>:<div className="maintenance-dashboard-list">
      {pendingRequests.map(row=><button type="button" key={'request-'+row.id} onClick={onOpen}><span className="maintenance-dashboard-dot"/><span className="maintenance-dashboard-copy"><b>{name(row.assetId,row.targetLabel,row.targetLocation)}</b><small>{row.kind} · {row.description} · Hạn: {row.dueDate?dateLabel(row.dueDate):dateLabel(row.requestDate)}</small></span><span className="status red">{row.dueDate&&row.dueDate<today()?'Quá hạn':'Chưa hoàn thành'}</span></button>)}
      {openTasks.map(row=><button type="button" key={'task-'+row.id} onClick={onOpen}><span className="maintenance-dashboard-dot"/><span className="maintenance-dashboard-copy"><b>{name(row.assetId)}</b><small>Lịch bảo dưỡng: {row.title} · Hạn: {dateLabel(row.dueDate)}</small></span><span className={'status '+(row.status==='Quá hạn'||row.dueDate<today()?'red':'')}>{row.status==='Quá hạn'||row.dueDate<today()?'Quá hạn':row.status}</span></button>)}
    </div>}
  </section>
}


export function MaintenanceAssetHistory({organizationId,assetId,supabaseClient}:{organizationId:string;assetId:string;supabaseClient?:SupabaseClient|null}) {
  const [rows,setRows]=useState<MaintenanceRequest[]>([])
  const [tasks,setTasks]=useState<MaintenanceTask[]>([])
  const [checklistRuns,setChecklistRuns]=useState<ChecklistRun[]>([])
  useEffect(()=>{
    let active=true
    const load=async()=>{
      try{
        if(supabaseClient&&organizationId!=='local-preview'){
          const [maintenanceBundle,checklistBundle]=await Promise.all([
            loadMaintenanceRequests(supabaseClient,organizationId).catch(()=>null),
            loadChecklistCloud(supabaseClient,organizationId,false).catch(()=>null)
          ])
          if(!active)return
          setRows((maintenanceBundle?.requests||[]).filter(row=>row.assetId===assetId).sort((a,b)=>b.requestDate.localeCompare(a.requestDate)))
          setTasks((maintenanceBundle?.tasks||[]).filter(row=>row.assetId===assetId).sort((a,b)=>(b.completedAt||b.dueDate).localeCompare(a.completedAt||a.dueDate)))
          setChecklistRuns((checklistBundle?.runs||[]).filter(row=>row.targetAssetId===assetId).sort((a,b)=>b.completedAt.localeCompare(a.completedAt)))
        }else{
          const [requestRows,taskRows,runRows]=await Promise.all([
            db.maintenanceRequests.where('[organizationId+assetId]').equals([organizationId,assetId]).toArray(),
            db.maintenanceTasks.where('[organizationId+assetId]').equals([organizationId,assetId]).toArray(),
            db.checklistRuns.where('organizationId').equals(organizationId).toArray()
          ])
          if(!active)return
          setRows(requestRows.sort((a,b)=>b.requestDate.localeCompare(a.requestDate)))
          setTasks(taskRows.sort((a,b)=>(b.completedAt||b.dueDate).localeCompare(a.completedAt||a.dueDate)))
          setChecklistRuns(runRows.filter(row=>row.targetAssetId===assetId).sort((a,b)=>b.completedAt.localeCompare(a.completedAt)))
        }
      }catch{
        if(active){setRows([]);setTasks([]);setChecklistRuns([])}
      }
    }
    void load()
    return()=>{active=false}
  },[organizationId,assetId,supabaseClient])
  const entries=[
    ...rows.map(row=>({id:'request-'+row.id,date:row.completedAt||row.requestDate,kind:row.kind,title:row.description,status:row.status,detail:'Người yêu cầu: '+(row.requestedBy||'—')+' · Người thực hiện: '+(row.performedBy||'—')+' · Kết quả: '+(row.result||'Chưa xác nhận')})),
    ...tasks.map(row=>({id:'task-'+row.id,date:row.completedAt||row.dueDate,kind:'Bảo trì định kỳ',title:row.title,status:row.status,detail:'Chu kỳ: '+row.frequency+' · '+[row.checklist,row.readings,row.notes].filter(Boolean).join(' · ')})),
    ...checklistRuns.map(row=>({id:'checklist-'+row.id,date:row.completedAt,kind:'Checklist',title:row.checklistTitle,status:row.outcome,detail:'Người kiểm tra: '+row.inspector+' · '+row.categoryLabel+' · '+row.frequency}))
  ].sort((a,b)=>b.date.localeCompare(a.date))
  return <section className="maintenance-asset-history">
    <h3>Lịch sử thiết bị ({entries.length})</h3>
    {entries.length===0?<p>Chưa có lịch sử Checklist, bảo trì hoặc sửa chữa cho thiết bị này.</p>:<div className="maintenance-asset-history-list">
      {entries.map(row=><article key={row.id}><div><b>{dateLabel(row.date)} · {row.kind}</b><span className={'status '+(row.status==='Hoàn thành'||row.status==='Đạt'?'green':row.status==='Không đạt'||row.status==='Quá hạn'?'red':'orange')}>{row.status}</span></div><p>{row.title}</p><small>{row.detail||'Chưa có ghi chú bổ sung.'}</small></article>)}
    </div>}
  </section>
}
