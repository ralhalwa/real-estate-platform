export type Area={id:string;parent_id?:string|null;name:string;name_en?:string;enabled:boolean;location_type?:'governorate'|'city'|'district'};
const translations:Record<string,string>={
 'دمشق':'Damascus','ريف دمشق':'Rif Dimashq','حلب':'Aleppo','حمص':'Homs','حماة':'Hama','اللاذقية':'Latakia','طرطوس':'Tartus',
 'درعا':'Daraa','السويداء':'As-Suwayda','القنيطرة':'Quneitra','إدلب':'Idlib','دير الزور':'Deir ez-Zor','الرقة':'Raqqa','الحسكة':'Al-Hasakah'
};
export function englishName(name:string){return Object.hasOwn(translations,name)?translations[name]:name}
export function areaKey(name:string){return englishName(name.trim().replace(/\s+/g,' ')).normalize('NFKC').toLowerCase()}
export function listingChoices(areas:Area[],current?:string){
 const choices=areas.filter(a=>a.enabled).map(a=>a.name);
 if(current&&!choices.includes(current))choices.unshift(current);
 return choices;
}

export function locationNames(areas:Area[],lang:'ar'|'en'){
 const labels=new Map(areas.map(a=>[a.name,a.name_en?.trim()||englishName(a.name)]));
 const english=(name:string)=>labels.get(name)||englishName(name);
 return {
  englishName:english,
  label:(name:string)=>lang==='ar'?name:english(name),
  choices:areas.length?listingChoices(areas):Object.keys(translations)
 };
}

export function validNames(ar:string,en:string){
 return ar.length<=120&&en.length<=120&&/[ء-غف-ي]/.test(ar)&&/^[ء-غف-يً-ْٰ آأإؤئ’'-]+$/.test(ar)
  &&/[a-z]/i.test(en)&&/^[a-zA-Z ’'.-]+$/.test(en)&&ar.length>=2&&en.length>=2;
}
