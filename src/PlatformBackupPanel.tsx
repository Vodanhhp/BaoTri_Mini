import { useEffect, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'

type OrganizationOption={id:string;name:string;status:string;planCode:string|null}
type Backup={name:string;path:string;createdAt:string|null;size:number;contentType:string}
type Props={client:SupabaseClient;organizations:OrganizationOption[]}
const formatBytes=(value:number)=>value<1024?value+' B':value<1024*1024?(value/1024).toFixed(1)+' KB':(value/1024/1024).toFixed(2)+' MB'
const formatDate=(value:string|null)=>value?new Intl.DateTimeFormat('vi-VN',{dateStyle:'short',timeStyle:'medium'}).format(new Date(value)):'—'

export default function PlatformBackupPanel({client,organizations}:Props){
 const [organizationId,setOrganizationId]=useState('')
 const [backups,setBackups]=useState<Backup[]>([])
 const [loading,setLoading]=useState(false)
 const [error,setError]=useState('')
 const [message,setMessage]=useState('')
 const [lastBackup,setLastBackup]=useState<{name:string;size:number;sha256:string;totalRows:number;tableCount:number}|null>(null)
 useEffect(()=>{
  if(!organizations.some(item=>item.id===organizationId)){
   setOrganizationId(organizations[0]?.id??'')
   setBackups([])
  }
 },[organizations,organizationId])
 const invoke=async(body:Record<string,unknown>)=>{
  const {data,error:invokeError}=await client.functions.invoke('platform-organization-backup',{body})
  if(invokeError)throw new Error(invokeError.message)
  if(data?.error)throw new Error(data.error)
  return data
 }
 const load=async()=>{
  if(!organizationId||loading)return
  setLoading(true);setError('');setMessage('')
  try{const data=await invoke({action:'list',organizationId});setBackups(data.backups??[])}
  catch(cause){setError(cause instanceof Error?cause.message:String(cause))}
  finally{setLoading(false)}
 }
 const create=async()=>{
  if(!organizationId||loading)return
  const organization=organizations.find(item=>item.id===organizationId)
  if(!window.confirm('Tạo một bản sao lưu dữ liệu Cloud cho doanh nghiệp "'+(organization?.name??'')+'"? Thao tác này chỉ đọc dữ liệu, không thay đổi dữ liệu doanh nghiệp.'))return
  setLoading(true);setError('');setMessage('');setLastBackup(null)
  try{
   const data=await invoke({action:'create',organizationId})
   setLastBackup(data.backup)
   setMessage(data.message??'Tạo backup thành công.')
   const listed=await invoke({action:'list',organizationId})
   setBackups(listed.backups??[])
  }catch(cause){setError(cause instanceof Error?cause.message:String(cause))}
  finally{setLoading(false)}
 }
 const download=async(backup:Backup)=>{
  if(loading)return
  const tab=window.open('about:blank','_blank')
  if(!tab){setError('Trình duyệt đã chặn cửa sổ tải file. Hãy cho phép mở cửa sổ mới rồi thử lại.');return}
  tab.opener=null
  setLoading(true);setError('')
  try{const data=await invoke({action:'download',organizationId,path:backup.path});tab.location.href=data.url}
  catch(cause){tab.close();setError(cause instanceof Error?cause.message:String(cause))}
  finally{setLoading(false)}
 }
 const selected=organizations.find(item=>item.id===organizationId)
 return <section className="panel platform-backup-panel">
  <div className="panel-head"><div><div className="eyebrow">SUPERADMIN · BẢO VỆ DỮ LIỆU</div><h3>Sao lưu dữ liệu doanh nghiệp</h3><p>Tạo bản backup logic riêng cho từng doanh nghiệp và lưu trong Supabase Storage private.</p></div><span className="status purple">Chỉ Superadmin</span></div>
  <div className="form-grid">
   <label className="field full-field">Doanh nghiệp cần sao lưu *
    <select value={organizationId} onChange={event=>{setOrganizationId(event.target.value);setBackups([]);setLastBackup(null);setError('');setMessage('')}}>
     <option value="">Chọn doanh nghiệp</option>
     {organizations.map(item=><option key={item.id} value={item.id}>{item.name} · {item.status==='active'?'Đang hoạt động':'Tạm ngưng'}</option>)}
    </select>
   </label>
   {selected&&<div className="auth-note full-field">Backup chỉ chứa dữ liệu thuộc doanh nghiệp <b>{selected.name}</b>. Không bao gồm thông tin xác thực Supabase Auth và file/ảnh trong Storage. File backup được nén gzip, kiểm tra mã SHA-256 và không công khai.</div>}
   {error&&<div className="auth-error full-field">{error}</div>}
   {message&&<div className="cloud-message full-field">{message}{lastBackup&&<div style={{marginTop:6}}>Dung lượng: <b>{formatBytes(lastBackup.size)}</b> · {lastBackup.totalRows.toLocaleString('vi-VN')} bản ghi · {lastBackup.tableCount} bảng<br/>SHA-256: <code>{lastBackup.sha256}</code></div>}</div>}
   <div className="modal-actions full-field">
    <button type="button" className="soft-btn" disabled={!organizationId||loading} onClick={()=>void load()}>{loading?'Đang xử lý…':'Xem bản backup'}</button>
    <button type="button" className="primary-btn" disabled={!organizationId||loading} onClick={()=>void create()}>{loading?'Đang xử lý…':'Tạo backup ngay'}</button>
   </div>
  </div>
  <div className="platform-org-table" style={{marginTop:16}}>
   <table style={{minWidth:620}}><thead><tr><th>Thời điểm</th><th>Tên file</th><th>Trạng thái</th><th>Dung lượng</th><th>Thao tác</th></tr></thead>
    <tbody>{backups.map(item=><tr key={item.path}><td>{formatDate(item.createdAt)}</td><td><code>{item.name}</code></td><td><span className="status green">Hoàn tất</span></td><td>{formatBytes(item.size)}</td><td><button type="button" className="soft-btn" disabled={loading} onClick={()=>void download(item)}>Tải về</button></td></tr>)}
     {!backups.length&&<tr><td colSpan={5}>{loading?'Đang tải…':'Chưa có bản backup nào được liệt kê. Bấm “Xem bản backup” để tải danh sách.'}</td></tr>}
    </tbody>
   </table>
  </div>
  <div className="auth-note" style={{marginTop:12}}>Giai đoạn hiện tại chỉ triển khai backup và tải file thủ công. Chưa có chức năng restore, backup tự động hoặc đồng bộ với máy tính cá nhân. Backup database không chứa ảnh/tệp đính kèm.</div>
 </section>
}
