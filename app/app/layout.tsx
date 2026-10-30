import type { Metadata } from 'next';
import './globals.css';
export const metadata:Metadata={title:'DEAD DROP — Find the Ghost',description:'A live multiplayer game of deduction and bluffing for 2–8 hunters.',icons:{icon:'/favicon.svg'}};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="en"><body>{children}</body></html>;}
