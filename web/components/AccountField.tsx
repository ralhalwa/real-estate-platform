import type {LucideIcon} from 'lucide-react';
import type {ReactNode} from 'react';

export default function AccountField({label,icon:Icon,children,action}:{
 label:string;icon:LucideIcon;children:ReactNode;action?:ReactNode;
}){
 return <div className="auth-field">
  <label><span>{label}</span><span className="auth-control"><Icon size={18}/>{children}</span></label>
  {action}
 </div>;
}
