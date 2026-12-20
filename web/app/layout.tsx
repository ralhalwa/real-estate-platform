import '@fontsource-variable/plus-jakarta-sans';
import type { Metadata, Viewport } from 'next';
import './globals.css';
import './modern.css';
import './makan.css';
import './makan-workspace.css';
import './mobile-customer.css';
import './admin-overview.css';
import './admin-properties.css';
import './admin-property.css';
import './admin-inquiries.css';
import './admin-offices.css';
import './admin-users.css';
import './admin-locations.css';
import './admin-settings.css';
import './admin-shared.css';
import './customer-website.css';
import {mobileCustomer} from '@/lib/mobile-customer';
export const viewport:Viewport=mobileCustomer?{width:'device-width',initialScale:1,viewportFit:'cover',themeColor:'#faf9f6'}:{};
export const metadata:Metadata={...(mobileCustomer?{manifest:'/makan.webmanifest',appleWebApp:{capable:true,title:'MAKAN'}}:{}),title:mobileCustomer?'MAKAN':'مكان | MAKAN Property Solutions',description:'مكان، منصة عقارية لسوريا. ابحث عن منزلك، تواصل مع الوكيل، وأدر عقاراتك في مساحة واحدة.',robots:{index:false,follow:false},icons:mobileCustomer?{
 icon:{url:'/makan-192.png?v=2',sizes:'192x192',type:'image/png'},
 apple:{url:'/apple-touch-icon.png?v=2',sizes:'180x180',type:'image/png'}
}:{icon:'/makan-motif.svg'}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="ar" dir="rtl"><body className={mobileCustomer?'customer-app':undefined}>{children}</body></html>}
