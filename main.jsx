import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient } from '@supabase/supabase-js';
import { LayoutDashboard, Wheat, ShoppingCart, Receipt, Wallet, FileText, Users, Settings, LogOut, Menu } from 'lucide-react';
import './style.css';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const supabase = SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY) : null;

const sections = [
  ['الرئيسية', LayoutDashboard], ['المبيعات', ShoppingCart], ['الإنتاج والدقيق', Wheat],
  ['المشتريات', Receipt], ['المصروفات', Wallet], ['الشيكات', FileText],
  ['التقارير', FileText], ['المستخدمون', Users], ['الإعدادات', Settings]
];

function App() {
  const [section, setSection] = useState('الرئيسية');
  const [role, setRole] = useState('owner');
  const [loggedIn, setLoggedIn] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [message, setMessage] = useState('');
  const [breadPrice, setBreadPrice] = useState('');
  const [breadQty, setBreadQty] = useState('');
  const [expense, setExpense] = useState('');
  const [flourBefore, setFlourBefore] = useState('');
  const [flourUsed, setFlourUsed] = useState('');
  const [saved, setSaved] = useState(false);

  async function ownerLogin(e) {
    e.preventDefault();
    if (!supabase) { setMessage('يلزم ربط قاعدة البيانات أولاً من ملف .env'); return; }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setMessage('تعذر تسجيل الدخول: ' + error.message);
    else { setRole('owner'); setLoggedIn(true); setMessage(''); }
  }

  async function workerLogin(e) {
    e.preventDefault();
    setMessage('تسجيل العامل برقم PIN يحتاج تفعيل وظيفة الدخول الآمن في الخادم قبل الاستخدام الفعلي.');
  }

  async function saveSale(e) {
    e.preventDefault();
    if (!supabase) { setMessage('قاعدة البيانات غير مربوطة بعد. أدخل إعدادات Supabase أولاً.'); return; }
    const { data: auth } = await supabase.auth.getUser();
    if (!auth?.user) { setMessage('يجب تسجيل دخول صاحب المخبز أولاً.'); return; }
    const { error } = await supabase.from('sales').insert({
      created_by: auth.user.id, quantity: Number(breadQty), unit_price: Number(breadPrice),
      sale_date: new Date().toISOString().slice(0,10)
    });
    if (error) setMessage('لم يتم الحفظ: ' + error.message);
    else { setSaved(true); setMessage('تم حفظ سجل المبيعات.'); }
  }

  if (!loggedIn) return <main className="login-wrap">
    <div className="brand"><div className="logo">🌾</div><h1>مخبز ودالعمدة</h1><p>نظام إدارة المخبز</p></div>
    <div className="panel">
      <div className="tabs"><button className={role==='owner'?'active':''} onClick={()=>{setRole('owner');setMessage('')}}>صاحب المخبز</button><button className={role==='worker'?'active':''} onClick={()=>{setRole('worker');setMessage('')}}>العامل</button></div>
      {role==='owner' ? <form onSubmit={ownerLogin}><label>البريد الإلكتروني</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="البريد الإلكتروني"/><label>كلمة المرور</label><input type="password" value={password} onChange={e=>setPassword(e.target.value)} required placeholder="كلمة المرور"/><button className="primary">دخول صاحب المخبز</button></form>
      : <form onSubmit={workerLogin}><label>رقم PIN المكوّن من 4 أرقام</label><input inputMode="numeric" maxLength="4" value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,'').slice(0,4))} placeholder="••••" required/><button className="primary" disabled={pin.length!==4}>دخول العامل</button></form>}
      {message && <p className="notice">{message}</p>}
      <small>نسخة تأسيسية — لا تستخدم للحسابات الفعلية قبل إكمال ربط قاعدة البيانات وتفعيل دخول العامل.</small>
    </div>
  </main>;

  const total = Number(breadQty || 0) * Number(breadPrice || 0);
  return <div className="app">
    <header><div><span className="logo small">🌾</span><strong>مخبز ودالعمدة</strong></div><button className="ghost" onClick={async()=>{await supabase?.auth.signOut();setLoggedIn(false)}}><LogOut size={18}/> خروج</button></header>
    <nav>{sections.map(([name,Icon])=><button key={name} className={section===name?'selected':''} onClick={()=>setSection(name)}><Icon size={18}/>{name}</button>)}</nav>
    <main className="content"><h2>{section}</h2>
      {section==='الرئيسية' && <><p className="muted">ملخص إدارة المخبز</p><div className="cards"><div><span>المبيعات المدخلة في هذه الجلسة</span><b>{total.toLocaleString('en-US')} ج.س</b></div><div><span>المصروفات المدخلة</span><b>{Number(expense||0).toLocaleString('en-US')} ج.س</b></div><div><span>الدقيق المتبقي (جوال)</span><b>{Math.max(0,Number(flourBefore||0)-Number(flourUsed||0))}</b></div><div><span>النتيجة الأولية</span><b>{(total-Number(expense||0)).toLocaleString('en-US')} ج.س</b></div></div></>}
      {section==='المبيعات' && <form className="panel" onSubmit={saveSale}><h3>تسجيل عملية بيع</h3><label>عدد الأرغفة</label><input type="number" min="0" value={breadQty} onChange={e=>setBreadQty(e.target.value)} required/><label>سعر الرغيف (يمكن تغييره لكل عملية)</label><input type="number" min="0" value={breadPrice} onChange={e=>setBreadPrice(e.target.value)} required/><h3>الإجمالي: {total.toLocaleString('en-US')} ج.س</h3><button className="primary">حفظ المبيعات</button></form>}
      {section==='المصروفات' && <div className="panel"><h3>إدخال المصروفات</h3><label>قيمة المصروف بالجنيه السوداني</label><input type="number" min="0" value={expense} onChange={e=>setExpense(e.target.value)}/><p className="muted">نموذج أولي؛ سيضاف تصنيف المصروف وحفظه في قاعدة البيانات في المرحلة التالية.</p></div>}
      {section==='الإنتاج والدقيق' && <div className="panel"><h3>حركة الدقيق</h3><label>رصيد الدقيق قبل الشغل (جوال)</label><input type="number" min="0" value={flourBefore} onChange={e=>setFlourBefore(e.target.value)}/><label>الدقيق المستخدم (جوال)</label><input type="number" min="0" value={flourUsed} onChange={e=>setFlourUsed(e.target.value)}/><h3>الرصيد المتبقي: {Math.max(0,Number(flourBefore||0)-Number(flourUsed||0))} جوال</h3></div>}
      {!['الرئيسية','المبيعات','المصروفات','الإنتاج والدقيق'].includes(section) && <div className="panel"><h3>{section}</h3><p className="muted">هذا القسم ضمن خطة التنفيذ وسيتم تفعيله وربطه بقاعدة البيانات في المرحلة التالية.</p></div>}
      {message && <p className="notice">{message}</p>}
    </main>
    <footer>مخبز ودالعمدة — نظام إدارة المخبز</footer>
  </div>;
}
createRoot(document.getElementById('root')).render(<App/>);