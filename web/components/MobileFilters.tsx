import {useLocationNames} from './LocationNames';
import {useState} from 'react';
import {Bath,BedDouble,Building2,Castle,ChevronDown,House,LayoutGrid,MapPin,Store,Trees} from 'lucide-react';
import {type Language} from '@/lib/model';

export const defaults={query:'',city:'all',purpose:'all',kind:'all',currency:'all',minPrice:'',maxPrice:'',beds:0,baths:0,sort:'newest'};
type Filters=typeof defaults;

export default function MobileFilters({initial,count,lang,typeLabel,apply}:{
 initial:Filters;count:(f:Filters)=>number;lang:Language;typeLabel:(key:string)=>string;apply:(f:Filters)=>void;
}){
 const [f,set]=useState(initial);
 const names=useLocationNames();
 const t=(ar:string,en:string)=>lang==='ar'?ar:en;
 const invalid=!!f.maxPrice&&Number(f.minPrice)>Number(f.maxPrice);
 const types=[['all',LayoutGrid],['apartment',Building2],['house',House],['villa',Castle],['land',Trees],['commercial',Store]] as const;
 return <form className="filter-sheet" onSubmit={e=>{e.preventDefault();if(!invalid)apply(f)}}>
  <section>
   <div className="filter-segment" role="group" aria-label={t('نوع العرض','Purpose')}>
    {Object.entries({all:t('الكل','All homes'),sale:t('شراء','Buy'),rent:t('إيجار','Rent')}).map(([key,label])=>
     <button type="button" key={key} aria-pressed={f.purpose===key} onClick={()=>set({...f,purpose:key})}>{label}</button>)}
   </div>
   <label className="filter-select"><MapPin/><select aria-label={t('المحافظة','Governorate')} value={f.city} onChange={e=>set({...f,city:e.target.value})}>
    <option value="all">{t('كل المحافظات','All governorates')}</option>{names.choices.map(c=><option key={c} value={c}>{names.label(c)}</option>)}
   </select><ChevronDown/></label>
   {initial.query&&<input type="search" aria-label={t('بحث','Search')} value={f.query} onChange={e=>set({...f,query:e.target.value})}/>}
  </section>
  <section>
   <h3>{t('نوع العقار','Property type')}</h3>
   <div className="filter-types">{types.map(([key,Icon])=>
    <button type="button" key={key} aria-pressed={f.kind===key} onClick={()=>set({...f,kind:key})}>
     <Icon/>{key==='all'?t('الكل','Any type'):typeLabel(key)}
    </button>)}</div>
  </section>
  <section>
   <div className="budget-heading"><h3>{t('نطاق السعر','Price range')}</h3>
    <div role="group" aria-label={t('العملة','Currency')}>{['all','USD','SYP'].map(key=>
     <button key={key} type="button" aria-pressed={f.currency===key} onClick={()=>set({...f,currency:key,minPrice:'',maxPrice:''})}>{key==='all'?t('الكل','Any'):key}</button>)}</div>
   </div>
   <div className="budget-fields">{(['minPrice','maxPrice'] as const).map(k=>
    <label key={k}>{k==='minPrice'?t('الحد الأدنى','Minimum'):t('الحد الأعلى','Maximum')}
     <input inputMode="decimal" type="number" min="0" step="any" placeholder={t('بدون حد','No limit')} value={f[k]} onChange={e=>set({...f,[k]:e.target.value})}/>
    </label>)}</div>
   {invalid?<p role="alert">{t('الحد الأعلى أقل من الحد الأدنى.','Maximum must be at least the minimum.')}</p>:f.currency==='all'&&<p>{t('تُقارن الأسعار دون تحويل العملات.','Prices are compared without currency conversion.')}</p>}
  </section>
  <section>{(['beds','baths'] as const).map(k=>
   <div key={k} className="room-filter">
    <h3>{k==='beds'?<><BedDouble/>{t('غرف النوم','Bedrooms')}</>:<><Bath/>{t('الحمامات','Bathrooms')}</>}</h3>
    <div>{[0,1,2,3,4,5].map(n=><button type="button" key={n} aria-pressed={f[k]===n} onClick={()=>set({...f,[k]:n})}>{n?<bdi dir="ltr">{n}+</bdi>:t('الكل','Any')}</button>)}</div>
   </div>)}</section>
  <section><h3>{t('الترتيب','Sort by')}</h3>
   <label className="filter-select"><select aria-label={t('الترتيب','Sort by')} value={f.sort} onChange={e=>set({...f,sort:e.target.value})}>
    <option value="newest">{t('الأحدث','Newest first')}</option>
    <option value="price-low">{t('السعر من الأقل','Lowest price first')}</option>
    <option value="price-high">{t('السعر من الأعلى','Highest price first')}</option>
   </select><ChevronDown/></label>
  </section>
  <div className="filter-actions">
   <button type="button" onClick={()=>set(defaults)}>{t('إعادة ضبط','Reset')}</button>
   <button type="submit" disabled={invalid} aria-live="polite">{t('عرض النتائج','Show results')}<span>{count(f)}</span></button>
  </div>
 </form>
}
