import { useState } from 'react';
import { Lock } from 'lucide-react';
import { checkPassword, isSignedIn, signIn } from './auth';
import AdminApp from './AdminApp';
import { BASE } from '../data/siteState';

export default function AdminGate() {
  const [signedIn, setSignedIn] = useState(isSignedIn);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (signedIn) return <AdminApp />;

  const submit = async e => {
    e.preventDefault();
    if (await checkPassword(password)) {
      signIn();
      setSignedIn(true);
    } else {
      setError('Incorrect password.');
    }
  };

  return (
    <div className="adm loading" dir="ltr">
      <form className="modal-box" onSubmit={submit}>
        <header><h3><Lock size={15} /> Admin login</h3></header>
        <div className="field">
          <label htmlFor="admin-password">Password</label>
          <input id="admin-password" type="password" autoFocus required autoComplete="current-password"
            value={password} onChange={e => { setPassword(e.target.value); setError(''); }} />
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary">Log in</button>
        <a className="hint" href={BASE}>Back to the site</a>
      </form>
    </div>
  );
}
