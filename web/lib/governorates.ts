export type Area={id:string;name:string;enabled:boolean;location_type?:'governorate'|'city'|'district'};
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
