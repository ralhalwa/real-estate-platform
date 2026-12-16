import '@fontsource-variable/plus-jakarta-sans';
import type { Metadata, Viewport } from 'next';
import './globals.css';
import './modern.css';
import './makan.css';
import './makan-workspace.css';
import './mobile-customer.css';
import {mobileCustomer} from '@/lib/mobile-customer';
export const viewport:Viewport=mobileCustomer?{width:'device-width',initialScale:1,viewportFit:'cover',themeColor:'#f8f4ee'}:{};
export const metadata:Metadata={...(mobileCustomer?{manifest:'/makan.webmanifest',appleWebApp:{capable:true,title:'MAKAN'}}:{}),title:'مكان | MAKAN Property Solutions',description:'مكان، منصة عقارية لسوريا. ابحث عن منزلك، تواصل مع الوكيل، وأدر عقاراتك في مساحة واحدة.',robots:{index:false,follow:false},icons:{icon:'/makan-motif.svg',...(mobileCustomer?{apple:'/makan-192.png'}:{})}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="ar" dir="rtl"><body className={mobileCustomer?'customer-app':undefined}>{children}</body></html>}
