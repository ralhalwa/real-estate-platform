import {ArrowLeft,ArrowRight,Building2,CheckCircle2,Eye,FileText,MessageCircle,ShieldCheck,UserRound} from 'lucide-react';

type DocumentKind='privacy'|'terms';
type Content={kind:DocumentKind;sections:string[][]};

export function LegalSections({kind,sections,mobile=false}:Content & {mobile?:boolean}){
 const icons=kind==='privacy'?[UserRound,MessageCircle,FileText]:[Building2,CheckCircle2,Eye];
 const Heading=mobile?'h3':'h2';
 return sections.map(([title,body],i)=>{
  const Icon=icons[i]??FileText;
  return <section key={title}>
   <Heading><span><Icon size={19} aria-hidden/></span>{title}</Heading>
   <p>{body}</p>
  </section>;
 });
}

export default function CustomerLegal({kind,sections,draft,ar,visit}:Content & {
 draft:string;ar:boolean;visit:(kind:DocumentKind)=>void;
}){
 const labels={privacy:ar?'سياسة الخصوصية':'Privacy policy',terms:ar?'شروط الاستخدام':'Terms of use'};
 const other=kind==='privacy'?'terms':'privacy';
 const Icon=kind==='privacy'?ShieldCheck:FileText;
 const Arrow=ar?ArrowLeft:ArrowRight;
 return <article className="cw cw-legal" aria-labelledby="document-title">
  <header className="cw-banner">
   <span><Icon size={29} aria-hidden/></span>
   <div><h1 id="document-title">{labels[kind]}</h1><p>{draft}</p></div>
  </header>
  <div className="cw-document"><LegalSections kind={kind} sections={sections}/></div>
  <button onClick={()=>visit(other)}>{labels[other]}<Arrow size={18} aria-hidden/></button>
 </article>;
}
