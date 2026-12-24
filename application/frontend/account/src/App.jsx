import { useEffect, useRef, useState } from 'react';
import * as api from './api.js';

export default function App() {
  const [signedIn, setSignedIn] = useState(false);
  const signOut = () => {
    api.signOut();
    setSignedIn(false);
  };
  return (
    <main>
      <header>
        <h1>My account</h1>
        <a href="/">Back to the store</a>
        {signedIn && <button onClick={signOut}>Sign out</button>}
      </header>
      {signedIn ? (
        <Wallet onExpired={signOut} />
      ) : (
        <SignIn onDone={() => setSignedIn(true)} />
      )}
    </main>
  );
}

function Problem({ error }) {
  if (!error) return null;
  return (
    <p role="alert">
      {error.message}
      {error.requestId && <small> Reference: {error.requestId}</small>}
    </p>
  );
}

function SignIn({ onDone }) {
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const isNew = event.nativeEvent.submitter?.value === 'register';
    const form = new FormData(event.currentTarget);
    const [email, password] = [form.get('email'), form.get('password')];
    setBusy(true);
    setError(null);
    try {
      if (isNew) await api.register(email, password);
      await api.signIn(email, password);
      onDone();
    } catch (problem) {
      setError(problem);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <label>
        Email
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label>
        Password, at least 12 characters
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          minLength="12"
          required
        />
      </label>
      <Problem error={error} />
      <button disabled={busy}>Sign in</button>
      <button disabled={busy} value="register" className="second">
        Create account
      </button>
    </form>
  );
}

function Wallet({ onExpired }) {
  const [wallet, setWallet] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  // Kept until the top-up succeeds, so trying again cannot add money twice
  const attempt = useRef(null);

  const show = (problem) =>
    problem.status === 401 ? onExpired() : setError(problem);

  useEffect(() => {
    api.getWallet().then(setWallet, show);
  }, []);

  async function add(event) {
    event.preventDefault();
    const amount = Number(new FormData(event.currentTarget).get('amount'));
    if (attempt.current?.amount !== amount) {
      attempt.current = { amount, key: crypto.randomUUID() };
    }
    setBusy(true);
    setError(null);
    try {
      await api.topUp(amount, attempt.current.key);
      attempt.current = null;
      setWallet(await api.getWallet());
    } catch (problem) {
      show(problem);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Problem error={error} />
      {wallet && (
        <>
          <p className="balance">
            Balance <strong>{wallet.balance}</strong>
          </p>
          <form onSubmit={add}>
            <label>
              Add practice money
              <input name="amount" type="number" min="1" max="10000" defaultValue="100" required />
            </label>
            <button disabled={busy}>Add</button>
          </form>
          <h2>Movements</h2>
          {wallet.movements.length === 0 && <p>Nothing yet.</p>}
          <table>
            <tbody>
              {wallet.movements.map((m) => (
                <tr key={m.id}>
                  <td>{new Date(m.created_at).toLocaleString()}</td>
                  <td>{m.kind}</td>
                  <td className="amount">{m.amount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </>
  );
}
