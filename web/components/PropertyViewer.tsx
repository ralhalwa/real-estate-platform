'use client';
import {useMemo} from 'react';
import Lightbox from 'yet-another-react-lightbox';
import Zoom from 'yet-another-react-lightbox/plugins/zoom';
import Thumbnails from 'yet-another-react-lightbox/plugins/thumbnails';
import Counter from 'yet-another-react-lightbox/plugins/counter';
import 'yet-another-react-lightbox/styles.css';
import 'yet-another-react-lightbox/plugins/thumbnails.css';
import 'yet-another-react-lightbox/plugins/counter.css';

type Props={
 images:string[]; title:string; arabic:boolean; index:number;
 onChange:(index:number)=>void; close:()=>void;
};

export default function PropertyViewer({images,title,arabic,index,onChange,close}:Props){
 const slides=useMemo(()=>images.map((src,i)=>({
  src,alt:title+' — '+(arabic?'صورة ':'Photo ')+(i+1),
 })),[images,title,arabic]);
 return <Lightbox open close={close} slides={slides} index={index}
  on={{view:({index})=>onChange(index)}}
  className="makan-viewer"
  plugins={images.length>1?[Zoom,Counter,Thumbnails]:[Zoom]}
  carousel={{finite:images.length===1,preload:1}}
  controller={{closeOnBackdropClick:true,aria:true}}
  zoom={{scrollToZoom:true,maxZoomPixelRatio:3,doubleClickMaxStops:2}}
  thumbnails={{width:76,height:50,borderRadius:9,border:2,padding:0,gap:10,imageFit:'cover'}}
  labels={arabic?{Close:'إغلاق',Previous:'الصورة السابقة',Next:'الصورة التالية',
   'Zoom in':'تكبير','Zoom out':'تصغير',Thumbnails:'الصور المصغرة',Lightbox:'صور العقار'}:undefined}
 />;
}
