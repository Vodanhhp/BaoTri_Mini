import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.119.0'

const ORIGIN='https://baotri.vieclamhp247.com'
const ALLOWED_ORIGINS=new Set([
  ORIGIN,
  'https://baotri-mini-new-preview-eazlswbhd-tuanluongpham-8256.vercel.app',
  'https://baotri-mini-new-preview-mutqeu613-tuanluongpham-8256.vercel.app',
  'https://baotri-mini-new-preview-l8hhedfwf-tuanluongpham-8256.vercel.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173'
])
const PREVIEW_ORIGIN=/^https:\/\/baotri-mini-new-preview-[a-z0-9-]+-tuanluongpham-8256\.vercel\.app$/
const cors=(origin:string|null)=>({
  'Access-Control-Allow-Origin':origin&&(ALLOWED_ORIGINS.has(origin)||PREVIEW_ORIGIN.test(origin))?origin:ORIGIN,
  'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info, traceparent, tracestate, baggage',
  'Access-Control-Allow-Methods':'POST, OPTIONS',
  'Vary':'Origin'
})
const response=(body:unknown,status=200,origin:string|null=null)=>new Response(JSON.stringify(body),{
  status,headers:{...cors(origin),'Content-Type':'application/json'}
})
const uuidPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

Deno.serve(async(req)=>{
  const origin=req.headers.get('origin')
  if(req.method==='OPTIONS')return new Response('ok',{headers:cors(origin)})
  if(req.method!=='POST')return response({error:'Method not allowed'},405,origin)

  try{
    const token=req.headers.get('Authorization')?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim()
    if(!token)return response({error:'Cần đăng nhập để thực hiện thao tác này.'},401,origin)

    const url=Deno.env.get('SUPABASE_URL')
    const serviceKey=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if(!url||!serviceKey)return response({error:'Server configuration missing'},500,origin)

    const admin=createClient(url,serviceKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
    const {data:auth,error:authError}=await admin.auth.getUser(token)
    if(authError||!auth.user||!auth.user.email_confirmed_at)
      return response({error:'Cần đăng nhập bằng tài khoản đã xác nhận email.'},401,origin)

    const raw=await req.text()
    if(raw.length>50*1024*1024)return response({error:'File sao lưu vượt giới hạn xử lý 50 MB.'},413,origin)
    const body=JSON.parse(raw)
    const action=String(body.action??'')
    const organizationId=String(body.organizationId??'')
    if(!uuidPattern.test(organizationId))
      return response({error:'Mã doanh nghiệp không hợp lệ.'},400,origin)

    const {data:membership,error:membershipError}=await admin.from('organization_members')
      .select('id,role,status')
      .eq('organization_id',organizationId)
      .eq('user_id',auth.user.id)
      .maybeSingle()
    if(membershipError)throw membershipError
    if(!membership||membership.role!=='admin'||membership.status!=='active')
      return response({error:'Chỉ Admin đang hoạt động của doanh nghiệp mới được sao lưu hoặc khôi phục.'},403,origin)

    const actorLabel=String(auth.user.email??auth.user.user_metadata?.full_name??'Admin doanh nghiệp').slice(0,255)

    if(action==='list'){
      const {data,error}=await admin.rpc('list_organization_data_backup_history',{
        p_organization_id:organizationId,
        p_actor_user_id:auth.user.id
      })
      if(error)throw error
      return response({ok:true,history:Array.isArray(data)?data:[]},200,origin)
    }

    if(action==='export'){
      const {data,error}=await admin.rpc('export_organization_data_backup',{
        p_organization_id:organizationId,
        p_actor_user_id:auth.user.id,
        p_actor_label:actorLabel
      })
      if(error)throw error
      if(!data||typeof data!=='object'||!data.backup||typeof data.fileName!=='string')
        throw new Error('Cloud không trả về gói sao lưu hợp lệ.')
      return response({ok:true,...data,message:'Đã tạo bản sao lưu. Hãy lưu file JSON về máy tính.'},200,origin)
    }

    if(action==='restore'){
      const backup=body.backup
      const fileName=String(body.fileName??'BAOTRI_Backup_imported.json')
      if(!backup||typeof backup!=='object'||Array.isArray(backup))
        return response({error:'Nội dung file sao lưu không hợp lệ.'},400,origin)
      if(backup.organizationId!==organizationId)
        return response({error:'File sao lưu không thuộc doanh nghiệp đang đăng nhập.'},400,origin)
      const {data,error}=await admin.rpc('restore_organization_data_backup',{
        p_organization_id:organizationId,
        p_actor_user_id:auth.user.id,
        p_actor_label:actorLabel,
        p_file_name:fileName,
        p_backup:backup
      })
      if(error)throw error
      return response({ok:true,result:data,message:data?.message??'Đã khôi phục dữ liệu.'},200,origin)
    }

    return response({error:'Thao tác sao lưu/khôi phục không hợp lệ.'},400,origin)
  }catch(error){
    const message=error instanceof Error?error.message:String(error)
    const status=/permission|chỉ Admin|không được/i.test(message)?403:400
    return response({error:message},status,origin)
  }
})
