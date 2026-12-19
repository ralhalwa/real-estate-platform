'use client';
import {createContext,useContext} from 'react';

export type LocationNames={
 label:(name:string)=>string;
 englishName:(name:string)=>string;
 choices:string[];
};
export const LocationContext=createContext<LocationNames|null>(null);
export function useLocationNames(){
 const context=useContext(LocationContext);
 if(!context)throw new Error('Missing location provider');
 return context;
}
