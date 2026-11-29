import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.119.0'

const OWNER=()=>Deno.env.get('PLATFORM_OWNER_EMAIL')?.trim().toLowerCase()??''
const BUCKET='baotri-organization-backups'
const MAX_BACKUP_BYTES=100*1024*1024
const ORIGIN='https://baotri.vieclamhp247.com'
const cors=(origin:string|null)=>({'Access-Control-Allow-Origin':origin===ORIGIN||origin==='http://localhost:5173'||origin==='http://127.0.0.1:5173'?origin:ORIGIN,'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Vary':'Origin'})
const response=(body:unknown,status=200,origin:string|null=null)=>new Response(JSON.stringify(body),{status,headers:{...cors(origin),'Content-Type':'application/json'}})
const uuid=(value:string)=>/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
const errorText=(error:unknown)=>error instanceof Error?error.message:String(error)

async function ensureBucket(admin:ReturnType<typeof createClient>){
 const {data,error}=await admin.storage.getBucket(BUCKET)
 if(data&&!error)return
 const {error:createError}=await admin.storage.createBucket(BUCKET,{
  public:false,
  fileSizeLimit:MAX_BACKUP_BYTES,
  allowedMimeTypes:['application/gzip']
 })
 if(createError&&!/already exists|duplicate/i.test(createError.message))throw createError
 const {data:verified,error:verifyError}=await admin.storage.getBucket(BUCKET)
 if(verifyError||!verified||verified.public)throw new Error('Không xác minh được bucket backup private.')
}

async function record(admin:any,organizationId:string,actorId:string,action:string,status:string,extra:Record<string,unknown>={}){
 const {error}=await admin.from('platform_organization_backup_events').insert({
  organization_id:organizationId,actor_user_id:actorId,action,status,...extra
 })
 if(error)throw error
}

async function readOwner(admin:any,token:string){
 const {data,error}=await admin.auth.getUser(token)
 if(error||!data.user||!data.user.email_confirmed_at||data.user.email?.trim().toLowerCase()!==OWNER())
  throw new Response(JSON.stringify({error:'Chỉ Superadmin đã xác thực email mới được quản lý backup.'}),{status:403})
 return data.user
}

Deno.serve(async(req)=>{
 const origin=req.headers.get('origin')
 if(req.method==='OPTIONS')return new Response('ok',{headers:cors(origin)})
 if(req.method!=='POST')return response({error:'Method not allowed'},405,origin)
 try{
  const ownerEmail=OWNER()
  const token=req.headers.get('Authorization')?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim()
  const url=Deno.env.get('SUPABASE_URL')
  const serviceKey=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if(!ownerEmail||!token||!url||!serviceKey)return response({error:'Server configuration or access token missing.'},500,origin)
  const admin=createClient(url,serviceKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
  let actor
  try{actor=await readOwner(admin,token)}catch(error){
   if(error instanceof Response)return response(await error.json(),error.status,origin)
   throw error
  }

  const body=await req.json()
  const action=String(body.action??'list')
  const organizationId=String(body.organizationId??'')
  if(!uuid(organizationId))return response({error:'Doanh nghiệp đích không hợp lệ.'},400,origin)
  if(!['list','create','download'].includes(action))return response({error:'Thao tác không hợp lệ.'},400,origin)

  const {data:organization,error:orgError}=await admin.from('organizations').select('id,name,status').eq('id',organizationId).maybeSingle()
  if(orgError)throw orgError
  if(!organization)return response({error:'Không tìm thấy doanh nghiệp.'},404,origin)
  await ensureBucket(admin)

  if(action==='list'){
   const {data,error}=await admin.storage.from(BUCKET).list(organizationId,{
    limit:100,sortBy:{column:'created_at',order:'desc'}
   })
   if(error)throw error
   const backups=(data??[]).filter(item=>item.name?.endsWith('.json.gz')).map(item=>({
    name:item.name,
    path:organizationId+'/'+item.name,
    createdAt:item.created_at??item.updated_at??null,
    size:Number(item.metadata?.size??0),
    contentType:item.metadata?.mimetype??'application/gzip'
   }))
   await record(admin,organizationId,actor.id,'list','success',{details:{backupCount:backups.length}})
   return response({ok:true,organization:{id:organization.id,name:organization.name},backups},200,origin)
  }

  if(action==='download'){
   const path=String(body.path??'')
   if(!path.startsWith(organizationId+'/')||path.includes('..')||!path.endsWith('.json.gz'))
    return response({error:'Đường dẫn backup không hợp lệ hoặc không thuộc doanh nghiệp đã chọn.'},400,origin)
   const {data,error}=await admin.storage.from(BUCKET).createSignedUrl(path,60)
   if(error)throw error
   await record(admin,organizationId,actor.id,'download','success',{object_path:path})
   return response({ok:true,url:data.signedUrl,expiresIn:60},200,origin)
  }

  const backupId=crypto.randomUUID()
  const generatedAt=new Date().toISOString()
  const path=organizationId+'/'+generatedAt.replace(/[:.]/g,'-')+'_'+backupId+'.json.gz'
  await record(admin,organizationId,actor.id,'create','started',{object_path:path})
  try{
   const {data:payload,error:exportError}=await admin.rpc('platform_export_organization_backup',{
    p_organization_id:organizationId,p_actor_user_id:actor.id
   })
   if(exportError)throw exportError
   if(!payload||payload.organizationId!==organizationId||payload.format!=='baotri-organization-backup')
    throw new Error('Dữ liệu xuất không đúng định dạng hoặc sai doanh nghiệp.')
   const raw=new TextEncoder().encode(JSON.stringify(payload))
   if(raw.byteLength>MAX_BACKUP_BYTES)throw new Error('Dữ liệu chưa nén vượt giới hạn 100 MB. Cần thiết kế xuất theo từng phần trước khi lưu.')
   const hash=await crypto.subtle.digest('SHA-256',raw)
   const sha256=Array.from(new Uint8Array(hash)).map(value=>value.toString(16).padStart(2,'0')).join('')
   const compressedStream=new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'))
   const compressed=new Uint8Array(await new Response(compressedStream).arrayBuffer())
   if(compressed.byteLength>MAX_BACKUP_BYTES)throw new Error('Bản backup vượt giới hạn 100 MB. Cần thiết kế xuất theo từng phần trước khi lưu.')
   const {data:uploaded,error:uploadError}=await admin.storage.from(BUCKET).upload(path,compressed,{
    contentType:'application/gzip',cacheControl:'0',upsert:false
   })
   if(uploadError)throw uploadError
   const {error:auditError}=await admin.from('platform_organization_backup_events').update({
    status:'success',byte_size:compressed.byteLength,sha256,details:{
     formatVersion:payload.formatVersion,
     tableCount:Array.isArray(payload.manifest)?payload.manifest.length:0,
     totalRows:Array.isArray(payload.manifest)?payload.manifest.reduce((sum:any,item:any)=>sum+Number(item.rowCount??0),0):0,
     uncompressedBytes:raw.byteLength
    }
   }).eq('organization_id',organizationId).eq('actor_user_id',actor.id).eq('object_path',path).eq('action','create').eq('status','started')
   if(auditError)throw auditError
   return response({ok:true,backup:{path:uploaded.path,name:path.split('/').pop(),createdAt:generatedAt,size:compressed.byteLength,sha256,totalRows:payload.manifest.reduce((sum:number,item:any)=>sum+Number(item.rowCount??0),0),tableCount:payload.manifest.length},message:'Đã tạo bản backup riêng cho doanh nghiệp trên Supabase Storage private.'},200,origin)
  }catch(error){
   await record(admin,organizationId,actor.id,'create','failed',{object_path:path,details:{error:errorText(error).slice(0,500)}})
   throw error
  }
 }catch(error){
  return response({error:errorText(error)},400,origin)
 }
})
