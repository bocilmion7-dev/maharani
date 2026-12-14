import './style.css';
export const metadata={title:'NOIR Karaoke',description:'Reservasi dan operasional karaoke'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="id"><body><a className="skip-link" href="#main-content">Lewati ke konten utama</a>{children}</body></html>}
