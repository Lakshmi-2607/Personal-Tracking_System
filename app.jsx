const { useEffect, useMemo, useRef, useState } = React;

const KEY = 'trackerHubDataReact';
const seed = {
  profile: { nickname: 'Friend', role: 'teacher' },
  plans: [], todos: [],
  targets: { week: '', month: '', year: '' },
  health: { water: 0, steps: 0, lastDate: new Date().toDateString() },
  finance: [], notes: '', reminders: []
};

function App() {
  const [data, setData] = useState(() => {
    try { return { ...seed, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
    catch { return seed; }
  });

  const [planDate, setPlanDate] = useState('');
  const [planText, setPlanText] = useState('');
  const [todoInput, setTodoInput] = useState('');
  const [financeType, setFinanceType] = useState('income');
  const [financeAmount, setFinanceAmount] = useState('');
  const [financeNote, setFinanceNote] = useState('');
  const [financeRange, setFinanceRange] = useState('month');
  const [aiInput, setAiInput] = useState('');
  const [chat, setChat] = useState([{ role: 'ai', text: 'Welcome! I am your React support assistant.' }]);
  const [calc, setCalc] = useState('');

  const videoRef = useRef(null);
  const mediaRef = useRef(null);
  const recRef = useRef(null);
  const [status, setStatus] = useState('');
  const [clips, setClips] = useState([]);

  useEffect(() => localStorage.setItem(KEY, JSON.stringify(data)), [data]);

  useEffect(() => {
    const today = new Date().toDateString();
    if (data.health.lastDate !== today) {
      setData((p) => ({ ...p, health: { water: 0, steps: 0, lastDate: today } }));
    }
  }, [data.health.lastDate]);

  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission();
    const t = setInterval(() => {
      const hhmm = new Date().toTimeString().slice(0, 5);
      data.reminders.forEach((r) => {
        if (r.time === hhmm && Notification.permission === 'granted') new Notification(`Reminder: ${r.text}`);
      });
    }, 30000);
    return () => clearInterval(t);
  }, [data.reminders]);

  const financeRows = useMemo(() => {
    const now = new Date();
    return data.finance.filter((f) => {
      const d = new Date(f.date);
      if (financeRange === 'day') return d.toDateString() === now.toDateString();
      if (financeRange === 'week') return ((now - d) / 86400000) <= 7 && ((now - d) / 86400000) >= 0;
      if (financeRange === 'month') return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      return d.getFullYear() === now.getFullYear();
    });
  }, [data.finance, financeRange]);

  const totals = useMemo(() => {
    const income = financeRows.filter((r) => r.type === 'income').reduce((a, b) => a + b.amount, 0);
    const expense = financeRows.filter((r) => r.type === 'expense').reduce((a, b) => a + b.amount, 0);
    return { income, expense, balance: income - expense };
  }, [financeRows]);

  const aiReply = (msg) => {
    const n = data.profile.nickname || 'Friend';
    if (/stress|sad|anxious/i.test(msg)) return `${n}, pause and breathe. Drink water and write 3 feelings.`;
    if (/money|expense/i.test(msg)) return `${n}, check month spending and set one budget limit.`;
    if (/communication|speak/i.test(msg)) return `${n}, record your 3-minute practice and note one improvement.`;
    return `${n}, keep going—small actions daily win.`;
  };

  const startCam = async () => {
    try {
      mediaRef.current = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      videoRef.current.srcObject = mediaRef.current;
      setStatus('Camera started.');
    } catch (e) { setStatus(`Camera unavailable: ${e.message}`); }
  };

  const startRec = () => {
    if (!mediaRef.current) return setStatus('Start camera first.');
    const chunks = [];
    recRef.current = new MediaRecorder(mediaRef.current);
    recRef.current.ondataavailable = (e) => chunks.push(e.data);
    recRef.current.onstop = () => {
      const url = URL.createObjectURL(new Blob(chunks, { type: 'video/webm' }));
      setClips((p) => [url, ...p]);
      setStatus('Recording saved.');
    };
    recRef.current.start();
    setStatus('Recording... auto-stop at 3 minutes.');
    setTimeout(() => recRef.current?.state === 'recording' && recRef.current.stop(), 180000);
  };

  const stopRec = () => recRef.current?.state === 'recording' && recRef.current.stop();

  return <>
    <header className="app-header"><h1>🌈 Personal Tracker Hub (React)</h1></header>
    <main className="grid">
      <section className="card"><h2>👤 Profile</h2>
        <input value={data.profile.nickname} onChange={(e) => setData((p) => ({ ...p, profile: { ...p.profile, nickname: e.target.value } }))} placeholder="Nickname" />
        <select value={data.profile.role} onChange={(e) => setData((p) => ({ ...p, profile: { ...p.profile, role: e.target.value } }))}>
          <option value="doctor">Doctor</option><option value="teacher">Teacher</option><option value="parent">Parent</option>
        </select>
      </section>

      <section className="card"><h2>📅 Planner</h2><div className="row">
        <input type="date" value={planDate} onChange={(e) => setPlanDate(e.target.value)} />
        <input value={planText} onChange={(e) => setPlanText(e.target.value)} placeholder="Meeting / call" />
        <button onClick={() => { if (!planDate || !planText.trim()) return; setData((p) => ({ ...p, plans: [...p.plans, { date: planDate, text: planText }] })); setPlanText(''); }}>Add</button>
      </div><ul>{data.plans.map((p, i) => <li key={i}>{p.date}: {p.text}</li>)}</ul></section>

      <section className="card"><h2>✅ To-do + Targets</h2><div className="row">
        <input value={todoInput} onChange={(e) => setTodoInput(e.target.value)} placeholder="Task" /><button onClick={() => { if (!todoInput.trim()) return; setData((p) => ({ ...p, todos: [...p.todos, { text: todoInput, done: false }] })); setTodoInput(''); }}>Add</button>
      </div>
      <ul>{data.todos.map((t, i) => <li key={i}><input type="checkbox" checked={t.done} onChange={(e) => setData((p) => ({ ...p, todos: p.todos.map((r, idx) => idx === i ? { ...r, done: e.target.checked } : r) }))} /> {t.text}</li>)}</ul>
      <input placeholder="Week target" value={data.targets.week} onChange={(e) => setData((p) => ({ ...p, targets: { ...p.targets, week: e.target.value } }))} />
      <input placeholder="Month target" value={data.targets.month} onChange={(e) => setData((p) => ({ ...p, targets: { ...p.targets, month: e.target.value } }))} />
      <input placeholder="Year target" value={data.targets.year} onChange={(e) => setData((p) => ({ ...p, targets: { ...p.targets, year: e.target.value } }))} />
      </section>

      <section className="card"><h2>💧 Health</h2><div className="row">
      <button onClick={() => setData((p) => ({ ...p, health: { ...p.health, water: p.health.water + 1 } }))}>+1 Water</button>
      <button onClick={() => setData((p) => ({ ...p, health: { ...p.health, steps: p.health.steps + 500 } }))}>+500 Steps</button>
      </div><p>{data.health.water} glasses, {data.health.steps} steps</p></section>

      <section className="card"><h2>🧮 Calculator</h2><input readOnly value={calc} />
      <div className="calc-grid">{['7','8','9','/','4','5','6','*','1','2','3','-','0','.','=','+','C'].map((k) =>
        <button key={k} onClick={() => {
          if (k === 'C') return setCalc('');
          if (k === '=') { try { return setCalc(String(Function(`"use strict";return (${calc || 0})`)())); } catch { return setCalc('Error'); } }
          setCalc((p) => p + k);
        }}>{k}</button>)}</div>
      </section>

      <section className="card"><h2>💰 Finance</h2><div className="row wrap">
      <select value={financeType} onChange={(e) => setFinanceType(e.target.value)}><option value="income">Income</option><option value="expense">Expense</option></select>
      <input type="number" value={financeAmount} onChange={(e) => setFinanceAmount(e.target.value)} placeholder="Amount" />
      <input value={financeNote} onChange={(e) => setFinanceNote(e.target.value)} placeholder="Note" />
      <button onClick={() => {
        const amount = Number(financeAmount); if (!amount) return;
        setData((p) => ({ ...p, finance: [...p.finance, { type: financeType, amount, note: financeNote || '-', date: new Date().toISOString().slice(0,10) }] }));
        setFinanceAmount(''); setFinanceNote('');
      }}>Add</button></div>
      <div className="row wrap"><select value={financeRange} onChange={(e) => setFinanceRange(e.target.value)}><option value="day">Day</option><option value="week">Week</option><option value="month">Month</option><option value="year">Year</option></select>
      <button onClick={() => {
        const rows = ['date,type,amount,note', ...data.finance.map((r) => `${r.date},${r.type},${r.amount},"${r.note.replaceAll('"', '""')}"`)];
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/csv' })); a.download = 'finance-report.csv'; a.click();
      }}>Export CSV</button></div>
      <p>{financeRange.toUpperCase()} → Income ₹{totals.income.toFixed(2)} | Expense ₹{totals.expense.toFixed(2)} | Balance ₹{totals.balance.toFixed(2)}</p>
      <ul>{financeRows.map((r, i) => <li key={i}>{r.date} • {r.type} • ₹{r.amount} • {r.note}</li>)}</ul>
      </section>

      <section className="card"><h2>📝 Notes</h2><textarea rows="6" value={data.notes} onChange={(e) => setData((p) => ({ ...p, notes: e.target.value }))} /></section>

      <section className="card"><h2>⏰ Reminders</h2>
      <ReminderForm onAdd={(item) => setData((p) => ({ ...p, reminders: [...p.reminders, item] }))} />
      <ul>{data.reminders.map((r, i) => <li key={i}>{r.time} — {r.text}</li>)}</ul></section>

      <section className="card ai-card"><h2>🤖 AI Support</h2><div className="chat-box">{chat.map((c, i) => <div className={`chat-line ${c.role}`} key={i}>{c.role === 'ai' ? 'AI' : 'You'}: {c.text}</div>)}</div>
      <div className="row wrap"><input value={aiInput} onChange={(e) => setAiInput(e.target.value)} placeholder="Share your feelings" /><button onClick={() => { if (!aiInput.trim()) return; setChat((p) => [...p, { role: 'user', text: aiInput }, { role: 'ai', text: aiReply(aiInput) }]); setAiInput(''); }}>Send</button></div></section>

      <section className="card"><h2>🎥 3-min communication</h2><video ref={videoRef} autoPlay muted playsInline />
      <div className="row wrap"><button onClick={startCam}>Start Camera</button><button onClick={startRec}>Start Recording</button><button onClick={stopRec}>Stop Recording</button></div>
      <p>{status}</p><div className="recordings">{clips.map((u) => <video key={u} src={u} controls />)}</div></section>
    </main>
  </>;
}

function ReminderForm({ onAdd }) {
  const [text, setText] = useState('');
  const [time, setTime] = useState('');
  return <div className="row wrap">
    <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Drink water / exercise" />
    <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
    <button onClick={() => { if (!text.trim() || !time) return; onAdd({ text: text.trim(), time }); setText(''); setTime(''); }}>Set</button>
  </div>;
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
