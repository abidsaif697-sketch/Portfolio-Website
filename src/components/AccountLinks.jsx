import { useState } from 'react';
import { LayoutDashboard, LogOut, User } from 'lucide-react';
import { isSignedIn, signOut } from '../admin/auth';

const style = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px', minHeight: '44px', padding: '0 14px',
  borderRadius: '100px', border: '1px solid color-mix(in srgb, var(--accent) 45%, transparent)', background: 'rgba(var(--bg-dark-rgb),0.6)',
  color: 'var(--accent)', fontFamily: 'var(--font-display)', fontSize: '12px', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap',
};

/** "Login", or "Dashboard" and "Log out" once signed in. Hidden inside the admin preview. */
export default function AccountLinks({ compact = false, onNavigate }) {
  const [signedIn, setSignedIn] = useState(isSignedIn);
  if (window.parent !== window) return null;

  if (!signedIn) {
    return <a href="#admin" aria-label="Login" style={style} onClick={onNavigate}><User size={15} />{!compact && 'Login'}</a>;
  }
  return (
    <>
      <a href="#admin" aria-label="Dashboard" style={style} onClick={onNavigate}><LayoutDashboard size={15} />{!compact && 'Dashboard'}</a>
      <button type="button" aria-label="Log out" title="Log out" style={style} onClick={() => { signOut(); setSignedIn(false); }}>
        <LogOut size={15} />{!compact && 'Log out'}
      </button>
    </>
  );
}
