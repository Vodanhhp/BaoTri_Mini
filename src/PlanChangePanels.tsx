import {useCallback,useEffect,useState,type FormEvent} from 'react'
import { formatDateTimeVN } from './lib/dateTime'
import type {SupabaseClient} from '@supabase/supabase-js'
import {loadOrganizationEquipmentCatalog,type OrganizationEquipmentCatalogRecord} from './lib/smartEquipmentIdClient'
import {OrganizationNameChangePanel} from './OrganizationNameChangePanels'

type PlanCode='A'|'B'|'C'|'D'
type PlanOption={id:PlanCode;name:string;maxDevices:number|null;features:{equipmentGroups:boolean;multipleSites:boolean};idRule:string}
type PlanRequest={
 id:string;organization_id:string;organization_name?:string;
 current_plan_code:PlanCode;requested_plan_code:PlanCode;request_note:string;
 status:'pending'|'approved'|'rejected';requested_at:string;
 requested_by_user_id:string;requested_by_email?:string;requested_by_name?:string;
 reviewed_at?:string;review_note?:string;applied_catalog_version?:string
}

type OrganizationBackupPayload={
 formatVersion:number;backupType:string;organizationId:string;
 organizationName?:string;createdAt?:string;data:Record<string,unknown>
}
type OrganizationBackupHistoryItem={
 id:string;action:'backup'|'restore';fileName:string;fileSizeBytes:number;
 recordCounts:Record<string,number>;performedByLabel:string;performedAt:string
}
const formatBackupBytes=(value:number)=>{
 const bytes=Math.max(0,Number(value)||0)
 if(bytes<1024)return bytes+' B'
 if(bytes<1024*1024)return (bytes/1024).toFixed(1)+' KB'
 return (bytes/(1024*1024)).toFixed(2)+' MB'
}
const backupRecordTotal=(counts?:Record<string,number>)=>
 Object.values(counts??{}).reduce((sum,value)=>sum+Math.max(0,Number(value)||0),0)
const saveOrganizationBackupFile=(fileName:string,backup:OrganizationBackupPayload)=>{
 const blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json;charset=utf-8'})
 const url=URL.createObjectURL(blob)
 const link=document.createElement('a')
 link.href=url;link.download=fileName;document.body.appendChild(link);link.click();link.remove()
 window.setTimeout(()=>URL.revokeObjectURL(url),1500)
}
const number=(value:number)=>new Intl.NumberFormat('vi-VN').format(value)
const dateTime=(value:string)=>value?formatDateTimeVN(value):'—'
const invokeErrorMessage=async(error:unknown)=>{
 const fallback=error instanceof Error?error.message:String(error)
 const context=(error as {context?:unknown}|null)?.context
 if(context instanceof Response){
  try{
   const payload=await context.clone().json() as {error?:unknown;message?:unknown}
   if(typeof payload.message==='string'&&payload.message.trim())return payload.message
   if(typeof payload.error==='string'&&payload.error.trim())return payload.error
  }catch{/* Use the SDK fallback when the body is not JSON. */}
 }
 return fallback
}
const planLabel=(code:PlanCode,plans:PlanOption[])=>{
 const plan=plans.find(item=>item.id===code)
 return plan?'Plan '+code+' — '+plan.name:'Plan '+code
}
const loadPlans=async(baseUrl:string)=>{
 const response=await fetch(baseUrl+'data/baotri-config.json')
 if(!response.ok)throw new Error('Không tải được danh mục Plan chuẩn.')
 const config=await response.json()
 if(!Array.isArray(config.plans))throw new Error('Danh mục Plan chuẩn không hợp lệ.')
 return config.plans as PlanOption[]
}

export function OrganizationPlanPanel({client,organizationId,onClose,onCatalogLoaded}:{client:SupabaseClient;organizationId:string;onClose:()=>void;onCatalogLoaded?:(catalog:OrganizationEquipmentCatalogRecord|null)=>void}){
 const [plans,setPlans]=useState<PlanOption[]>([])
 const [currentPlan,setCurrentPlan]=useState<PlanCode|null>(null)
 const [deviceCount,setDeviceCount]=useState(0)
 const [requests,setRequests]=useState<PlanRequest[]>([])
 const [targetPlan,setTargetPlan]=useState<PlanCode|''>('')
 const [note,setNote]=useState('')
 const [loading,setLoading]=useState(true)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [message,setMessage]=useState('')
 const [historyTab,setHistoryTab]=useState<'plan'|'backup'|'restore'|'reset'>('plan')

 const [backupHistory,setBackupHistory]=useState<OrganizationBackupHistoryItem[]>([])
 const [backupHistoryLoading,setBackupHistoryLoading]=useState(false)
 const [backupHistoryError,setBackupHistoryError]=useState('')
 const [backupBusy,setBackupBusy]=useState(false)
 const [backupError,setBackupError]=useState('')
 const [backupMessage,setBackupMessage]=useState('')
 const [restoreFile,setRestoreFile]=useState<File|null>(null)
 const [restorePayload,setRestorePayload]=useState<OrganizationBackupPayload|null>(null)
 const [restoreReady,setRestoreReady]=useState(false)
 const [restoreAcknowledged,setRestoreAcknowledged]=useState(false)
 const [restoreCompleted,setRestoreCompleted]=useState(false)
 const loadBackupHistory=useCallback(async()=>{
  setBackupHistoryLoading(true);setBackupHistoryError('')
  try{
   const {data,error}=await client.functions.invoke('organization-data-backup',{body:{action:'list',organizationId}})
   if(error)throw new Error(await invokeErrorMessage(error))
   if(data?.error)throw new Error(String(data.error))
   setBackupHistory((Array.isArray(data?.history)?data.history:[]) as OrganizationBackupHistoryItem[])
  }catch(e){setBackupHistoryError(e instanceof Error?e.message:String(e))}
  finally{setBackupHistoryLoading(false)}
 },[client,organizationId])
 const requestAndDownloadBackup=async()=>{
  const {data,error}=await client.functions.invoke('organization-data-backup',{body:{action:'export',organizationId}})
  if(error)throw new Error(await invokeErrorMessage(error))
  if(data?.error)throw new Error(String(data.error))
  if(!data?.backup||typeof data.fileName!=='string')throw new Error('Cloud không trả về file sao lưu hợp lệ.')
  saveOrganizationBackupFile(data.fileName,data.backup as OrganizationBackupPayload)
  await loadBackupHistory()
  return data as {fileName:string;backup:OrganizationBackupPayload}
 }
 const createOrganizationBackup=async()=>{
  if(backupBusy)return
  setBackupBusy(true);setBackupError('');setBackupMessage('')
  try{
   const result=await requestAndDownloadBackup()
   setBackupMessage('Đã tạo file '+result.fileName+'. Kiểm tra thư mục Tải xuống trên máy tính.')
  }catch(e){setBackupError(e instanceof Error?e.message:String(e))}
  finally{setBackupBusy(false)}
 }
 const selectRestoreFile=async(file:File|null)=>{
  setRestoreFile(file);setRestorePayload(null);setRestoreReady(false);setRestoreAcknowledged(false)
  setBackupError('');setBackupMessage('')
  if(!file)return
  try{
   if(file.size>50*1024*1024)throw new Error('File vượt giới hạn xử lý 50 MB.')
   const parsed=JSON.parse(await file.text()) as OrganizationBackupPayload
   if(!parsed||parsed.formatVersion!==1||parsed.backupType!=='organization-data'||parsed.organizationId!==organizationId||!parsed.data||typeof parsed.data!=='object')
    throw new Error('File không đúng định dạng hoặc không thuộc doanh nghiệp đang đăng nhập.')
   const required=['assets','asset_activity_history','asset_import_receipts','asset_mutation_receipts','inventory_items','inventory_movements','checklist_category_settings','checklist_definitions','checklist_definition_versions','checklist_tasks','checklist_runs','checklist_task_events','maintenance_requests','maintenance_request_events','maintenance_schedule_configs','maintenance_tasks','maintenance_task_events','organization_equipment_catalog','organization_equipment_catalog_history','asset_group_change_history','asset_id_sequence_reservations','asset_id_sequences','inventory_mutation_receipts']
   if(required.some(key=>!Array.isArray(parsed.data[key])))
    throw new Error('File sao lưu thiếu dữ liệu bắt buộc hoặc đã bị chỉnh sửa không đúng cấu trúc.')
   setRestorePayload(parsed)
   setBackupMessage('File hợp lệ: '+file.name+' · '+formatBackupBytes(file.size)+'. Trước khi khôi phục, hệ thống sẽ tạo một bản dự phòng dữ liệu hiện tại.')
  }catch(e){setBackupError(e instanceof Error?e.message:'Không đọc được file sao lưu.');}
 }
 const prepareOrganizationRestore=async()=>{
  if(!restorePayload||backupBusy||restoreCompleted)return
  setBackupBusy(true);setBackupError('');setBackupMessage('')
  try{
   const result=await requestAndDownloadBackup()
   setRestoreReady(true);setRestoreAcknowledged(false)
   setBackupMessage('Đã tạo file dự phòng hiện tại: '+result.fileName+'. Hãy kiểm tra thư mục Tải xuống trước khi xác nhận khôi phục.')
  }catch(e){setBackupError(e instanceof Error?e.message:String(e))}
  finally{setBackupBusy(false)}
 }
 const confirmOrganizationRestore=async()=>{
  if(!restorePayload||!restoreFile||!restoreReady||!restoreAcknowledged||backupBusy||restoreCompleted)return
  setBackupBusy(true);setBackupError('');setBackupMessage('')
  try{
   const {data,error}=await client.functions.invoke('organization-data-backup',{body:{
    action:'restore',organizationId,fileName:restoreFile.name,backup:restorePayload
   }})
   if(error)throw new Error(await invokeErrorMessage(error))
   if(data?.error)throw new Error(String(data.error))
   setRestoreCompleted(true);setBackupMessage(data?.message||'Đã khôi phục dữ liệu. Hãy tải lại ứng dụng để đồng bộ dữ liệu mới.')
   await loadBackupHistory()
  }catch(e){setBackupError(e instanceof Error?e.message:String(e))}
  finally{setBackupBusy(false)}
 }
 useEffect(()=>{
  if(historyTab==='backup'||historyTab==='restore')void loadBackupHistory()
 },[historyTab,loadBackupHistory])
 const load=useCallback(async()=>{
  setLoading(true);setError('')
  try{
   const [catalog,assetCountResponse,planOptions,response]=await Promise.all([
    loadOrganizationEquipmentCatalog(client,organizationId),
    client.rpc('count_organization_cloud_assets',{p_organization_id:organizationId}),
    loadPlans(import.meta.env.BASE_URL),
    client.functions.invoke('organization-plan-requests',{body:{action:'list',organizationId}})
   ])
   // Giữ Plan/Catalog đã tải được ngay cả khi API lịch sử yêu cầu bị lỗi (ví dụ CORS).
   setCurrentPlan(catalog?.plan_code??null)
   onCatalogLoaded?.(catalog)
   setPlans(planOptions)
   if(!assetCountResponse.error){
    const assetCount=Number(assetCountResponse.data??0)
    if(Number.isSafeInteger(assetCount)&&assetCount>=0)setDeviceCount(assetCount)
   }
   if(assetCountResponse.error)throw new Error('Không tải được số lượng thiết bị Cloud: '+assetCountResponse.error.message)
   if(response.error)throw new Error(response.error.message)
   if(response.data?.error)throw new Error(response.data.error)
   const assetCount=Number(assetCountResponse.data??0)
   if(!Number.isSafeInteger(assetCount)||assetCount<0)throw new Error('Cloud trả về số lượng thiết bị không hợp lệ.')
   setDeviceCount(assetCount)
   setRequests((response.data?.requests??[]) as PlanRequest[])
   setTargetPlan('')
  }catch(e){setError(e instanceof Error?e.message:String(e))}
  finally{setLoading(false)}
 },[client,organizationId,onCatalogLoaded])
 useEffect(()=>{void load()},[load])
 const selected=plans.find(plan=>plan.id===targetPlan)
 const overLimit=Boolean(selected&&selected.maxDevices!==null&&deviceCount>selected.maxDevices)
 const pending=requests.find(request=>request.status==='pending')
 const submit=async(event:FormEvent)=>{
  event.preventDefault()
  if(!targetPlan||busy||pending)return
  setBusy(true);setError('');setMessage('')
  try{
   const {data,error:invokeError}=await client.functions.invoke('organization-plan-requests',{body:{
    action:'submit',organizationId,requestedPlanCode:targetPlan,note:note.trim()
   }})
   if(invokeError)throw new Error(await invokeErrorMessage(invokeError))
   if(data?.error)throw new Error(data.error)
   setMessage(data?.message||'Đã gửi yêu cầu đổi Plan.')
   setNote('');setTargetPlan('')
   await load()
  }catch(e){const message=await invokeErrorMessage(e);await load();setError(message)}
  finally{setBusy(false)}
 }
 return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)onClose()}}>
  <section className="modal member-modal plan-request-modal subscription-modal" style={{maxHeight:'92vh',overflowY:'auto'}}>
   <div className="modal-head"><div><div className="eyebrow">THUÊ BAO DOANH NGHIỆP</div><h2>Thuê bao doanh nghiệp</h2><p>Quản lý Plan, tên doanh nghiệp và các yêu cầu thay đổi.</p></div><button className="icon-btn" onClick={onClose} disabled={busy}>×</button></div>
   {error&&<div className="auth-error">{error}</div>}
   {message&&<div className="cloud-message">{message}</div>}
   {loading?<div className="auth-note">Đang tải thông tin Plan và thiết bị Cloud…</div>:<>
    {currentPlan?(()=>{
     const plan=plans.find(item=>item.id===currentPlan)
     const limit=plan?.maxDevices
     return <div className="platform-plan-summary" style={{marginBottom:14}}>
      <b>{planLabel(currentPlan,plans)}</b>
      <p>{limit===null?'Không giới hạn thiết bị':typeof limit==='number'?'Hạn mức '+number(limit)+' thiết bị':'Chưa xác định hạn mức'} · {number(deviceCount)} thiết bị/lượt giữ mã đang được tính vào hạn mức</p>
     </div>
    })():<div className="auth-note">Tổ chức chưa có Plan hoặc Catalog Snapshot. Vui lòng liên hệ Super Admin.</div>}
    <OrganizationNameChangePanel client={client} organizationId={organizationId}/>
    <div className="organization-change-grid subscription-action-grid">
     {currentPlan&&<div className="organization-change-card organization-plan-change-card">
      <div className="organization-change-card-head"><div><span className="organization-change-kicker">GÓI DỊCH VỤ</span><h3>Thay đổi Plan</h3></div></div>
      {pending?<div className="auth-note organization-pending-name">
       <b>Đang có yêu cầu chờ duyệt</b><span>{planLabel(pending.current_plan_code,plans)} → {planLabel(pending.requested_plan_code,plans)} · {dateTime(pending.requested_at)}</span>
       {pending.request_note&&<small>Lý do: {pending.request_note}</small>}
       Chưa thể gửi yêu cầu mới cho đến khi yêu cầu này được xử lý.
      </div>:<form className="organization-name-form" onSubmit={submit}>
       <label className="field">Plan muốn chuyển tới
        <select required value={targetPlan} onChange={e=>setTargetPlan(e.target.value as PlanCode|'')}>
         <option value="">Chọn Plan A, B, C hoặc D</option>
         {plans.filter(plan=>plan.id!==currentPlan).map(plan=><option key={plan.id} value={plan.id}>Plan {plan.id} — {plan.name} · {plan.maxDevices===null?'Không giới hạn':number(plan.maxDevices)+' thiết bị'}</option>)}
        </select>
       </label>
       {selected&&<div className="platform-plan-summary">
        <b>{planLabel(selected.id,plans)}</b>
        <p>{selected.maxDevices===null?'Không giới hạn thiết bị':number(selected.maxDevices)+' thiết bị tối đa'} · {selected.features.equipmentGroups?'Có phân nhóm':'Không phân nhóm'} · {selected.features.multipleSites?'Nhiều cơ sở':'Một cơ sở'}</p>
        {overLimit&&<p className="organization-plan-over-limit">Hiện có {number(deviceCount)} thiết bị, vượt hạn mức mới {number(selected.maxDevices!)} thiết bị. Thiết bị và mã đã cấp vẫn được giữ; hệ thống sẽ chặn cấp mã mới đến khi số lượng phù hợp.</p>}
       </div>}
       <label className="field">Ghi chú / lý do (không bắt buộc)
        <textarea rows={2} maxLength={1000} value={note} onChange={e=>setNote(e.target.value)} placeholder="Nêu nhu cầu thay đổi gói dịch vụ…"/>
       </label>
       <p className="organization-name-hint">Plan chỉ thay đổi sau khi Super Admin kiểm tra điều kiện thương mại/thanh toán và duyệt. Mã quản lý, hồ sơ thiết bị đã cấp được giữ nguyên.</p>
       <button type="submit" className="primary-btn" disabled={busy||!selected}>{busy?'Đang gửi…':'Gửi yêu cầu đổi Plan'}</button>
      </form>}
     </div>}
     <section className="organization-change-card subscription-backup-card">
      <div className="organization-change-card-head"><div><span className="organization-change-kicker">DỮ LIỆU DOANH NGHIỆP</span><h3>Sao lưu &amp; Khôi phục</h3></div><span className="status gray">Chờ kích hoạt backend</span></div>
      <p className="subscription-card-description">Sao lưu toàn bộ dữ liệu nghiệp vụ thành file JSON và lưu trực tiếp về máy tính. Chỉ Admin được thao tác.</p>
      <div className="subscription-backup-actions">
       <button type="button" className="primary-btn small" onClick={()=>void createOrganizationBackup()} disabled={backupBusy||restoreCompleted}>{backupBusy?'Đang xử lý…':'Tải bản sao lưu'}</button>
       <label className="soft-btn small subscription-backup-file-label">Chọn file khôi phục
        <input type="file" accept=".json,application/json" disabled={backupBusy||restoreCompleted} onChange={event=>{void selectRestoreFile(event.target.files?.[0]??null);event.currentTarget.value=''}}/>
       </label>
      </div>
      {restoreFile&&<div className="subscription-backup-selected"><b>{restorePayload?.organizationName||'Doanh nghiệp trong file chưa xác định'}</b><small>Ngày giờ sao lưu: {restorePayload?.createdAt?dateTime(restorePayload.createdAt):'Không có thông tin'} · File: {restoreFile.name}</small><small>{formatBackupBytes(restoreFile.size)} · {restorePayload?'Đã kiểm tra định dạng và doanh nghiệp':'Chưa hợp lệ hoặc chưa đọc được'}</small></div>}
      {restorePayload&&!restoreReady&&<button type="button" className="soft-btn small" onClick={()=>void prepareOrganizationRestore()} disabled={backupBusy||restoreCompleted}>{backupBusy?'Đang tạo bản dự phòng…':'Tạo bản dự phòng hiện tại trước khi khôi phục'}</button>}
      {restoreReady&&!restoreCompleted&&<div className="subscription-restore-confirm">
       <b>Đã tạo bản dự phòng hiện tại</b>
       <p>Hãy kiểm tra file trong thư mục Tải xuống. Khôi phục sẽ thay thế toàn bộ dữ liệu nghiệp vụ hiện tại bằng dữ liệu trong file đã chọn.</p>
       <label><input type="checkbox" checked={restoreAcknowledged} onChange={event=>setRestoreAcknowledged(event.target.checked)}/> Tôi đã lưu file dự phòng và hiểu dữ liệu hiện tại sẽ được thay thế.</label>
       <button type="button" className="primary-btn small" onClick={()=>void confirmOrganizationRestore()} disabled={backupBusy||!restoreAcknowledged}>{backupBusy?'Đang khôi phục…':'Xác nhận khôi phục toàn bộ dữ liệu'}</button>
      </div>}
      {restoreCompleted&&<button type="button" className="primary-btn small" onClick={()=>window.location.reload()}>Tải lại ứng dụng sau khôi phục</button>}
      {backupError&&<div className="auth-error">{backupError}</div>}
      {backupMessage&&<div className="cloud-message">{backupMessage}</div>}
      <ul className="subscription-backup-scope"><li>Thiết bị, vật tư, Checklist, bảo trì và sửa chữa</li><li>Toàn bộ lịch sử, giao dịch và liên kết dữ liệu</li><li>Giữ nguyên tài khoản, quyền, doanh nghiệp và Plan</li></ul>
      <small className="subscription-backup-note">File JSON có ngày giờ Việt Nam. Chưa bao gồm ảnh và file đính kèm. Khôi phục chỉ áp dụng cho đúng doanh nghiệp hiện tại.</small>
     </section>
     <OrganizationAssetResetRequestPanel client={client} organizationId={organizationId} mode="form"/>
    </div>
    <section className="subscription-history-card">
     <div className="subscription-history-head"><div><h3>Lịch sử hoạt động</h3><p>Theo dõi các yêu cầu đã gửi và kết quả xử lý.</p></div></div>
     <div className="subscription-history-tabs" role="tablist" aria-label="Lịch sử thuê bao">
      <button type="button" role="tab" aria-selected={historyTab==='plan'} className={historyTab==='plan'?'active':''} onClick={()=>setHistoryTab('plan')}>Thuê bao / Đổi Plan</button>
      <button type="button" role="tab" aria-selected={historyTab==='backup'} className={historyTab==='backup'?'active':''} onClick={()=>setHistoryTab('backup')}>Sao lưu</button>
      <button type="button" role="tab" aria-selected={historyTab==='restore'} className={historyTab==='restore'?'active':''} onClick={()=>setHistoryTab('restore')}>Khôi phục</button>
      <button type="button" role="tab" aria-selected={historyTab==='reset'} className={historyTab==='reset'?'active':''} onClick={()=>setHistoryTab('reset')}>Yêu cầu Reset</button>
     </div>
     {historyTab==='plan'?<div role="tabpanel" className="subscription-history-panel">
      <h4 className="plan-history-heading">Lịch sử yêu cầu đổi Plan</h4>
      {requests.length===0?<div className="table-empty-state">Doanh nghiệp chưa gửi yêu cầu đổi Plan.</div>:<div className="table-wrap table-standard-wrap plan-history-table-wrap"><table className="table-standard plan-history-table"><thead><tr><th>Nội dung thay đổi</th><th>Ngày gửi</th><th>Ghi chú / phản hồi</th><th>Trạng thái</th></tr></thead><tbody>{requests.map(request=><tr key={request.id}>
       <td><b>{planLabel(request.current_plan_code,plans)} → {planLabel(request.requested_plan_code,plans)}</b></td>
       <td className="table-date-cell">{dateTime(request.requested_at)}</td>
       <td className="table-note-cell">{request.request_note&&<small>Lý do: {request.request_note}</small>}{request.review_note&&<small>Phản hồi: {request.review_note}</small>}{!request.request_note&&!request.review_note?'—':null}</td>
       <td><span className={'status '+(request.status==='approved'?'green':request.status==='rejected'?'red':'orange')}>{request.status==='approved'?'Đã duyệt':request.status==='rejected'?'Từ chối':'Chờ duyệt'}</span></td>
      </tr>)}</tbody></table></div>}
     </div>:historyTab==='reset'?<div role="tabpanel" className="subscription-history-panel"><OrganizationAssetResetRequestPanel client={client} organizationId={organizationId} mode="history"/></div>:<div role="tabpanel" className="subscription-history-panel">
      {backupHistoryError&&<div className="auth-error">{backupHistoryError}</div>}
      {backupHistoryLoading?<div className="auth-note">Đang tải lịch sử…</div>:backupHistory.filter(item=>item.action===historyTab).length===0?<div className="table-empty-state">{historyTab==='backup'?'Chưa có bản sao lưu nào được tạo.':'Chưa có lần khôi phục nào được ghi nhận.'}</div>:<div className="table-wrap table-standard-wrap"><table className="table-standard subscription-backup-history-table"><thead><tr><th>File</th><th>Thời gian</th><th>Dung lượng</th><th>Số bản ghi</th><th>Người thực hiện</th></tr></thead><tbody>{backupHistory.filter(item=>item.action===historyTab).map(item=><tr key={item.id}><td><b>{item.fileName}</b></td><td className="table-date-cell">{dateTime(item.performedAt)}</td><td>{formatBackupBytes(item.fileSizeBytes)}</td><td>{number(backupRecordTotal(item.recordCounts))}</td><td>{item.performedByLabel||'Admin doanh nghiệp'}</td></tr>)}</tbody></table></div>}
      <div className="subscription-backup-history-refresh"><button type="button" className="soft-btn small" onClick={()=>void loadBackupHistory()} disabled={backupHistoryLoading}>Làm mới lịch sử</button></div>
     </div>}
    </section>
   </>}
   <div className="modal-actions"><button className="soft-btn" onClick={()=>void load()} disabled={loading||busy}>Làm mới</button><button className="soft-btn" onClick={onClose}>Đóng</button></div>
  </section>
 </div>
}

export function PlatformPlanRequestsPanel({client}:{client:SupabaseClient}){
 const [requests,setRequests]=useState<PlanRequest[]>([])
 const [plans,setPlans]=useState<PlanOption[]>([])
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState('')
 const [selected,setSelected]=useState<PlanRequest|null>(null)
 const [decision,setDecision]=useState<'approve'|'reject'>('approve')
 const [password,setPassword]=useState('')
 const [reviewNote,setReviewNote]=useState('')
 const [confirmed,setConfirmed]=useState(false)
 const [busy,setBusy]=useState(false)
 const [message,setMessage]=useState('')
 const load=useCallback(async()=>{
  setLoading(true);setError('')
  try{
   const [planOptions,response]=await Promise.all([
    loadPlans(import.meta.env.BASE_URL),
    client.functions.invoke('platform-manage-plan-requests',{body:{action:'list'}})
   ])
   if(response.error)throw new Error(response.error.message)
   if(response.data?.error)throw new Error(response.data.error)
   setPlans(planOptions);setRequests((response.data?.requests??[]) as PlanRequest[])
  }catch(e){setError(e instanceof Error?e.message:String(e))}
  finally{setLoading(false)}
 },[client])
 useEffect(()=>{void load()},[load])
 const begin=(request:PlanRequest,next:'approve'|'reject')=>{
  setSelected(request);setDecision(next);setPassword('');setReviewNote('');setConfirmed(false);setError('')
 }
 const cancel=()=>{setSelected(null);setPassword('');setReviewNote('');setConfirmed(false)}
 const submit=async(event:FormEvent)=>{
  event.preventDefault()
  if(!selected||busy)return
  if(decision==='reject'&&!reviewNote.trim()){setError('Bắt buộc nhập lý do từ chối yêu cầu.');return}
  setBusy(true);setError('');setMessage('')
  try{
   const {data,error:invokeError}=await client.functions.invoke('platform-manage-plan-requests',{body:{
    action:decision,requestId:selected.id,password,confirmation:confirmed?'yes':'no',reviewNote
   }})
   if(invokeError)throw new Error(invokeError.message)
   if(data?.error)throw new Error(data.error)
   setMessage(data?.message||'Đã xử lý yêu cầu Plan.')
   cancel();await load()
  }catch(e){setError(e instanceof Error?e.message:String(e))}
  finally{setBusy(false)}
 }
 return <section style={{marginTop:18}}>
  <div className="panel-head"><div><h3>Yêu cầu nâng / hạ cấp Plan</h3><p>Yêu cầu từ Admin doanh nghiệp; thao tác duyệt được ghi lịch sử.</p></div><button className="soft-btn" onClick={()=>void load()} disabled={loading}>{loading?'Đang tải…':'Làm mới'}</button></div>
  {error&&<div className="auth-error">{error}</div>}
  {message&&<div className="cloud-message">{message}</div>}
  {loading?<div className="auth-note">Đang tải yêu cầu Plan…</div>:requests.length===0?<div className="table-empty-state">Chưa có yêu cầu đổi Plan.</div>:<div className="table-wrap table-standard-wrap plan-requests-table-wrap"><table className="table-standard plan-requests-table"><thead><tr><th>Doanh nghiệp</th><th>Thay đổi Plan</th><th>Người gửi</th><th>Ghi chú</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>{requests.map(request=><tr key={request.id}>
    <td><b>{request.organization_name||request.organization_id}</b><small className="table-subtext">{dateTime(request.requested_at)}</small></td>
    <td><b>{planLabel(request.current_plan_code,plans)} → {planLabel(request.requested_plan_code,plans)}</b></td>
    <td><b>{request.requested_by_name||request.requested_by_email||request.requested_by_user_id}</b>{request.requested_by_email&&request.requested_by_name&&<small className="table-subtext">{request.requested_by_email}</small>}</td>
    <td className="table-note-cell">{request.request_note&&<small>Lý do: {request.request_note}</small>}{request.review_note&&<small>Phản hồi: {request.review_note}</small>}{!request.request_note&&!request.review_note?'—':null}</td>
    <td><span className={'status '+(request.status==='approved'?'green':request.status==='rejected'?'red':'orange')}>{request.status==='approved'?'Đã duyệt':request.status==='rejected'?'Từ chối':'Chờ duyệt'}</span></td>
    <td><div className="table-action-group">{request.status==='pending'&&<><button className="primary-btn small" onClick={()=>begin(request,'approve')}>Duyệt</button><button className="soft-btn small" onClick={()=>begin(request,'reject')}>Từ chối</button></>}</div></td>
   </tr>)}</tbody></table></div>}
  {selected&&<div className="platform-action-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)cancel()}}>
   <section className="platform-action-dialog" role="dialog" aria-modal="true" aria-labelledby="plan-review-title">
    <div className="platform-action-head"><div><span className="platform-action-kicker">XỬ LÝ YÊU CẦU PLAN</span><h3 id="plan-review-title">{decision==='approve'?'Duyệt và áp dụng Plan':'Từ chối yêu cầu Plan'}</h3><p>{selected.organization_name||selected.organization_id}</p></div><button className="icon-btn" onClick={cancel} disabled={busy}>×</button></div>
    <div className="platform-action-note"><b>{planLabel(selected.current_plan_code,plans)} → {planLabel(selected.requested_plan_code,plans)}</b><br/>Trước khi duyệt, xác nhận điều kiện thương mại/thanh toán đã được kiểm tra. Khi áp dụng, thiết bị và mã đã cấp không bị thay đổi.</div>
    <form className="platform-action-form" onSubmit={submit}>
     <label className="field">Ghi chú xử lý<textarea rows={3} maxLength={1000} value={reviewNote} onChange={e=>setReviewNote(e.target.value)} placeholder="Ghi chú nội bộ hoặc phản hồi cho doanh nghiệp…"/></label>
     <label className="field">Mật khẩu Super Admin *<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Nhập lại mật khẩu"/></label>
     <label style={{display:'flex',alignItems:'flex-start',gap:8,fontSize:12,lineHeight:1.45}}><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/><span>Tôi đã kiểm tra điều kiện thương mại/thanh toán và xác nhận {decision==='approve'?'áp dụng Plan mới':'từ chối yêu cầu này'}.</span></label>
     {error&&<div className="auth-error">{error}</div>}
     <div className="platform-action-buttons"><button type="button" className="soft-btn" onClick={cancel} disabled={busy}>Hủy</button><button type="submit" className={decision==='approve'?'primary-btn':'danger-btn'} disabled={busy||!confirmed||!password}>{busy?'Đang xử lý…':decision==='approve'?'Xác nhận duyệt':'Xác nhận từ chối'}</button></div>
    </form>
   </section>
  </div>}
 </section>
}


type AssetResetRequest={
 id:string;organization_id:string;requester_user_id:string;requester_email?:string;
 requester_note:string;reset_assets:boolean;reset_inventory:boolean;reset_checklist:boolean;reset_maintenance_requests?:boolean;cloud_maintenance_requests_at_request?:number;cloud_maintenance_request_events_at_request?:number;cloud_maintenance_schedule_configs_at_request?:number;cloud_maintenance_tasks_at_request?:number;cloud_maintenance_task_events_at_request?:number;maintenance_requests_deleted?:number;maintenance_request_events_deleted?:number;maintenance_schedule_configs_deleted?:number;maintenance_tasks_deleted?:number;maintenance_task_events_deleted?:number;cloud_checklist_templates_at_request?:number;cloud_checklist_results_at_request?:number;cloud_checklist_definitions_at_request?:number;cloud_checklist_definition_versions_at_request?:number;cloud_checklist_runs_at_request?:number;cloud_checklist_tasks_at_request?:number;cloud_checklist_task_events_at_request?:number;status:'pending'|'approved'|'executed'|'rejected'|'failed';
 cloud_assets_at_request:number;cloud_inventory_items_at_request:number;cloud_inventory_movements_at_request:number;registered_devices_at_request:number;requested_at:string;
 reviewed_at?:string;review_note?:string;executed_at?:string;reset_generation?:number;
 assets_deleted?:number;inventory_items_deleted?:number;inventory_movements_deleted?:number;inventory_mutation_receipts_deleted?:number;inventory_sync_events_deleted?:number;checklist_templates_deleted?:number;checklist_versions_deleted?:number;checklist_results_deleted?:number;checklist_definitions_deleted?:number;checklist_definition_versions_deleted?:number;checklist_runs_deleted?:number;checklist_tasks_deleted?:number;checklist_task_events_deleted?:number;execution_error?:string
}
const resetStatusLabel=(status:AssetResetRequest['status'])=>status==='pending'?'Chờ duyệt':status==='approved'?'Đã phê duyệt':status==='executed'?'Đã thực hiện':status==='rejected'?'Từ chối':'Thực hiện thất bại'
const resetStatusClass=(status:AssetResetRequest['status'])=>status==='executed'?'green':status==='rejected'||status==='failed'?'red':status==='pending'?'orange':'blue'

export function OrganizationAssetResetRequestPanel({client,organizationId,mode='all'}:{client:SupabaseClient;organizationId:string;mode?:'all'|'form'|'history'}){
 const [requests,setRequests]=useState<AssetResetRequest[]>([])
 const [note,setNote]=useState('')
 const [loading,setLoading]=useState(true)
 const [busy,setBusy]=useState(false)
 const [confirmed,setConfirmed]=useState(false)
 const [resetAssets,setResetAssets]=useState(false)
 const [resetInventory,setResetInventory]=useState(false)
 const [resetChecklist,setResetChecklist]=useState(false)
 const [resetMaintenanceRequests,setResetMaintenanceRequests]=useState(false)
 const [error,setError]=useState('')
 const [message,setMessage]=useState('')
 const load=useCallback(async()=>{
  setLoading(true);setError('')
  try{
   const {data,error:invokeError}=await client.functions.invoke('organization-asset-reset-requests',{body:{action:'list',organizationId}})
   if(invokeError)throw new Error(invokeError.message)
   if(data?.error)throw new Error(data.error)
   setRequests((data?.requests??[]) as AssetResetRequest[])
  }catch(e){setError(e instanceof Error?e.message:String(e))}
  finally{setLoading(false)}
 },[client,organizationId])
 useEffect(()=>{void load()},[load])
 const openRequest=requests.some(request=>request.status==='pending'||request.status==='approved')
 const submit=async(event:FormEvent)=>{
  event.preventDefault()
  if(busy||openRequest||!confirmed||(!resetAssets&&!resetInventory&&!resetChecklist&&!resetMaintenanceRequests))return
  setBusy(true);setError('');setMessage('')
  try{
   const {data,error:invokeError}=await client.functions.invoke('organization-asset-reset-requests',{body:{action:'submit',organizationId,note:note.trim(),resetAssets,resetInventory,resetChecklist,resetMaintenanceRequests}})
   if(invokeError)throw new Error(invokeError.message)
   if(data?.error)throw new Error(data.error)
   setMessage(data?.message||'Đã gửi yêu cầu Reset để Superadmin xem xét.')
   setNote('');setConfirmed(false);setResetAssets(false);setResetInventory(false);setResetChecklist(false);setResetMaintenanceRequests(false);await load()
  }catch(e){setError(e instanceof Error?e.message:String(e))}
  finally{setBusy(false)}
 }
 return <section className={"organization-reset-request-section "+(mode==="form"?"subscription-reset-form-card":mode==="history"?"subscription-reset-history":"")}>
  {mode!=="history"&&<div className="panel-head reset-request-head"><div><h3>Yêu cầu Reset dữ liệu doanh nghiệp</h3><p>Gửi yêu cầu để Superadmin xem xét. Không có dữ liệu nào bị xóa khi gửi yêu cầu.</p></div><button type="button" className="soft-btn" onClick={()=>void load()} disabled={loading||busy}>{loading?'Đang tải…':'Làm mới'}</button></div>}
  {error&&<div className="auth-error">{error}</div>}
  {message&&<div className="cloud-message">{message}</div>}
  {mode!=="history"&&openRequest&&<div className="auth-note"><b>Đang có yêu cầu Reset chờ xử lý.</b> Bạn chưa thể gửi yêu cầu mới cho đến khi Superadmin duyệt hoặc từ chối.</div>}
  {mode!=="history"&&!openRequest&&<form className="form-grid" onSubmit={submit}>
   <div className="field full-field"><b>Chọn phạm vi Reset *</b><label><input type="checkbox" checked={resetAssets} onChange={e=>setResetAssets(e.target.checked)}/> Reset thiết bị</label><label><input type="checkbox" checked={resetInventory} onChange={e=>setResetInventory(e.target.checked)}/> Reset vật tư (danh mục, tồn kho, giao dịch và hàng đợi đồng bộ)</label><label><input type="checkbox" checked={resetChecklist} onChange={e=>setResetChecklist(e.target.checked)}/> Reset Checklist (nhóm, mẫu, lịch và lịch sử kiểm tra)</label><label><input type="checkbox" checked={resetMaintenanceRequests} onChange={e=>setResetMaintenanceRequests(e.target.checked)}/> Reset toàn bộ Bảo trì (cấu hình chu kỳ, lịch đã sinh, công việc, lịch sử, phiếu bảo trì/sửa chữa và lịch sử thao tác)</label></div>
   <label className="field full-field">Lý do Reset (không bắt buộc)<textarea rows={3} maxLength={1000} value={note} onChange={e=>setNote(e.target.value)} placeholder="Nêu lý do và mục tiêu Reset…"/></label>
   <div className="auth-note full-field">Superadmin chỉ thực hiện đúng những mục được tích chọn và duyệt. Các phân hệ không được chọn sẽ được giữ nguyên.</div>
   <label className="full-field" style={{display:'flex',alignItems:'flex-start',gap:8,fontSize:12,lineHeight:1.45}}><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/><span>Tôi hiểu Reset là thao tác không thể hoàn tác và xác nhận gửi yêu cầu để Superadmin xem xét.</span></label>
   <div className="modal-actions full-field"><button type="submit" className="danger-btn" disabled={busy||!confirmed||(!resetAssets&&!resetInventory&&!resetChecklist&&!resetMaintenanceRequests)}>{busy?'Đang gửi…':'Gửi yêu cầu Reset'}</button></div>
  </form>}
  {mode!=="form"&&<><h3 className="reset-history-heading">Lịch sử yêu cầu Reset</h3>
  {loading?<div className="auth-note">Đang tải lịch sử yêu cầu…</div>:requests.length===0?<div className="table-empty-state">Chưa có yêu cầu Reset.</div>:<div className="table-wrap table-standard-wrap reset-history-table-wrap"><table className="table-standard reset-history-table"><thead><tr><th>Ngày gửi</th><th>Phạm vi Reset</th><th>Dữ liệu tại thời điểm gửi</th><th>Local</th><th>Lý do / phản hồi</th><th>Trạng thái</th></tr></thead><tbody>{requests.map(request=><tr key={request.id}>
   <td>{dateTime(request.requested_at)}</td><td>{[request.reset_assets&&'Thiết bị',request.reset_inventory&&'Vật tư',request.reset_checklist&&'Checklist',request.reset_maintenance_requests&&'Toàn bộ Bảo trì'].filter(Boolean).join(' + ')||'—'}</td><td>{request.reset_assets?number(request.cloud_assets_at_request)+' thiết bị · ':''}{request.reset_inventory?number(request.cloud_inventory_items_at_request)+' vật tư · '+number(request.cloud_inventory_movements_at_request)+' giao dịch · ':''}{request.reset_checklist?number(request.cloud_checklist_definitions_at_request??request.cloud_checklist_templates_at_request??0)+' mẫu · '+number(request.cloud_checklist_definition_versions_at_request??0)+' phiên bản · '+number(request.cloud_checklist_runs_at_request??request.cloud_checklist_results_at_request??0)+' lượt kiểm tra · '+number(request.cloud_checklist_tasks_at_request??0)+' công việc · '+number(request.cloud_checklist_task_events_at_request??0)+' sự kiện':''}{request.reset_maintenance_requests?number(request.cloud_maintenance_schedule_configs_at_request??0)+' cấu hình · '+number(request.cloud_maintenance_tasks_at_request??0)+' công việc · '+number(request.cloud_maintenance_task_events_at_request??0)+' sự kiện công việc · '+number(request.cloud_maintenance_requests_at_request??0)+' phiếu · '+number(request.cloud_maintenance_request_events_at_request??0)+' lịch sử phiếu':''}</td><td>{number(request.registered_devices_at_request)}</td>
   <td className="table-note-cell">{request.requester_note&&<small>Lý do: {request.requester_note}</small>}{request.review_note&&<small>Phản hồi: {request.review_note}</small>}{request.execution_error&&<small style={{color:'var(--danger,#b91c1c)'}}>Lỗi: {request.execution_error}</small>}{!request.requester_note&&!request.review_note&&!request.execution_error?'—':null}</td>
   <td><span className={'status '+resetStatusClass(request.status)}>{resetStatusLabel(request.status)}</span>{request.reset_generation!==undefined&&<small className="table-subtext">Generation {request.reset_generation}</small>}</td>
  </tr>)}</tbody></table></div>}</>}
 </section>
}

export function PlatformAssetResetRequestsPanel({client}:{client:SupabaseClient}){
 const [requests,setRequests]=useState<AssetResetRequest[]>([])
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState('')
 const [message,setMessage]=useState('')
 const [selected,setSelected]=useState<AssetResetRequest|null>(null)
 const [decision,setDecision]=useState<'approve'|'reject'>('approve')
 const [password,setPassword]=useState('')
 const [reviewNote,setReviewNote]=useState('')
 const [confirmed,setConfirmed]=useState(false)
 const [busy,setBusy]=useState(false)
 const load=useCallback(async()=>{
  setLoading(true);setError('')
  try{
   const {data,error:invokeError}=await client.functions.invoke('platform-manage-asset-reset-requests',{body:{action:'list'}})
   if(invokeError)throw new Error(await invokeErrorMessage(invokeError))
   if(data?.error)throw new Error(data.error)
   setRequests((data?.requests??[]) as AssetResetRequest[])
  }catch(e){setError(e instanceof Error?e.message:String(e))}
  finally{setLoading(false)}
 },[client])
 useEffect(()=>{void load()},[load])
 const begin=(request:AssetResetRequest,next:'approve'|'reject')=>{setSelected(request);setDecision(next);setPassword('');setReviewNote('');setConfirmed(false);setError('')}
 const cancel=()=>{setSelected(null);setPassword('');setReviewNote('');setConfirmed(false)}
 const submit=async(event:FormEvent)=>{
  event.preventDefault()
  if(!selected||busy)return
  setBusy(true);setError('');setMessage('')
  try{
   const {data,error:invokeError}=await client.functions.invoke('platform-manage-asset-reset-requests',{body:{action:decision,requestId:selected.id,password,confirmation:confirmed?'yes':'no',reviewNote}})
   if(invokeError)throw new Error(invokeError.message)
   if(data?.error)throw new Error(data.error)
   setMessage(data?.message||'Đã xử lý yêu cầu Reset.')
   cancel();await load()
  }catch(e){const message=await invokeErrorMessage(e);await load();setError(message)}
  finally{setBusy(false)}
 }
 return <section style={{marginTop:20}}>
  <div className="panel-head"><div><h3>Yêu cầu Reset dữ liệu doanh nghiệp</h3><p>Admin doanh nghiệp gửi yêu cầu; chỉ Superadmin mới có quyền phê duyệt và thực hiện Reset.</p></div><button className="soft-btn" onClick={()=>void load()} disabled={loading}>{loading?'Đang tải…':'Làm mới'}</button></div>
  {error&&<div className="auth-error">{error}</div>}{message&&<div className="cloud-message">{message}</div>}
  {loading?<div className="auth-note">Đang tải yêu cầu Reset…</div>:requests.length===0?<div className="table-empty-state">Chưa có yêu cầu Reset từ doanh nghiệp.</div>:<div className="table-wrap table-standard-wrap"><table className="table-standard"><thead><tr><th>Doanh nghiệp / ngày gửi</th><th>Người gửi</th><th>Phạm vi / dữ liệu tại thời điểm yêu cầu</th><th>Lý do / phản hồi</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>{requests.map(request=><tr key={request.id}>
   <td><b>{(request as AssetResetRequest&{organization_name?:string}).organization_name||request.organization_id}</b><small className="table-subtext">{dateTime(request.requested_at)}</small></td>
   <td>{request.requester_email||request.requester_user_id}</td><td><b>{[request.reset_assets&&'Thiết bị',request.reset_inventory&&'Vật tư',request.reset_checklist&&'Checklist',request.reset_maintenance_requests&&'Phiếu yêu cầu bảo trì'].filter(Boolean).join(' + ')||'—'}</b><small className="table-subtext">{request.reset_assets?number(request.cloud_assets_at_request)+' thiết bị · ':''}{request.reset_inventory?number(request.cloud_inventory_items_at_request)+' vật tư · '+number(request.cloud_inventory_movements_at_request)+' giao dịch · ':''}{request.reset_checklist?number(request.cloud_checklist_definitions_at_request??request.cloud_checklist_templates_at_request??0)+' mẫu · '+number(request.cloud_checklist_definition_versions_at_request??0)+' phiên bản · '+number(request.cloud_checklist_runs_at_request??request.cloud_checklist_results_at_request??0)+' lượt kiểm tra · '+number(request.cloud_checklist_tasks_at_request??0)+' công việc · '+number(request.cloud_checklist_task_events_at_request??0)+' sự kiện · ':''}{request.reset_maintenance_requests?number(request.cloud_maintenance_requests_at_request??0)+' phiếu · '+number(request.cloud_maintenance_request_events_at_request??0)+' lịch sử thao tác':''}</small><small className="table-subtext">{number(request.registered_devices_at_request)} thiết bị Local</small></td>
   <td className="table-note-cell">{request.requester_note&&<small>Lý do: {request.requester_note}</small>}{request.review_note&&<small>Phản hồi: {request.review_note}</small>}{request.execution_error&&<small style={{color:'var(--danger,#b91c1c)'}}>Lỗi: {request.execution_error}</small>}{!request.requester_note&&!request.review_note&&!request.execution_error?'—':null}</td>
   <td><span className={'status '+resetStatusClass(request.status)}>{resetStatusLabel(request.status)}</span>{request.assets_deleted!==undefined&&<small className="table-subtext">Đã xóa: {request.reset_assets?number(request.assets_deleted)+' thiết bị · ':''}{request.reset_inventory?number(request.inventory_items_deleted??0)+' vật tư · '+number(request.inventory_movements_deleted??0)+' giao dịch · ':''}{request.reset_checklist?number(request.checklist_definitions_deleted??request.checklist_templates_deleted??0)+' mẫu · '+number(request.checklist_definition_versions_deleted??request.checklist_versions_deleted??0)+' phiên bản · '+number(request.checklist_runs_deleted??request.checklist_results_deleted??0)+' lượt kiểm tra · '+number(request.checklist_tasks_deleted??0)+' công việc · '+number(request.checklist_task_events_deleted??0)+' sự kiện · ':''}{request.reset_maintenance_requests?number(request.maintenance_schedule_configs_deleted??0)+' cấu hình · '+number(request.maintenance_tasks_deleted??0)+' công việc · '+number(request.maintenance_task_events_deleted??0)+' sự kiện công việc · '+number(request.maintenance_requests_deleted??0)+' phiếu · '+number(request.maintenance_request_events_deleted??0)+' lịch sử phiếu · ':''}Gen {request.reset_generation}</small>}</td>
   <td><div className="table-action-group">{request.status==='pending'&&<><button className="primary-btn small" onClick={()=>begin(request,'approve')}>Duyệt và Reset</button><button className="soft-btn small" onClick={()=>begin(request,'reject')}>Từ chối</button></>}</div></td>
  </tr>)}</tbody></table></div>}
  {selected&&<div className="platform-action-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)cancel()}}>
   <section className="platform-action-dialog" role="dialog" aria-modal="true" aria-labelledby="asset-reset-review-title">
    <div className="platform-action-head"><div><span className="platform-action-kicker">DUYỆT YÊU CẦU RESET</span><h3 id="asset-reset-review-title">{decision==='approve'?'Phê duyệt và thực hiện Reset':'Từ chối yêu cầu Reset'}</h3><p>{(selected as AssetResetRequest&{organization_name?:string}).organization_name||selected.organization_id}</p></div><button className="icon-btn" onClick={cancel} disabled={busy}>×</button></div>
    <div className="platform-action-danger"><b>Phạm vi:</b> {[selected.reset_assets&&'Thiết bị',selected.reset_inventory&&'Vật tư',selected.reset_checklist&&'Checklist',selected.reset_maintenance_requests&&'Toàn bộ Bảo trì'].filter(Boolean).join(' + ')}. <b>Dữ liệu ghi nhận:</b> {selected.reset_assets?number(selected.cloud_assets_at_request)+' thiết bị; ':''}{selected.reset_inventory?number(selected.cloud_inventory_items_at_request)+' vật tư, '+number(selected.cloud_inventory_movements_at_request)+' giao dịch; ':''}{selected.reset_checklist?number(selected.cloud_checklist_templates_at_request??0)+' mẫu, '+number(selected.cloud_checklist_results_at_request??0)+' kết quả; ':''}{selected.reset_maintenance_requests?number(selected.cloud_maintenance_schedule_configs_at_request??0)+' cấu hình chu kỳ, '+number(selected.cloud_maintenance_tasks_at_request??0)+' công việc, '+number(selected.cloud_maintenance_task_events_at_request??0)+' sự kiện công việc, '+number(selected.cloud_maintenance_requests_at_request??0)+' phiếu, '+number(selected.cloud_maintenance_request_events_at_request??0)+' lịch sử phiếu; ':''}{number(selected.registered_devices_at_request)} thiết bị Local. {decision==='approve'?'Khi xác nhận, hệ thống chỉ xóa đúng các mục đã được doanh nghiệp chọn; thiết bị Local áp dụng cùng phạm vi khi kết nối lại.':'Yêu cầu sẽ được đóng mà không thay đổi dữ liệu.'}</div>
    {selected.requester_note&&<div className="platform-action-note">Lý do doanh nghiệp: {selected.requester_note}</div>}
    <form className="platform-action-form" onSubmit={submit}>
     <label className="field">{decision==='reject'?'Lý do từ chối *':'Phản hồi / ghi chú xử lý'}<textarea rows={3} maxLength={1000} required={decision==='reject'} value={reviewNote} onChange={e=>setReviewNote(e.target.value)} placeholder={decision==='reject'?'Nêu rõ lý do từ chối yêu cầu này…':'Ghi chú xử lý (không bắt buộc)…'}/></label>
     <label className="field">Mật khẩu Superadmin *<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Nhập lại mật khẩu Superadmin"/></label>
     <label style={{display:'flex',alignItems:'flex-start',gap:8,fontSize:12,lineHeight:1.45}}><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/><span>Tôi đã kiểm tra yêu cầu và xác nhận {decision==='approve'?'phê duyệt, xóa đúng các mục đã chọn ở Cloud và áp dụng cùng phạm vi trên Local':'từ chối yêu cầu này'}.</span></label>
     {error&&<div className="auth-error">{error}</div>}
     <div className="platform-action-buttons"><button type="button" className="soft-btn" onClick={cancel} disabled={busy}>Hủy</button><button type="submit" className={decision==='approve'?'danger-btn':'primary-btn'} disabled={busy||!confirmed||!password}>{busy?'Đang xử lý…':decision==='approve'?'Xác nhận duyệt và Reset':'Xác nhận từ chối'}</button></div>
    </form>
   </section>
  </div>}
 </section>
}
