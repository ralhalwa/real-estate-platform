import type {ButtonHTMLAttributes} from 'react';
import {Plus,type LucideIcon} from 'lucide-react';

type ActionProps = ButtonHTMLAttributes<HTMLButtonElement> & {icon?:LucideIcon};

export function WorkspaceAction({icon:Icon=Plus,children,type='button',...props}:ActionProps){
 return <button {...props} type={type} className="ao-add">
  <Icon size={17} aria-hidden="true"/>{children}
 </button>;
}

export function AddPropertyAction({ar,onClick}:{ar:boolean;onClick:()=>void}){
 return <WorkspaceAction onClick={onClick}>{ar?'إضافة عقار':'Add property'}</WorkspaceAction>;
}
