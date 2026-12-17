import type {ReactNode} from 'react';
import {X} from 'lucide-react';

export function CustomerHeading({title,description,children}:{
 title:string;description:string;children?:ReactNode;
}){
 return <div className="cw cw-line cw-page-heading">
  <div><h1>{title}</h1><p>{description}</p></div>
  {children}
 </div>;
}

export function CustomerDialogHeading({title,closeLabel,close,locked}:{
 title:string;closeLabel:string;close:()=>void;locked?:boolean;
}){
 return <h2 className="pd-line cw-dialog-heading">
  {title}
  <button type="button" disabled={locked} aria-label={closeLabel} onClick={close}><X size={20}/></button>
 </h2>;
}
