import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Bell, BookOpen, CalendarDays, ClipboardList, Download,
  LayoutDashboard, LogOut, Menu, Search, Settings, Users,
  X, ArrowRight, ShieldCheck, FileText, Plus, ChevronRight,
  MessageSquare
} from 'lucide-react';

import './style.css';
import { auth, db } from './firebase.js';

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from 'firebase/auth';

import {
  collection, getDocs, query, where,
  doc, getDoc, setDoc, serverTimestamp
} from 'firebase/firestore';

const nav = [
  ['Overview', LayoutDashboard],
  ['Notices', Bell],
  ['Assignments', ClipboardList],
  ['Timetables', CalendarDays],
  ['Notes & Documents', BookOpen],
  ['College Members', Users],
  ['Messages', MessageSquare]
];

function App() {
  const [page, setPage] = useState('Overview');
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [colleges, setColleges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [registerMode, setRegisterMode] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [queryText, setQueryText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [collegeId, setCollegeId] = useState('');
  const [role, setRole] = useState('Student');

  const [notices, setNotices] = useState([]);
  const [assignments, setAssignments] = useState([]);

  const [showAdd, setShowAdd] = useState(false);
  const [draft, setDraft] = useState('');

  const isStaff = ['Lecturer', 'CR', 'College Admin'].includes(
    profile?.role
  );

  useEffect(() => {
    async function loadColleges() {
      try {
        const snapshot = await getDocs(
          query(
            collection(db, 'colleges'),
            where('status', '==', 'active')
          )
        );

        const list = snapshot.docs.map(item => ({
          id: item.id,
          ...item.data()
        }));

        setColleges(list);
      } catch (err) {
        setError('Imeshindikana kupakia orodha ya vyuo. Tafadhali jaribu tena.');
      }
    }

    loadColleges();
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async currentUser => {
      setUser(currentUser);

      if (currentUser) {
        try {
          const userDoc = await getDoc(
            doc(db, 'users', currentUser.uid)
          );

          if (userDoc.exists()) {
            setProfile(userDoc.data());
          } else {
            setError('Akaunti haina taarifa kamili. Wasiliana na College Admin.');
            await signOut(auth);
            setProfile(null);
          }
        } catch (err) {
          setError('Imeshindikana kupata taarifa za akaunti.');
          setProfile(null);
        }
      } else {
        setProfile(null);
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  async function handleRegister(e) {
    e.preventDefault();
    setError('');

    if (!name.trim() || !email.trim() || !password || !collegeId) {
      setError('Jaza sehemu zote zinazohitajika.');
      return;
    }

    if (password.length < 6) {
      setError('Password lazima iwe na herufi au namba zisizopungua 6.');
      return;
    }

    const selectedCollege = colleges.find(c => c.id === collegeId);

    if (!selectedCollege) {
      setError('Chagua chuo sahihi.');
      return;
    }

    setBusy(true);

    try {
      const result = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      const accountStatus =
        role === 'Student' ? 'active' : 'pending';

      const userData = {
        uid: result.user.uid,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        collegeId: selectedCollege.id,
        collegeName: selectedCollege.name,
        role: role === 'Student' ? 'Student' : 'Pending',
        requestedRole: role,
        status: accountStatus,
        createdAt: serverTimestamp()
      };

      await setDoc(
        doc(db, 'users', result.user.uid),
        userData
      );

      setProfile(userData);

    } catch (err) {
      if (err.code === 'auth/email-already-in-use') {
        setError('Email hii tayari imesajiliwa.');
      } else if (err.code === 'auth/invalid-email') {
        setError('Email uliyoandika si sahihi.');
      } else if (err.code === 'auth/weak-password') {
        setError('Password ni dhaifu. Tumia angalau herufi 6.');
      } else {
        setError('Usajili umeshindwa: ' + err.message);
      }
    }

    setBusy(false);
  }

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    setBusy(true);

    try {
      await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );
    } catch (err) {
      setError('Email au password si sahihi, au akaunti haipatikani.');
    }

    setBusy(false);
  }

  async function handleLogout() {
    await signOut(auth);
    setEmail('');
    setPassword('');
    setName('');
    setCollegeId('');
    setRole('Student');
  }

  function addItem() {
    if (!draft.trim()) return;

    if (page === 'Notices') {
      setNotices([
        {
          title: draft,
          body: 'New notice published.',
          tag: 'General',
          date: 'Just now'
        },
        ...notices
      ]);
    } else {
      setAssignments([
        {
          title: draft,
          course: 'New course',
          due: 'To be announced',
          status: 'Not started'
        },
        ...assignments
      ]);
    }

    setDraft('');
    setShowAdd(false);
  }

  if (loading) {
    return <div className="overlay">
      <div className="login">
        <div className="brandmark">C</div>
        <h2>COLLIVERSITY</h2>
        <p>Loading your academic workspace...</p>
      </div>
    </div>;
  }

  if (!user || !profile) {
    return (
      <div className="overlay">
        <div className="login">
          <div className="loginbrand">
            <div className="brandmark">C</div>
            <b>COLLIVERSITY</b>
          </div>

          <div className="eyebrow">YOUR CAMPUS, CONNECTED</div>

          <h1>
            {registerMode ? 'Create your account' : 'Welcome back'}
          </h1>

          <p>
            {registerMode
              ? 'Join your college academic community.'
              : 'Sign in to access your academic workspace.'}
          </p>

          {error && (
            <p style={{ color: '#e05252', fontSize: 13 }}>
              {error}
            </p>
          )}

          <form onSubmit={registerMode ? handleRegister : handleLogin}>
            {registerMode && (
              <>
                <label>Full name</label>
                <input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Enter your full name"
                  required
                />

                <label>Select college</label>
                <select
                  value={collegeId}
                  onChange={e => setCollegeId(e.target.value)}
                  required
                >
                  <option value="">Choose your college</option>
                  {colleges.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name || c.collegeName || c.id}
                    </option>
                  ))}
                </select>

                <label>Account type</label>
                <select
                  value={role}
                  onChange={e => setRole(e.target.value)}
                >
                  <option>Student</option>
                  <option>Lecturer</option>
                  <option>CR</option>
                  <option>College Admin</option>
                </select>
              </>
            )}

            <label>Email address</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
            />

            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />

            <button className="primary full" type="submit" disabled={busy}>
              {busy ? 'Please wait...' : registerMode ? 'Create account' : 'Sign in'}
              <ArrowRight size={17}/>
            </button>
          </form>

          <p style={{ marginTop: 18 }}>
            {registerMode ? 'Already have an account?' : "Don't have an account?"}
            {' '}
            <button
              type="button"
              className="textbtn"
              onClick={() => {
                setRegisterMode(!registerMode);
                setError('');
              }}
            >
              {registerMode ? 'Sign in' : 'Create account'}
            </button>
          </p>

          <small className="disclaimer">
            COLLIVERSITY — Connecting campus communities.
          </small>
        </div>
      </div>
    );
  }

  const displayName = profile.name || 'Campus User';
  const displayRole = profile.role || 'Student';

  if (profile.status === 'pending') {
    return (
      <div className="overlay">
        <div className="login">
          <div className="brandmark">C</div>
          <h1>Account pending approval</h1>
          <p>
            Your request for {profile.requestedRole} access is awaiting
            approval from an authorized College Admin.
          </p>
          <button className="primary full" onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <aside className={`sidebar ${mobile ? 'show' : ''}`}>
        <div className="brand">
          <div className="brandmark">C</div>
          <div>
            <b>COLLIVERSITY</b>
            <small>COLLEGE • UNIVERSITY</small>
          </div>
          <button className="mobileclose" onClick={() => setMobile(false)}>
            <X/>
          </button>
        </div>

        <div className="workspace">
          <span className="tiny">WORKSPACE</span>
          <div className="college">
            <div className="collegeicon">⌂</div>
            <div>
              <b>{profile.collegeName}</b>
              <small>Academic portal</small>
            </div>
            <ChevronRight size={16}/>
          </div>
        </div>

        <div className="navlabel">MENU</div>

        <nav>
          {nav.map(([label, Icon]) => (
            <button
              key={label}
              className={page === label ? 'active' : ''}
              onClick={() => {
                setPage(label);
                setMobile(false);
              }}
            >
              <Icon size={18}/>
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebottom">
          <div className="help">
            <ShieldCheck size={18}/>
            <div>
              <b>Campus support</b>
              <small>Help is always nearby</small>
            </div>
          </div>

          <button className="settings" onClick={() => setPage('Settings')}>
            <Settings size={18}/> Settings
          </button>

          <button className="profile" onClick={handleLogout}>
            <div className="avatar">
              {displayName.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <b>{displayName}</b>
              <small>{displayRole}</small>
            </div>
            <LogOut size={17}/>
          </button>
        </div>
      </aside>

      <main className="main">
        <header>
          <button className="hamb" onClick={() => setMobile(!mobile)}>
            <Menu/>
          </button>

          <div className="crumb">
            Workspace <ChevronRight size={14}/> <b>{page}</b>
          </div>

          <div className="headright">
            <div className="search">
              <Search size={16}/>
              <input
                placeholder="Search anything..."
                value={queryText}
                onChange={e => setQueryText(e.target.value)}
              />
            </div>
            <button className="bell"><Bell size={19}/></button>
            <div className="avatar">
              {displayName.slice(0, 1).toUpperCase()}
            </div>
          </div>
        </header>

        {page === 'Overview' ? (
          <>
            <section className="welcome">
              <div>
                <div className="eyebrow">YOUR ACADEMIC SPACE</div>
                <h1>Welcome back, {displayName.split(' ')[0]} 👋</h1>
                <p>Everything happening in your college, all in one place.</p>
                <div className="welcome-actions">
                  <button className="primary" onClick={() => setPage('Assignments')}>
                    View assignments <ArrowRight size={16}/>
                  </button>
                  <button className="ghost" onClick={() => setPage('Notices')}>
                    Latest notices
                  </button>
                </div>
              </div>
              <img src="/campus-hero.jpg" alt="Campus"/>
            </section>

            <div className="sectionhead">
              <div>
                <h2>Your overview</h2>
                <p>Your academic workspace.</p>
              </div>
              <span className="datepill">COLLIVERSITY</span>
            </div>

            <div className="stats">
              <div className="stat">
                <div className="staticon blue"><Bell/></div>
                <div><small>Active notices</small><strong>{notices.length}</strong></div>
              </div>
              <div className="stat">
                <div className="staticon purple"><ClipboardList/></div>
                <div><small>Assignments</small><strong>{assignments.length}</strong></div>
              </div>
              <div className="stat">
                <div className="staticon green"><BookOpen/></div>
                <div><small>Study resources</small><strong>—</strong></div>
              </div>
              <div className="stat">
                <div className="staticon orange"><Users/></div>
                <div><small>My role</small><strong className="rolevalue">{displayRole}</strong></div>
              </div>
            </div>

            <section style={{ marginBottom: 28 }}>
              <div className="sectionhead">
                <div>
                  <h2>Main Services</h2>
                  <p>Access your college services.</p>
                </div>
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
                gap: 14
              }}>
                {[
                  ['Notices', Bell],
                  ['Assignments', ClipboardList],
                  ['Timetables', CalendarDays],
                  ['Notes & Documents', BookOpen],
                  ['College Members', Users],
                  ['Messages', MessageSquare]
                ].map(([label, Icon]) => (
                  <button
                    key={label}
                    onClick={() => setPage(label)}
                    style={{
                      background: '#fff',
                      border: '1px solid #e5eaf1',
                      borderRadius: 14,
                      padding: 20,
                      textAlign: 'left',
                      cursor: 'pointer',
                      color: '#172033'
                    }}
                  >
                    <Icon size={26} color="#2563eb"/>
                    <div style={{ fontWeight: 700, marginTop: 12 }}>
                      {label}
                    </div>
                  </button>
                ))}
              </div>
            </section>

            <div className="contentgrid">
              <section className="panel">
                <div className="panelhead">
                  <div><h3>Recent notices</h3><p>Updates from your college</p></div>
                  <button className="textbtn" onClick={() => setPage('Notices')}>View all</button>
                </div>
                {notices.length === 0 && <p>No notices available yet.</p>}
                {notices.slice(0, 2).map((n, i) => (
                  <article className="notice" key={i}>
                    <div className="noticeicon"><Bell size={17}/></div>
                    <div className="noticebody">
                      <b>{n.title}</b>
                      <p>{n.body}</p>
                    </div>
                  </article>
                ))}
              </section>

              <section className="panel">
                <div className="panelhead">
                  <div><h3>Upcoming assignments</h3><p>Academic deadlines</p></div>
                  <button className="textbtn" onClick={() => setPage('Assignments')}>View all</button>
                </div>
                {assignments.length === 0 && <p>No assignments available yet.</p>}
                {assignments.slice(0, 3).map((a, i) => (
                  <article className="assignment" key={i}>
                    <div className="fileicon"><FileText size={18}/></div>
                    <div className="assignmentbody">
                      <b>{a.title}</b>
                      <small>{a.course} · Due {a.due}</small>
                    </div>
                    <span className="status">{a.status}</span>
                  </article>
                ))}
              </section>
            </div>
          </>
        ) : (
          <section className="pagecontent">
            <div className="sectionhead">
              <div>
                <div className="eyebrow">COLLIVERSITY WORKSPACE</div>
                <h1>{page}</h1>
                <p>Your college academic information.</p>
              </div>

              {isStaff &&
                (page === 'Notices' || page === 'Assignments') && (
                  <button className="primary" onClick={() => setShowAdd(true)}>
                    <Plus size={17}/> Create
                  </button>
                )}
            </div>

            {showAdd && (
              <div className="addbox">
                <input
                  placeholder="Enter title"
                  value={draft}
                  onChange={e => setDraft(e.target.value)}
                />
                <button className="primary" onClick={addItem}>Add</button>
                <button className="ghost" onClick={() => setShowAdd(false)}>Cancel</button>
              </div>
            )}

            {page === 'Notices' && notices.map((n, i) => (
              <article className="wideitem" key={i}>
                <div className="noticeicon"><Bell/></div>
                <div className="noticebody">
                  <b>{n.title}</b>
                  <p>{n.body}</p>
                </div>
              </article>
            ))}

            {page === 'Assignments' && assignments.map((a, i) => (
              <article className="wideitem" key={i}>
                <div className="fileicon"><FileText/></div>
                <div className="noticebody">
                  <b>{a.title}</b>
                  <p>{a.course} · Due {a.due}</p>
                </div>
              </article>
            ))}

            {!['Notices', 'Assignments'].includes(page) && (
              <div className="empty">
                <div className="emptyicon"><Settings/></div>
                <h3>{page}</h3>
                <p>Information will appear here when published by your college.</p>
              </div>
            )}
          </section>
        )}

        <footer>
          © 2026 COLLIVERSITY
          <span>Connecting campus communities.</span>
        </footer>
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App/>);
