import type {Listing} from './model';

type Home = Pick<Listing,'title'|'description'|'city'|'district'|'purpose'|'property_type'|'price'|'bedrooms'|'bathrooms'|'area_sqm'|'furnishing'> & {slug:string};
const collection:Home[]=[
 {slug:'jasmine',title:'Jasmine Courtyard House',city:'دمشق',district:'Bab Touma',purpose:'sale',property_type:'house',price:245000,bedrooms:4,bathrooms:3,area_sqm:265,furnishing:'partly_furnished',
 description:'An octagonal fountain anchors the courtyard of this traditional Damascus home. Tall timber windows bring light into the salon, while the upstairs bedrooms look into the trees.'},
 {slug:'mezzeh',title:'Sunlit apartment overlooking Mezzeh',city:'دمشق',district:'Mezzeh',purpose:'rent',property_type:'apartment',price:650,bedrooms:2,bathrooms:2,area_sqm:135,furnishing:'furnished',
 description:'Sliding doors open the living room to a planted terrace with views of the hillside. A walnut kitchen with a breakfast island and a quiet second bedroom make the layout practical for working from home.'},
 {slug:'yaafour',title:'Limestone villa with a private pool',city:'ريف دمشق',district:'Yaafour',purpose:'sale',property_type:'villa',price:385000,bedrooms:5,bathrooms:4,area_sqm:360,furnishing:'partly_furnished',
 description:'The living room and kitchen open onto a shaded terrace beside the pool. Mature olive trees frame the lawn, and a separate ground-floor bedroom gives guests their own space.'},
 {slug:'latakia',title:'Seafront penthouse with an arched terrace',city:'اللاذقية',district:'Southern Corniche',purpose:'rent',property_type:'apartment',price:900,bedrooms:3,bathrooms:2,area_sqm:185,furnishing:'furnished',
 description:'Watch the coastline from a deep covered terrace with space for outdoor dining. The main bedroom and open living area both face the Mediterranean, with a second balcony off the bedroom.'},
 {slug:'aleppo',title:'High ceilings and a garden balcony',city:'حلب',district:'Aziziyah',purpose:'sale',property_type:'apartment',price:128000,bedrooms:3,bathrooms:2,area_sqm:175,furnishing:'partly_furnished',
 description:'Three tall arched windows light a spacious reception room. The kitchen sits behind a limestone arch, and a vine-shaded balcony overlooks the rooftops of Aziziyah.'},
 {slug:'bloudan',title:'Pinewood cottage in Bloudan',city:'ريف دمشق',district:'Bloudan',purpose:'rent',property_type:'house',price:520,bedrooms:2,bathrooms:1,area_sqm:110,furnishing:'furnished',
 description:'A stone fireplace and exposed beams give this hillside cottage a warm feel in winter. In summer, a shaded dining terrace opens toward the mountains beyond the pine trees.'},
 {slug:'loft',title:'City loft with a private study',city:'دمشق',district:'Abu Rummaneh',purpose:'sale',property_type:'apartment',price:158000,bedrooms:2,bathrooms:2,area_sqm:148,furnishing:'partly_furnished',
 description:'Steel-framed windows stretch across the living area. A separate study provides space for calls and reading, and the bedrooms sit away from the main entertaining area.'},
 {slug:'olive',title:'Stone farmhouse among olive trees',city:'طرطوس',district:'Safita',purpose:'sale',property_type:'house',price:97000,bedrooms:3,bathrooms:2,area_sqm:155,furnishing:'partly_furnished',
 description:'A garden path leads through olive trees to a stone farmhouse with painted shutters. The kitchen has room for a family table, and the main bedroom looks out onto the grove.'},
 {slug:'studio',title:'Furnished studio with a sunny balcony',city:'حمص',district:'Al Hamra',purpose:'rent',property_type:'apartment',price:250,bedrooms:1,bathrooms:1,area_sqm:52,furnishing:'furnished',
 description:'A compact furnished home with a combined living and sleeping area, a kitchen for two and a sunny balcony. Built-in shelving keeps the main room open.'}
];

export function sampleHomes(now:number):Listing[]{
 return collection.map(({slug,...home},i)=>{
  const date=new Date(now-[4,7,10,14,19,24,32,39,52][i]*86400000).toISOString();
  return {...home,id:'demo-'+(i+1),agent_user_id:i%3===2?'demo-agent-2':'demo-agent',office_id:'demo-office',
   currency:'USD',rent_period:home.purpose==='rent'?'month':null,
   approval_status:'approved',availability_status:'available',created_at:date,published_at:date,
   image_urls:[1,2,3].map(n=>'/images/homes/'+slug+'-'+n+'.webp')};
 });
}
