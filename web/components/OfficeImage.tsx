'use client';
import {useEffect,useRef,useState} from 'react';
import {ImagePlus,Landmark} from 'lucide-react';
import {supabase} from '@/lib/supabase';
import type {Office} from '@/lib/model';

export function OfficeImage({office}:{office:Office}){
 const [url,setUrl]=useState('');
 const path=office.image_path;
 useEffect(()=>{
  if(!path)return;
  let disposed=false,local='';
  void supabase.storage.from('office-images').download(path).then(({data})=>{
   if(!data||disposed)return;
   local=URL.createObjectURL(data);setUrl(local)
  });
  return ()=>{disposed=true;if(local)URL.revokeObjectURL(local)}
 },[path]);
 const src=office.previewImage||url;
 return <span className="ao-avatar of-logo">{src?<img alt="" src={src}/>:<Landmark size={20}/>}</span>
}

export function OfficeImagePicker({ar,busy,required=false}:{ar:boolean;busy:boolean;required?:boolean}){
 const file=useRef<HTMLInputElement>(null);
 const [image,setImage]=useState(''),[error,fail]=useState('');
 const t=(a:string,b:string)=>ar?a:b;
 useEffect(()=>()=>{if(image)URL.revokeObjectURL(image)},[image]);
 function clear(){if(file.current)file.current.value='';setImage('');fail('')}
 function choose(){
  const item=file.current?.files?.[0];
  if(!item){clear();return}
  if(!['image/jpeg','image/png','image/webp'].includes(item.type)||!item.size||item.size>5242880){
   clear();fail(t('اختر صورة JPG أو PNG أو WebP حتى ٥ ميغابايت.','Choose a JPG, PNG or WebP image up to 5 MB.'));return
  }
  fail('');setImage(URL.createObjectURL(item))
 }
 return <div className="of-picker">
 <span>{required?t('شعار المكتب أو صورته','Office logo or image'):t('شعار المكتب أو صورته (اختياري)','Office logo or image (optional)')}</span>
 <input hidden ref={file} name="office_image" type="file" accept="image/jpeg,image/png,image/webp" onChange={choose}/>
 <div><span>{image?<img alt={t('معاينة الصورة','Office image preview')} src={image} onError={()=>{clear();fail(t('تعذّر قراءة الصورة','Unable to read this image.'))}}/>:<ImagePlus size={25}/>}</span>
 <div><button type="button" disabled={busy} onClick={()=>file.current?.click()}>{image?t('استبدال الصورة','Replace image'):t('اختيار صورة','Choose image')}</button>
 {image&&<button type="button" disabled={busy} onClick={clear}>{t('إزالة','Remove')}</button>}
 <small>{t('JPG، PNG أو WebP · حتى ٥ ميغابايت','JPG, PNG or WebP · Up to 5 MB')}</small></div></div>
 {error&&<p role="alert">{error}</p>}</div>
}
