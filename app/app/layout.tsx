import type { Metadata } from 'next';
import './globals.css';
export const metadata:Metadata={title:'DEAD DROP — Find the Ghost',description:'Follow private clues and compete to capture a fugitive in this browser game for 2–8 players.',icons:{icon:'/favicon.svg'}};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="en"><body>{children}</body></html>;}
