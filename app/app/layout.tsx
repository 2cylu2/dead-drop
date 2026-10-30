import type { Metadata } from 'next';
import './globals.css';
export const metadata:Metadata={title:'DEAD DROP — Find the Ghost',description:'A multiplayer game of deduction, bluffing, and pursuit. Follow private clues and compete to capture the Ghost, a fugitive hiding in the city.',icons:{icon:'/favicon.svg'}};
export default function RootLayout({children}:Readonly<{children:React.ReactNode}>){return <html lang="en"><body>{children}</body></html>;}
