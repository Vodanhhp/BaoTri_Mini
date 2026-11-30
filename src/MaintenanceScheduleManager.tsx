import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { CalendarDays, Plus, RefreshCw, Save, X } from 'lucide-react'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Asset } from './db'
import { formatDateVN } from './lib/dateTime'

type Config = {
  id: string; organizationId: string; assetId: string; level: number; name: string
  frequency: 'Hàng tuần'|'Hàng tháng'|'Hàng quý'|'6 tháng'|'Hàng năm'
  startDate: string; firstDueDate: string; checklist: string; readings: string
  assigneeLabel: string; isActive: boolean; createdAt: string; updatedAt: string
}
type Props = { organizationId: string; assets: Asset[]; client: SupabaseClient; canCreate: boolean; canUpdate: boolean; onGenerated: () => void; fixedAssetId?: string; onConfigsLoaded?: (configs: Config[]) => void }
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
const formatError=(error:unknown):string=>{
 if(error instanceof Error)return error.message
 if(error&&typeof error==='object'){
  const value=error as Record<string,unknown>
  const message=typeof value.message==='string'?value.message:''
  const details=typeof value.details==='string'?value.details:''
  const hint=typeof value.hint==='string'?value.hint:''
  const code=typeof value.code==='string'?value.code:''
  const parts=[message,details,hint,code?('Mã lỗi: '+code):''].filter(Boolean)
  if(parts.length)return parts.join(' — ')
  try{return JSON.stringify(value)}catch{return 'Đã xảy ra lỗi không xác định.'}
 }
 return String(error||'Đã xảy ra lỗi không xác định.')
}
const mapRow=(r:Record<string,any>):Config=>({id:String(r.id),organizationId:String(r.organization_id),assetId:String(r.asset_id),level:Number(r.level),name:String(r.name),frequency:r.frequency,startDate:String(r.start_date),firstDueDate:String(r.first_due_date),checklist:String(r.checklist||''),readings:String(r.readings||''),assigneeLabel:String(r.assignee_label||''),isActive:Boolean(r.is_active),createdAt:String(r.created_at),updatedAt:String(r.updated_at)})
const blank=(organizationId:string,assetId:string):Config=>({id:'',organizationId,assetId,level:1,name:'',frequency:'Hàng tuần',startDate:today(),firstDueDate:today(),checklist:'',readings:'',assigneeLabel:'',isActive:true,createdAt:'',updatedAt:''})
const addMonths=(value:string,months:number)=>{const d=new Date(value+'T00:00:00Z');const day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+months);const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(day,last));return d.toISOString().slice(0,10)}
const currentCycleRange=(config:Config)=>{
 const now=new Date(today()+'T00:00:00Z')
 const configured=new Date(config.startDate+'T00:00:00Z')
 const d=configured>now?configured:now
 const year=d.getUTCFullYear(),month=d.getUTCMonth(),day=d.getUTCDate()
 let from:Date,to:Date
 if(config.frequency==='Hàng tuần'){
  const offset=(d.getUTCDay()+6)%7
  from=new Date(Date.UTC(year,month,day-offset));to=new Date(from);to.setUTCDate(from.getUTCDate()+6)
 }else if(config.frequency==='Hàng tháng'){
  from=new Date(Date.UTC(year,month,1));to=new Date(Date.UTC(year,month+1,0))
 }else if(config.frequency==='Hàng quý'){
  const q=Math.floor(month/3)*3;from=new Date(Date.UTC(year,q,1));to=new Date(Date.UTC(year,q+3,0))
 }else if(config.frequency==='6 tháng'){
  const half=month<6?0:6;from=new Date(Date.UTC(year,half,1));to=new Date(Date.UTC(year,half+6,0))
 }else{
  from=new Date(Date.UTC(year,0,1));to=new Date(Date.UTC(year,12,0))
 }
 return {from:from.toISOString().slice(0,10),to:to.toISOString().slice(0,10)}
}
const rangeFor=(kind:string)=>{const d=new Date(today()+'T00:00:00Z');let from=new Date(d),to=new Date(d);if(kind==='week'){const day=(d.getUTCDay()+6)%7;from.setUTCDate(d.getUTCDate()-day);to=new Date(from);to.setUTCDate(from.getUTCDate()+6)}else if(kind==='month'){from.setUTCDate(1);to=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0))}else if(kind==='quarter'){const m=Math.floor(d.getUTCMonth()/3)*3;from=new Date(Date.UTC(d.getUTCFullYear(),m,1));to=new Date(Date.UTC(d.getUTCFullYear(),m+3,0))}else{from=new Date(Date.UTC(d.getUTCFullYear(),0,1));to=new Date(Date.UTC(d.getUTCFullYear(),11,31))}return {from:from.toISOString().slice(0,10),to:to.toISOString().slice(0,10)}}
export default function MaintenanceScheduleManager({organizationId,assets,client,canCreate,canUpdate,onGenerated,fixedAssetId,onConfigsLoaded}:Props){
 const [rows,setRows]=useState<Config[]>([]);const [editor,setEditor]=useState<Config|null>(null)
 const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [notice,setNotice]=useState('')
 const [period,setPeriod]=useState('month');const [assetFilter,setAssetFilter]=useState('all')
 const activeAssets=assets.filter(a=>!a.archivedAt&&!a.deletedAt)
 const load=async()=>{const [{data,error},{data:assetRows,error:assetError}]=await Promise.all([client.from('maintenance_schedule_configs').select('*').eq('organization_id',organizationId).order('asset_id').order('level'),client.from('assets').select('id,code').eq('organization_id',organizationId)]);if(error)throw error;if(assetError)throw assetError;const codeById=new Map((assetRows||[]).map(row=>[String(row.id),String(row.code)]));const mapped=(data||[]).map(row=>{const config=mapRow(row as Record<string,any>);return {...config,assetId:codeById.get(config.assetId)||config.assetId}});setRows(mapped);if(fixedAssetId)onConfigsLoaded?.(mapped.filter(config=>config.assetId===fixedAssetId))}
 useEffect(()=>{let active=true;void load().catch(e=>{if(active)setError(formatError(e))});return()=>{active=false}},[organizationId,client,fixedAssetId,onConfigsLoaded])
 const visible=useMemo(()=>rows.filter(r=>fixedAssetId?r.assetId===fixedAssetId:assetFilter==='all'||r.assetId===assetFilter),[rows,assetFilter,fixedAssetId])
 const assetName=(id:string)=>{const a=assets.find(x=>x.id===id||x.code===id);return a?a.code+' · '+a.name:'Thiết bị không còn trong danh sách'}
 const save=async(e:FormEvent)=>{e.preventDefault();if(!editor||busy)return;if(!editor.assetId||!editor.name.trim()||!editor.startDate||!editor.firstDueDate||editor.firstDueDate<editor.startDate){setError('Chọn thiết bị, nhập tên cấu hình và chọn ngày hợp lệ. Ngày bảo trì đầu tiên không được trước ngày bắt đầu.');return}
  setBusy(true);setError('');setNotice('')
  try{const selectedAsset=assets.find(asset=>asset.id===editor.assetId||asset.code===editor.assetId);const assetCode=selectedAsset?.code||editor.assetId;const {data:assetRow,error:assetLookupError}=await client.from('assets').select('id').eq('organization_id',organizationId).eq('code',assetCode).is('archived_at',null).is('deleted_at',null).maybeSingle();if(assetLookupError)throw assetLookupError;if(!assetRow?.id)throw new Error('Không tìm thấy thiết bị Cloud đang hoạt động theo mã quản lý '+assetCode+' trong đơn vị này.');const {data,error}=await client.rpc('maintenance_save_schedule_config',{p_organization_id:organizationId,p_config_id:editor.id||null,p_payload:{asset_id:assetRow.id,level:editor.level,name:editor.name.trim(),frequency:editor.frequency,start_date:editor.startDate,first_due_date:editor.firstDueDate,checklist:editor.checklist,readings:editor.readings,assignee_label:editor.assigneeLabel,is_active:editor.isActive}});if(error)throw error;if(!data)throw new Error('Cloud không trả cấu hình đã lưu.');setEditor(null);await load();setNotice('Đã lưu cấu hình. Các lịch đã sinh trước đó được giữ nguyên.')}catch(e){setError(formatError(e))}finally{setBusy(false)}
 }
 const generate=async()=>{if(busy)return;const {from,to}=rangeFor(period);setBusy(true);setError('');setNotice('');try{const {data,error}=await client.rpc('maintenance_generate_schedule_tasks',{p_organization_id:organizationId,p_from:from,p_to:to});if(error)throw error;setNotice('Đã tạo '+Number(data||0)+' công việc mới trong khoảng '+from+' đến '+to+'. Công việc trùng lịch hoặc lịch sử đã có không bị tạo lại.');onGenerated()}catch(e){setError(formatError(e))}finally{setBusy(false)}}
 
 return <section className="maintenance-schedule-manager">
  <div className="panel-head"><div><h3>Cấu hình bảo trì theo cấp độ</h3><p>Mỗi thiết bị có thể có nhiều cấu hình độc lập. Ngày bắt đầu và ngày bảo trì đầu tiên do đơn vị tự chọn.</p></div>{canCreate&&<button type="button" className="primary-btn" onClick={()=>{setError('');setEditor(blank(organizationId,fixedAssetId||activeAssets[0]?.id||''))}}><Plus size={15}/> Thêm cấu hình</button>}</div>
  {error&&<div className="maintenance-error-notice">{error}</div>}{notice&&<div className="maintenance-success-notice">{notice}</div>}
  {!fixedAssetId&&<div className="maintenance-toolbar"><label>Thiết bị <select value={assetFilter} onChange={e=>setAssetFilter(e.target.value)}><option value="all">Tất cả thiết bị</option>{activeAssets.map(a=><option key={a.id} value={a.id}>{a.code} · {a.name}</option>)}</select></label></div>}
  <div className="table-wrap table-standard-wrap"><table className={'table-standard maintenance-table'+(fixedAssetId?' maintenance-detail-table':'')}><thead><tr>{fixedAssetId?<><th>STT</th><th>Chu kỳ</th><th>Cấp độ</th><th>Ngày bắt đầu</th><th>Ngày kết thúc</th><th>Trạng thái</th><th>Thao tác</th></>:<><th>Thiết bị</th><th>Cấp độ</th><th>Tên cấu hình</th><th>Chu kỳ</th><th>Ngày bắt đầu</th><th>Bảo trì đầu tiên</th><th>Trạng thái</th><th>Thao tác</th></>}</tr></thead><tbody>
   {visible.map((r,index)=>{const cycle=currentCycleRange(r);return <tr key={r.id}>{fixedAssetId?<><td>{index+1}</td><td>{r.frequency}</td><td>Cấp {r.level}</td><td>{formatDateVN(cycle.from)}</td><td>{formatDateVN(cycle.to)}</td><td><span className={'status '+(r.isActive?'green':'orange')}>{r.isActive?'Đang áp dụng':'Tạm dừng'}</span></td><td className="actions">{canUpdate&&<button type="button" className="text-btn" onClick={()=>setEditor(r)}>Sửa</button>}</td></>:<><td>{assetName(r.assetId)}</td><td>Cấp {r.level}</td><td>{r.name}</td><td>{r.frequency}</td><td>{formatDateVN(r.startDate)}</td><td>{formatDateVN(r.firstDueDate)}</td><td><span className={'status '+(r.isActive?'green':'orange')}>{r.isActive?'Đang áp dụng':'Tạm dừng'}</span></td><td className="actions">{canUpdate&&<button type="button" className="text-btn" onClick={()=>setEditor(r)}>Sửa</button>}</td></>}</tr>})}
   {!visible.length&&<tr><td colSpan={fixedAssetId?7:8}><div className="table-empty-state">Chưa có cấu hình bảo trì. Hãy thêm cấu hình đầu tiên cho thiết bị.</div></td></tr>}
  </tbody></table></div>
  {!fixedAssetId&&<div className="maintenance-generate-row"><div><b>Lập kế hoạch theo thời gian</b><p>Sinh các công việc còn thiếu từ cấu hình đang kích hoạt. Có thể chạy lại mà không tạo trùng.</p></div><div className="maintenance-generate-actions"><select aria-label="Kỳ lập kế hoạch" value={period} onChange={e=>setPeriod(e.target.value)}><option value="week">Tuần hiện tại</option><option value="month">Tháng hiện tại</option><option value="quarter">Quý hiện tại</option><option value="year">Năm hiện tại</option></select><button type="button" className="soft-btn" disabled={busy||!canCreate||!rows.some(r=>r.isActive)} onClick={()=>void generate()}><CalendarDays size={15}/>{busy?'Đang xử lý…':'Sinh kế hoạch'}</button></div></div>}
  {editor&&<div className="modal-backdrop"><section className="modal maintenance-modal"><div className="modal-head"><div><h2>{editor.id?'Cập nhật cấu hình bảo trì':'Thêm cấu hình bảo trì'}</h2><p>Cấu hình mới không làm thay đổi các cấu hình khác hoặc lịch sử đã hoàn thành.</p></div><button type="button" className="icon-btn" disabled={busy} onClick={()=>setEditor(null)}><X size={17}/></button></div><form className="form-grid" onSubmit={save}>
   {fixedAssetId?<div className="field full-field"><span>Thiết bị</span><strong>{assetName(fixedAssetId)}</strong></div>:<label className="field full-field">Thiết bị *<select required value={editor.assetId} onChange={e=>setEditor({...editor,assetId:e.target.value})}><option value="">-- Chọn thiết bị --</option>{activeAssets.map(a=><option key={a.id} value={a.id}>{a.code} · {a.name}</option>)}</select></label>}
   <label className="field">Cấp độ *<select value={editor.level} onChange={e=>setEditor({...editor,level:Number(e.target.value)})}><option value={1}>Cấp 1</option><option value={2}>Cấp 2</option><option value={3}>Cấp 3</option></select></label>
   <label className="field">Chu kỳ *<select value={editor.frequency} onChange={e=>setEditor({...editor,frequency:e.target.value as Config['frequency']})}>{['Hàng tuần','Hàng tháng','Hàng quý','6 tháng','Hàng năm'].map(x=><option key={x}>{x}</option>)}</select></label>
   <label className="field full-field">Tên cấu hình / công việc *<input required value={editor.name} onChange={e=>setEditor({...editor,name:e.target.value})} placeholder="Ví dụ: Bảo trì cấp 1 – kiểm tra, vệ sinh"/></label>
   <label className="field">Ngày bắt đầu *<input type="date" required value={editor.startDate} onChange={e=>setEditor({...editor,startDate:e.target.value})}/></label>
   <label className="field">Ngày bảo trì đầu tiên *<input type="date" required min={editor.startDate} value={editor.firstDueDate} onChange={e=>setEditor({...editor,firstDueDate:e.target.value})}/></label>
   <label className="field">Người phụ trách<input value={editor.assigneeLabel} onChange={e=>setEditor({...editor,assigneeLabel:e.target.value})}/></label>
   <label className="field">Thông số cần ghi nhận<input value={editor.readings} onChange={e=>setEditor({...editor,readings:e.target.value})}/></label>
   <label className="field full-field">Nội dung các bước công việc<textarea rows={4} value={editor.checklist} onChange={e=>setEditor({...editor,checklist:e.target.value})} placeholder="Mỗi dòng một hạng mục"/></label>
   <label className="field"><input type="checkbox" checked={editor.isActive} onChange={e=>setEditor({...editor,isActive:e.target.checked})}/> Đang kích hoạt</label>
   <div className="modal-actions"><button type="button" className="soft-btn" disabled={busy} onClick={()=>setEditor(null)}>Hủy</button><button className="primary-btn" disabled={busy}><Save size={15}/> Lưu cấu hình</button></div>
  </form></section></div>}
 </section>
}
