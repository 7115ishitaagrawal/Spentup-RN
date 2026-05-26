import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

const COLORS = {
  terra: '#C4522A', terraDark: '#A03D1C', terraDeeper: '#7A2D12',
  gold: '#F5C842', cream: '#FFF5EE', cream2: '#FFE8D6', cream3: '#FFD4B8',
  ink: '#1A0A04', ink2: '#5C2D12', ink3: '#9A6040',
  red: '#FF3B30', white: '#FFFFFF',
};

const BASE_CATS = [
  {id:'food',ic:'🍽',nm:'Food',col:'#E8A020'},
  {id:'chai',ic:'☕',nm:'Chai',col:'#D4780A'},
  {id:'auto',ic:'🛺',nm:'Auto/Cab',col:'#C4522A'},
  {id:'metro',ic:'🚇',nm:'Metro',col:'#4A90D9'},
  {id:'canteen',ic:'🍱',nm:'Canteen',col:'#E8A020'},
  {id:'snacks',ic:'🍕',nm:'Snacks',col:'#E07020'},
  {id:'groceries',ic:'🛒',nm:'Groceries',col:'#50A860'},
  {id:'party',ic:'🎉',nm:'Going out',col:'#D060A0'},
  {id:'movies',ic:'🎬',nm:'OTT',col:'#8060D0'},
  {id:'recharge',ic:'📱',nm:'Recharge',col:'#30A0B0'},
  {id:'shopping',ic:'🛍',nm:'Shopping',col:'#E07020'},
  {id:'books',ic:'📚',nm:'Books',col:'#907050'},
  {id:'gym',ic:'💪',nm:'Gym',col:'#50A860'},
  {id:'supplements',ic:'🧪',nm:'Supplements',col:'#8060D0'},
  {id:'health',ic:'💊',nm:'Meds',col:'#D06060'},
  {id:'laundry',ic:'👕',nm:'Laundry',col:'#7090A0'},
  {id:'other',ic:'📦',nm:'Other',col:'#808080'},
];

const PREDS = [
  {h:[6,7,8,9],id:'auto',lb:'Morning commute?'},
  {h:[9,10,11],id:'chai',lb:'Morning chai?'},
  {h:[12,13,14],id:'canteen',lb:'Lunch time?'},
  {h:[15,16],id:'snacks',lb:'Evening snacks?'},
  {h:[17,18],id:'chai',lb:'Evening chai?'},
  {h:[18,19,20],id:'auto',lb:'Heading back?'},
  {h:[20,21,22],id:'food',lb:'Dinner time?'},
];

const STORAGE_KEY = 'spentup_v1';
const fmt = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');
const todayStr = () => new Date().toLocaleDateString('en-CA');
const gc = (id: string) => BASE_CATS.find(c => c.id === id) || BASE_CATS[BASE_CATS.length - 1];

type Expense = {id: number; cat: string; amt: number; note: string; date: string; time: string};
type Recurring = {id: number; icon: string; name: string; amt: number; cycle: string; due: number};
type AppState = {
  name: string; budget: number; cats: string[];
  exps: Expense[]; recs: Recurring[]; tutDone: boolean; step: number;
};

const defaultState: AppState = {
  name: '', budget: 6000, cats: [], exps: [], recs: [], tutDone: false, step: 0
};

export default function App() {
  const [S, setS] = useState<AppState>(defaultState);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState('home');
  const [showExp, setShowExp] = useState(false);
  const [showRec, setShowRec] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showTut, setShowTut] = useState(false);
  const [tutStep, setTutStep] = useState(0);
  const [selCat, setSelCat] = useState('food');
  const [eAmt, setEAmt] = useState('');
  const [eNote, setENote] = useState('');
  const [eDate, setEDate] = useState(todayStr());
  const [rName, setRName] = useState('');
  const [rAmt, setRAmt] = useState('');
  const [rCycle, setRCycle] = useState('monthly');
  const [newBudget, setNewBudget] = useState('');
  const [viewOffset, setViewOffset] = useState(0);
  const [pendingDel, setPendingDel] = useState<{id: number; type: string} | null>(null);
  const [obName, setObName] = useState('');
  const [obBudget, setObBudget] = useState(0);
  const [obCats, setObCats] = useState<string[]>([]);
  const [period, setPeriod] = useState('week');
  const toastAnim = useRef(new Animated.Value(0)).current;
  const [toastMsg, setToastMsg] = useState('');

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then(d => {
      if (d) setS(JSON.parse(d));
      setLoaded(true);
    });
  }, []);

  const save = (newS: AppState) => {
    setS(newS);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newS));
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    Animated.sequence([
      Animated.timing(toastAnim, {toValue: 1, duration: 250, useNativeDriver: true}),
      Animated.delay(2000),
      Animated.timing(toastAnim, {toValue: 0, duration: 250, useNativeDriver: true}),
    ]).start();
  };

  if (!loaded) return <View style={{flex:1, backgroundColor: COLORS.terra}} />;

  // ── ONBOARDING ──
  if (!S.name) {
    return (
      <SafeAreaView style={[styles.container, {backgroundColor: COLORS.terra}]}>
        <StatusBar barStyle="light-content" backgroundColor={COLORS.terra} />
        {S.step === 0 && (
          <View style={styles.obWrap}>
            <Text style={styles.obLogo}>spent<Text style={{color: COLORS.gold}}>up</Text></Text>
            <Text style={styles.obTag}>spend with intention</Text>
            <Text style={styles.obHead}>Build a habit.{'\n'}Save more.</Text>
            <Text style={styles.obBody}>One tap to log. Know exactly what you have left. Build the daily habit that actually changes how you spend money.</Text>
            <View style={{flex:1}} />
            <TouchableOpacity style={styles.goldBtn} onPress={() => save({...S, step: 1})}>
              <Text style={styles.goldBtnTxt}>Get started →</Text>
            </TouchableOpacity>
          </View>
        )}
        {S.step === 1 && (
          <View style={styles.obWrap}>
            <Text style={styles.obHead}>What's your name?</Text>
            <Text style={[styles.obBody, {marginBottom: 20}]}>We'll make this feel like yours.</Text>
            <View style={styles.nameBox}>
              <TextInput
                style={styles.nameInp}
                placeholder="Your first name..."
                placeholderTextColor="rgba(255,255,255,0.4)"
                value={obName}
                onChangeText={setObName}
                autoFocus
              />
            </View>
            <View style={{flex:1}} />
            <TouchableOpacity
              style={[styles.goldBtn, obName.trim().length < 2 && styles.btnDisabled]}
              disabled={obName.trim().length < 2}
              onPress={() => save({...S, name: obName.trim(), step: 2})}
            >
              <Text style={styles.goldBtnTxt}>Continue</Text>
            </TouchableOpacity>
          </View>
        )}
        {S.step === 2 && (
          <View style={styles.obWrap}>
            <Text style={styles.obHead}>Where does your money go?</Text>
            <Text style={[styles.obBody, {marginBottom: 8}]}>Pick your spending categories.</Text>
            <Text style={styles.obHint}>{obCats.length >= 3 ? `${obCats.length} selected` : `Pick ${3 - obCats.length} more`}</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.catGrid}>
                {BASE_CATS.map(c => (
                  <TouchableOpacity
                    key={c.id}
                    style={[styles.catTile, obCats.includes(c.id) && styles.catTileSel]}
                    onPress={() => {
                      setObCats(prev => prev.includes(c.id) ? prev.filter(x => x !== c.id) : [...prev, c.id]);
                    }}
                  >
                    <Text style={styles.catIc}>{c.ic}</Text>
                    <Text style={styles.catLb}>{c.nm}</Text>
                    <View style={[styles.catCk, obCats.includes(c.id) && styles.catCkSel]}>
                      {obCats.includes(c.id) && <Text style={{fontSize:9, color: COLORS.ink}}>✓</Text>}
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
            <TouchableOpacity
              style={[styles.goldBtn, {marginTop: 12}, obCats.length < 3 && styles.btnDisabled]}
              disabled={obCats.length < 3}
              onPress={() => save({...S, name: obName.trim(), cats: obCats, step: 3})}
            >
              <Text style={styles.goldBtnTxt}>Looks good</Text>
            </TouchableOpacity>
          </View>
        )}
        {S.step === 3 && (
          <View style={styles.obWrap}>
            <Text style={styles.obHead}>Monthly budget?</Text>
            <Text style={[styles.obBody, {marginBottom: 20}]}>Pocket money or stipend — whatever you work with.</Text>
            <View style={styles.budgetGrid}>
              {[{v:2000,l:'Tight month'},{v:4000,l:'Frugal'},{v:6000,l:'Hostelite'},{v:10000,l:'Comfortable'}].map(b => (
                <TouchableOpacity
                  key={b.v}
                  style={[styles.budgetTile, obBudget === b.v && styles.budgetTileSel]}
                  onPress={() => setObBudget(b.v)}
                >
                  <Text style={styles.budgetAmt}>{fmt(b.v)}</Text>
                  <Text style={styles.budgetLbl}>{b.l}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.customBox}>
              <Text style={styles.customSym}>₹</Text>
              <TextInput
                style={styles.customInp}
                placeholder="Custom amount"
                placeholderTextColor="rgba(255,255,255,0.4)"
                keyboardType="numeric"
                value={obBudget > 0 && ![2000,4000,6000,10000].includes(obBudget) ? String(obBudget) : ''}
                onChangeText={v => setObBudget(parseFloat(v) || 0)}
              />
            </View>
            <View style={{flex:1}} />
            <TouchableOpacity
              style={[styles.goldBtn, obBudget <= 0 && styles.btnDisabled]}
              disabled={obBudget <= 0}
              onPress={() => {
                const newS = {...S, name: obName.trim()||'friend', cats: obCats, budget: obBudget, step: 4, tutDone: false};
                save(newS);
                setShowTut(true);
              }}
            >
              <Text style={styles.goldBtnTxt}>Start tracking 🔥</Text>
            </TouchableOpacity>
          </View>
        )}
      </SafeAreaView>
    );
  }

  // ── MAIN APP ──
  const mExps = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return S.exps.filter(e => new Date(e.date) >= start);
  };

  const recMo = () => S.recs.reduce((sum, r) => {
    if (r.cycle === 'monthly') return sum + r.amt;
    if (r.cycle === 'quarterly') return sum + r.amt / 3;
    if (r.cycle === 'yearly') return sum + r.amt / 12;
    return sum;
  }, 0);

  const getViewDate = (offset: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d.toLocaleDateString('en-CA');
  };

  const getDayLabel = (offset: number) => {
    if (offset === 0) return 'Today';
    if (offset === -1) return 'Yesterday';
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d.toLocaleDateString('en-IN', {weekday: 'long'});
  };

  const streak = () => {
    if (!S.exps.length) return 0;
    const ds = [...new Set(S.exps.map(e => e.date))].sort().reverse();
    let n = 0;
    let cur = new Date();
    cur.setHours(0,0,0,0);
    for (const d of ds) {
      const dd = new Date(d + 'T12:00:00');
      dd.setHours(0,0,0,0);
      const diff = Math.round((cur.getTime() - dd.getTime()) / 864e5);
      if (diff <= 1) { n++; cur = dd; } else break;
    }
    return n;
  };

  const addExpense = () => {
    const amt = parseFloat(eAmt);
    if (!amt || amt <= 0) return;
    const now = new Date();
    const newExp: Expense = {
      id: Date.now(), cat: selCat, amt,
      note: eNote.trim() || gc(selCat).nm,
      date: eDate || todayStr(),
      time: now.toLocaleTimeString('en-IN', {hour:'2-digit', minute:'2-digit'})
    };
    save({...S, exps: [newExp, ...S.exps]});
    setShowExp(false);
    setEAmt(''); setENote(''); setEDate(todayStr());
    showToast(gc(selCat).ic + ' ' + fmt(amt) + ' added');
  };

  const addRecurring = () => {
    if (!rName.trim() || !parseFloat(rAmt)) return;
    const newRec: Recurring = {
      id: Date.now(), icon: '📦', name: rName.trim(),
      amt: parseFloat(rAmt), cycle: rCycle, due: 1
    };
    save({...S, recs: [...S.recs, newRec]});
    setShowRec(false);
    setRName(''); setRAmt('');
    showToast('📦 ' + rName + ' added');
  };

  const me = mExps();
  const spent = me.reduce((s, e) => s + e.amt, 0);
  const fixed = recMo();
  const spendable = S.budget - fixed - spent;
  const isOver = spendable < 0;
  const pct = Math.min(100, ((spent + fixed) / S.budget) * 100);
  const s = streak();
  const viewDate = getViewDate(viewOffset);
  const dayExps = S.exps.filter(e => e.date === viewDate);
  const h = new Date().getHours();
  const predChips = PREDS.filter(p => p.h.includes(h));

  return (
    <SafeAreaView style={[styles.container, {backgroundColor: COLORS.terra}]}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.terra} />

      {/* TUTORIAL */}
      <Modal visible={showTut} transparent animationType="fade">
        <View style={styles.tutOverlay}>
          <View style={styles.tutSheet}>
            <View style={styles.tutHandle} />
            {tutStep === 0 && <>
              <Text style={styles.tutIc}>🔥</Text>
              <Text style={styles.tutTitle}>Build the habit</Text>
              <Text style={styles.tutBody}>Spentup isn't just a tracker — it's a daily ritual. Log what you spend, watch your streak grow, and spend with intention.</Text>
            </>}
            {tutStep === 1 && <>
              <Text style={styles.tutIc}>⚡</Text>
              <Text style={styles.tutTitle}>One tap to log</Text>
              <Text style={styles.tutBody}>Tap the button, type the amount, pick a category. Swipe left to see past days.</Text>
            </>}
            {tutStep === 2 && <>
              <Text style={styles.tutIc}>📅</Text>
              <Text style={styles.tutTitle}>Set fixed costs once</Text>
              <Text style={styles.tutBody}>Add rent, mess fee, Netflix — anything recurring. Spentup deducts it automatically so your number is always honest.</Text>
            </>}
            <View style={styles.tutDots}>
              {[0,1,2].map(i => <View key={i} style={[styles.tutDot, tutStep === i && styles.tutDotOn]} />)}
            </View>
            <TouchableOpacity style={styles.tutBtn} onPress={() => {
              if (tutStep < 2) setTutStep(tutStep + 1);
              else { setShowTut(false); save({...S, tutDone: true}); }
            }}>
              <Text style={styles.tutBtnTxt}>{tutStep === 2 ? "Let's go 🔥" : 'Next'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => { setShowTut(false); save({...S, tutDone: true}); }}>
              <Text style={styles.tutSkip}>Skip</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* TOPBAR */}
      <View style={styles.topbar}>
        <Text style={styles.logo}>spent<Text style={{color: COLORS.gold}}>up</Text></Text>
        <View style={{flexDirection:'row', alignItems:'center', gap:10}}>
          <Text style={styles.hi}>Hey, <Text style={{color:'#fff', fontWeight:'600'}}>{S.name}</Text> 👋</Text>
          <TouchableOpacity onPress={() => { setNewBudget(String(S.budget)); setShowSettings(true); }}>
            <Text style={{fontSize:20}}>⚙️</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* TAB CONTENT */}
      {tab === 'home' && (
        <ScrollView style={{flex:1}} showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            <Text style={styles.spendLabel}>yours to spend</Text>
            <Text style={[styles.spendAmt, isOver && {color: COLORS.red}]}>
              {isOver ? fmt(Math.abs(Math.round(spendable))) + ' over' : fmt(Math.round(spendable))}
            </Text>
            <Text style={[styles.spendSub, isOver && {color: '#FF8070'}]}>
              {isOver ? "You've exceeded your budget" : `${fmt(Math.round(fixed))} fixed · ${fmt(Math.round(spent))} spent`}
            </Text>
            {isOver && (
              <View style={styles.overBanner}>
                <Text style={styles.overBannerTxt}>🚨 Over by {fmt(Math.abs(Math.round(spendable)))}</Text>
              </View>
            )}
            {/* Streak pill */}
            <View style={[styles.streakPill, s === 0 && styles.streakPillDead]}>
              <Text style={styles.streakFire}>🔥</Text>
              <Text style={[styles.streakTxt, s === 0 && {color: 'rgba(255,255,255,0.45)'}]}>
                {s === 0 ? 'Start your streak today' : s === 1 ? '1 day streak — keep going!' : `${s} day streak 🔥`}
              </Text>
            </View>
            {/* Progress bar */}
            <View style={styles.bbarWrap}>
              <View style={[styles.bbarFill, {width: `${pct}%` as any, backgroundColor: isOver ? COLORS.red : pct >= 70 ? '#FF9500' : COLORS.gold}]} />
            </View>
            {/* Buttons */}
            <View style={{flexDirection:'row', gap:10, marginBottom:10}}>
              <TouchableOpacity style={[styles.addMain, {flex:1}]} onPress={() => { setSelCat('food'); setEAmt(''); setENote(''); setEDate(todayStr()); setShowExp(true); }}>
                <Text style={styles.addMainTxt}>+ Log expense</Text>
              </TouchableOpacity>
            </View>
            {/* Prediction chips */}
            {predChips.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom:14}}>
                {predChips.map(p => (
                  <TouchableOpacity key={p.id} style={styles.chip} onPress={() => { setSelCat(p.id); setEAmt(''); setENote(''); setEDate(todayStr()); setShowExp(true); }}>
                    <Text style={styles.chipTxt}>{gc(p.id).ic} {p.lb}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </View>

          {/* Day navigation */}
          <View style={styles.dayNav}>
            <TouchableOpacity style={styles.dayNavBtn} onPress={() => setViewOffset(v => v - 1)}>
              <Text style={styles.dayNavBtnTxt}>‹</Text>
            </TouchableOpacity>
            <View style={{flex:1, alignItems:'center'}}>
              <Text style={styles.dayLabel}>{getDayLabel(viewOffset)}</Text>
              <Text style={styles.dayDate}>{new Date(viewDate + 'T12:00:00').toLocaleDateString('en-IN', {day:'numeric', month:'short', year:'numeric'})}</Text>
            </View>
            <TouchableOpacity style={[styles.dayNavBtn, viewOffset >= 0 && styles.dayNavBtnDisabled]} onPress={() => viewOffset < 0 && setViewOffset(v => v + 1)} disabled={viewOffset >= 0}>
              <Text style={styles.dayNavBtnTxt}>›</Text>
            </TouchableOpacity>
          </View>

          {/* Feed */}
          <View style={styles.feed}>
            {dayExps.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyIc}>✦</Text>
                <Text style={styles.emptyTxt}>{viewOffset === 0 ? 'Nothing logged yet today.\nTap the button to log.' : 'Nothing logged on this day.'}</Text>
              </View>
            ) : dayExps.map(e => (
              <View key={e.id} style={styles.ecard}>
                <View style={styles.ecardIc}><Text style={{fontSize:22}}>{gc(e.cat).ic}</Text></View>
                <View style={styles.ecardMid}>
                  <Text style={styles.ecardName} numberOfLines={1}>{e.note}</Text>
                  <Text style={styles.ecardMeta}>{gc(e.cat).nm} · {e.time}</Text>
                </View>
                <Text style={styles.ecardAmt}>{fmt(e.amt)}</Text>
                <TouchableOpacity style={styles.ecardDel} onPress={() => setPendingDel({id: e.id, type: 'exp'})}>
                  <Text style={{color: COLORS.ink3, opacity: 0.4}}>✕</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
          <View style={{height: 20}} />
        </ScrollView>
      )}

      {tab === 'rec' && (
        <ScrollView style={{flex:1}} showsVerticalScrollIndicator={false}>
          <View style={{padding:20}}>
            <Text style={styles.recLabel}>fixed this month</Text>
            <Text style={styles.recAmt}>{fmt(Math.round(fixed))}</Text>
            <Text style={styles.recSub}>{S.recs.length} items · auto-deducted</Text>
            {S.recs.length === 0 && (
              <View style={styles.recHelper}>
                <Text style={{fontSize:20}}>💡</Text>
                <View style={{flex:1}}>
                  <Text style={styles.recHelperTitle}>Add your recurring expenses here</Text>
                  <Text style={styles.recHelperBody}>Rent, mess fee, WiFi, Netflix, Spotify, gym — anything you pay every month.</Text>
                </View>
              </View>
            )}
            <TouchableOpacity style={styles.addRecBtn} onPress={() => { setRName(''); setRAmt(''); setRCycle('monthly'); setShowRec(true); }}>
              <Text style={styles.addRecBtnTxt}>+ Add recurring expense</Text>
            </TouchableOpacity>
            {S.recs.map(r => (
              <View key={r.id} style={styles.rcard}>
                <View style={styles.rcardIc}><Text style={{fontSize:22}}>{r.icon}</Text></View>
                <View style={styles.rcardMid}>
                  <Text style={styles.rcardName}>{r.name}</Text>
                  <View style={styles.rbadge}><Text style={styles.rbadgeTxt}>Due {r.due}th</Text></View>
                </View>
                <View style={{alignItems:'flex-end'}}>
                  <Text style={styles.rcardAmt}>{fmt(r.amt)}</Text>
                  <Text style={styles.rcardCycle}>/{r.cycle === 'monthly' ? 'mo' : r.cycle === 'quarterly' ? 'qtr' : 'yr'}</Text>
                </View>
                <TouchableOpacity style={styles.ecardDel} onPress={() => setPendingDel({id: r.id, type: 'rec'})}>
                  <Text style={{color: COLORS.ink3, opacity: 0.4}}>✕</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </ScrollView>
      )}

      {tab === 'ins' && (
        <ScrollView style={{flex:1}} showsVerticalScrollIndicator={false}>
          <View style={{padding:20}}>
            <Text style={styles.recLabel}>
              {period === 'week' ? 'This week' : period === 'month' ? new Date().toLocaleDateString('en-IN', {month:'long', year:'numeric'}) : String(new Date().getFullYear())}
            </Text>
            <Text style={styles.recAmt}>{fmt(Math.round(me.reduce((s,e)=>s+e.amt,0)))}</Text>
            <Text style={styles.recSub}>{me.length} expenses · {[...new Set(me.map(e=>e.date))].length || 0} days tracked</Text>
            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statVal}>{fmt(Math.round(me.reduce((s,e)=>s+e.amt,0) / (([...new Set(me.map(e=>e.date))].length)||1)))}</Text>
                <Text style={styles.statLab}>Daily avg</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statVal}>{fmt(Math.max(0, S.budget - fixed - me.reduce((s,e)=>s+e.amt,0)))}</Text>
                <Text style={styles.statLab}>Left</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statVal}>{s}d</Text>
                <Text style={styles.statLab}>Streak 🔥</Text>
              </View>
            </View>
            {/* Period toggle */}
            <View style={styles.periodToggle}>
              {['week','month','year'].map(p => (
                <TouchableOpacity key={p} style={[styles.periodBtn, period===p && styles.periodBtnOn]} onPress={() => setPeriod(p)}>
                  <Text style={[styles.periodBtnTxt, period===p && {color: COLORS.ink}]}>{p.charAt(0).toUpperCase()+p.slice(1)}</Text>
                </TouchableOpacity>
              ))}
            </View>
            {/* Category breakdown */}
            <Text style={[styles.recLabel, {marginTop:16, marginBottom:10}]}>By category</Text>
            {(() => {
              const map: Record<string,number> = {};
              me.forEach(e => map[e.cat] = (map[e.cat]||0) + e.amt);
              const total = me.reduce((s,e)=>s+e.amt,0);
              return Object.entries(map).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([id,val]) => {
                const c = gc(id);
                return (
                  <View key={id} style={styles.cbarRow}>
                    <Text style={styles.cbarIc}>{c.ic}</Text>
                    <Text style={styles.cbarNm}>{c.nm}</Text>
                    <View style={styles.cbarTrack}>
                      <View style={[styles.cbarFill, {width: `${(val/Math.max(...Object.values(map)))*100}%` as any, backgroundColor: c.col}]} />
                    </View>
                    <Text style={styles.cbarVal}>{fmt(val)}</Text>
                  </View>
                );
              });
            })()}
          </View>
        </ScrollView>
      )}

      {/* BOTTOM NAV */}
      <View style={styles.bnav}>
        {[{id:'home',ic:'🏠',lb:'Home'},{id:'rec',ic:'🔄',lb:'Recurring'},{id:'ins',ic:'📊',lb:'Insights'}].map(t => (
          <TouchableOpacity key={t.id} style={styles.nb} onPress={() => setTab(t.id)}>
            <Text style={styles.nbIc}>{t.ic}</Text>
            <Text style={[styles.nbLb, tab===t.id && {color: COLORS.gold}]}>{t.lb}</Text>
            {tab===t.id && <View style={styles.nbDot} />}
          </TouchableOpacity>
        ))}
      </View>

      {/* ADD EXPENSE MODAL */}
      <Modal visible={showExp} transparent animationType="slide">
        <TouchableOpacity style={styles.modalBg} activeOpacity={1} onPress={() => setShowExp(false)}>
          <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':'height'} style={{width:'100%'}}>
            <TouchableOpacity activeOpacity={1} onPress={e => e.stopPropagation()}>
              <View style={styles.sheet}>
                <View style={styles.sheetHandle} />
                <Text style={styles.sheetTitle}>Log expense</Text>
                <View style={styles.amtRow}>
                  <Text style={styles.amtSym}>₹</Text>
                  <TextInput style={styles.amtInp} placeholder="0" placeholderTextColor={COLORS.ink3} keyboardType="decimal-pad" value={eAmt} onChangeText={setEAmt} autoFocus />
                </View>
                <TextInput style={styles.noteInp} placeholder="What was this for? (optional)" placeholderTextColor={COLORS.ink3} value={eNote} onChangeText={setENote} />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom:10}}>
                  {BASE_CATS.map(c => (
                    <TouchableOpacity key={c.id} style={[styles.popCat, selCat===c.id && styles.popCatOn]} onPress={() => setSelCat(c.id)}>
                      <Text style={{fontSize:16}}>{c.ic}</Text>
                      <Text style={styles.popCatTxt}>{c.nm}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                <TouchableOpacity style={styles.sheetBtn} onPress={addExpense}>
                  <Text style={styles.sheetBtnTxt}>Log expense</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </KeyboardAvoidingView>
        </TouchableOpacity>
      </Modal>

      {/* ADD RECURRING MODAL */}
      <Modal visible={showRec} transparent animationType="slide">
        <TouchableOpacity style={styles.modalBg} activeOpacity={1} onPress={() => setShowRec(false)}>
          <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':'height'} style={{width:'100%'}}>
            <TouchableOpacity activeOpacity={1}>
              <View style={styles.sheet}>
                <View style={styles.sheetHandle} />
                <Text style={styles.sheetTitle}>New recurring</Text>
                <TextInput style={styles.noteInp} placeholder="Rent, Netflix, Gym..." placeholderTextColor={COLORS.ink3} value={rName} onChangeText={setRName} autoFocus />
                <View style={styles.amtRow}>
                  <Text style={styles.amtSym}>₹</Text>
                  <TextInput style={styles.amtInp} placeholder="0" placeholderTextColor={COLORS.ink3} keyboardType="decimal-pad" value={rAmt} onChangeText={setRAmt} />
                </View>
                <View style={{flexDirection:'row', gap:10, marginBottom:16}}>
                  {['monthly','quarterly','yearly'].map(c => (
                    <TouchableOpacity key={c} style={[styles.cycleBtn, rCycle===c && styles.cycleBtnOn]} onPress={() => setRCycle(c)}>
                      <Text style={[styles.cycleBtnTxt, rCycle===c && {color: COLORS.terra}]}>{c.charAt(0).toUpperCase()+c.slice(1)}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TouchableOpacity style={styles.sheetBtn} onPress={addRecurring}>
                  <Text style={styles.sheetBtnTxt}>Add recurring</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          </KeyboardAvoidingView>
        </TouchableOpacity>
      </Modal>

      {/* SETTINGS MODAL */}
      <Modal visible={showSettings} transparent animationType="slide">
        <TouchableOpacity style={styles.modalBg} activeOpacity={1} onPress={() => setShowSettings(false)}>
          <TouchableOpacity activeOpacity={1}>
            <View style={styles.sheet}>
              <View style={styles.sheetHandle} />
              <Text style={styles.sheetTitle}>Settings</Text>
              <Text style={styles.settingsLabel}>Monthly budget</Text>
              <View style={styles.amtRow}>
                <Text style={styles.amtSym}>₹</Text>
                <TextInput style={styles.amtInp} keyboardType="numeric" value={newBudget} onChangeText={setNewBudget} />
              </View>
              <TouchableOpacity style={styles.sheetBtn} onPress={() => {
                const v = parseFloat(newBudget);
                if (v > 0) { save({...S, budget: v}); setShowSettings(false); showToast('Budget updated to ' + fmt(v)); }
              }}>
                <Text style={styles.sheetBtnTxt}>Save budget</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.sheetBtn, {backgroundColor: COLORS.cream2, marginTop:10}]} onPress={() => {
                Alert.alert('Reset all data?', 'This cannot be undone.', [
                  {text:'Cancel', style:'cancel'},
                  {text:'Reset', style:'destructive', onPress: () => { save(defaultState); setShowSettings(false); }}
                ]);
              }}>
                <Text style={[styles.sheetBtnTxt, {color: COLORS.ink3}]}>Reset all data</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* CONFIRM DELETE */}
      <Modal visible={!!pendingDel} transparent animationType="fade">
        <View style={styles.confirmBg}>
          <View style={styles.confirmBox}>
            <Text style={{fontSize:36, marginBottom:12}}>🗑️</Text>
            <Text style={styles.confirmTitle}>Remove this?</Text>
            <Text style={styles.confirmBody}>This can't be undone.</Text>
            <View style={{flexDirection:'row', gap:10}}>
              <TouchableOpacity style={[styles.confirmBtn, {backgroundColor: COLORS.cream2}]} onPress={() => setPendingDel(null)}>
                <Text style={[styles.confirmBtnTxt, {color: COLORS.ink2}]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.confirmBtn, {backgroundColor: COLORS.red}]} onPress={() => {
                if (!pendingDel) return;
                if (pendingDel.type === 'exp') save({...S, exps: S.exps.filter(e => e.id !== pendingDel.id)});
                else save({...S, recs: S.recs.filter(r => r.id !== pendingDel.id)});
                setPendingDel(null);
                showToast('Removed');
              }}>
                <Text style={[styles.confirmBtnTxt, {color:'#fff'}]}>Remove</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* TOAST */}
      <Animated.View style={[styles.toast, {opacity: toastAnim, transform: [{translateY: toastAnim.interpolate({inputRange:[0,1], outputRange:[14,0]})}]}]}>
        <Text style={styles.toastTxt}>{toastMsg}</Text>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {flex:1},
  obWrap: {flex:1, padding:24, paddingTop:40},
  obLogo: {fontFamily:'serif', fontSize:30, fontStyle:'italic', color:'#fff', marginBottom:4},
  obTag: {fontSize:13, color:'rgba(255,255,255,0.55)', marginBottom:40},
  obHead: {fontSize:38, fontStyle:'italic', fontFamily:'serif', lineHeight:44, marginBottom:12, color:'#fff'},
  obBody: {fontSize:15, color:'rgba(255,255,255,0.72)', lineHeight:24, marginBottom:32},
  obHint: {fontSize:13, color:'rgba(255,255,255,0.5)', marginBottom:10},
  goldBtn: {backgroundColor: COLORS.gold, borderRadius:16, padding:18, alignItems:'center'},
  goldBtnTxt: {fontSize:17, fontWeight:'700', color: COLORS.ink},
  btnDisabled: {opacity:0.28},
  nameBox: {backgroundColor:'rgba(255,255,255,0.15)', borderRadius:16, padding:18, borderWidth:1.5, borderColor:'rgba(255,255,255,0.25)', marginBottom:'auto'},
  nameInp: {fontSize:22, fontStyle:'italic', color:'#fff'},
  catGrid: {flexDirection:'row', flexWrap:'wrap', gap:10, marginBottom:12},
  catTile: {width: (Dimensions.get('window').width - 68) / 3, backgroundColor:'rgba(255,255,255,0.12)', borderRadius:16, padding:12, alignItems:'center', borderWidth:1.5, borderColor:'rgba(255,255,255,0.15)'},
  catTileSel: {backgroundColor:'rgba(245,200,66,0.2)', borderColor: COLORS.gold},
  catIc: {fontSize:24, marginBottom:5},
  catLb: {fontSize:11, color:'rgba(255,255,255,0.8)', textAlign:'center'},
  catCk: {width:16, height:16, borderRadius:8, borderWidth:1.5, borderColor:'rgba(255,255,255,0.3)', marginTop:5, alignItems:'center', justifyContent:'center'},
  catCkSel: {backgroundColor: COLORS.gold, borderColor: COLORS.gold},
  budgetGrid: {flexDirection:'row', flexWrap:'wrap', gap:10, marginBottom:12},
  budgetTile: {width: (Dimensions.get('window').width - 58) / 2, backgroundColor:'rgba(255,255,255,0.12)', borderRadius:16, padding:16, borderWidth:1.5, borderColor:'rgba(255,255,255,0.15)'},
  budgetTileSel: {backgroundColor:'rgba(245,200,66,0.2)', borderColor: COLORS.gold},
  budgetAmt: {fontSize:20, fontWeight:'700', color:'#fff'},
  budgetLbl: {fontSize:12, color:'rgba(255,255,255,0.5)', marginTop:3},
  customBox: {flexDirection:'row', alignItems:'center', backgroundColor:'rgba(255,255,255,0.12)', borderRadius:16, padding:16, borderWidth:1.5, borderColor:'rgba(255,255,255,0.15)'},
  customSym: {fontSize:20, fontWeight:'700', color:'rgba(255,255,255,0.4)', marginRight:8},
  customInp: {fontSize:20, fontWeight:'700', color:'#fff', flex:1},
  topbar: {flexDirection:'row', alignItems:'center', justifyContent:'space-between', paddingHorizontal:20, paddingVertical:10},
  logo: {fontSize:24, fontStyle:'italic', fontFamily:'serif', color:'#fff'},
  hi: {fontSize:13, color:'rgba(255,255,255,0.6)'},
  hero: {padding:20, paddingBottom:0},
  spendLabel: {fontSize:12, color:'rgba(255,255,255,0.55)', textTransform:'uppercase', letterSpacing:1.5, fontWeight:'600', marginBottom:6},
  spendAmt: {fontSize:56, fontStyle:'italic', fontFamily:'serif', lineHeight:56, color:'#fff', marginBottom:3},
  spendSub: {fontSize:13, color:'rgba(255,255,255,0.55)', marginBottom:10},
  overBanner: {backgroundColor:'rgba(255,59,48,0.15)', borderRadius:14, padding:12, marginBottom:12, borderWidth:1, borderColor:'rgba(255,59,48,0.35)'},
  overBannerTxt: {fontSize:13, color:'#fff', fontWeight:'600'},
  streakPill: {flexDirection:'row', alignItems:'center', backgroundColor:'rgba(245,200,66,0.15)', borderRadius:20, paddingHorizontal:12, paddingVertical:6, marginBottom:14, alignSelf:'flex-start', borderWidth:1, borderColor:'rgba(245,200,66,0.3)'},
  streakPillDead: {backgroundColor:'rgba(255,255,255,0.08)', borderColor:'rgba(255,255,255,0.12)'},
  streakFire: {fontSize:16, marginRight:6},
  streakTxt: {fontSize:13, fontWeight:'600', color: COLORS.gold},
  bbarWrap: {height:4, backgroundColor:'rgba(0,0,0,0.2)', borderRadius:2, overflow:'hidden', marginBottom:18},
  bbarFill: {height:'100%', borderRadius:2},
  addMain: {backgroundColor: COLORS.gold, borderRadius:18, padding:17, alignItems:'center', justifyContent:'center', shadowColor:'#000', shadowOffset:{width:0,height:4}, shadowOpacity:0.2, shadowRadius:8, elevation:4},
  addMainTxt: {fontSize:17, fontWeight:'700', color: COLORS.ink},
  chip: {backgroundColor:'rgba(0,0,0,0.2)', borderRadius:20, paddingHorizontal:13, paddingVertical:8, marginRight:8, borderWidth:1, borderColor:'rgba(255,255,255,0.18)'},
  chipTxt: {fontSize:13, color:'rgba(255,255,255,0.9)', fontWeight:'500'},
  dayNav: {flexDirection:'row', alignItems:'center', paddingHorizontal:20, marginBottom:10},
  dayNavBtn: {backgroundColor:'rgba(255,255,255,0.12)', borderRadius:12, width:36, height:36, alignItems:'center', justifyContent:'center'},
  dayNavBtnDisabled: {opacity:0.2},
  dayNavBtnTxt: {fontSize:18, color:'#fff'},
  dayLabel: {fontSize:15, fontWeight:'700', color:'#fff'},
  dayDate: {fontSize:12, color:'rgba(255,255,255,0.5)', marginTop:2},
  feed: {paddingHorizontal:20, gap:8},
  empty: {alignItems:'center', padding:40},
  emptyIc: {fontSize:34, marginBottom:8},
  emptyTxt: {fontSize:14, color:'rgba(255,255,255,0.45)', textAlign:'center', lineHeight:22},
  ecard: {backgroundColor: COLORS.cream, borderRadius:18, padding:13, flexDirection:'row', alignItems:'center', gap:12, shadowColor:'rgba(100,30,10,0.13)', shadowOffset:{width:0,height:2}, shadowRadius:16, elevation:3},
  ecardIc: {width:42, height:42, borderRadius:13, backgroundColor: COLORS.cream2, alignItems:'center', justifyContent:'center'},
  ecardMid: {flex:1, minWidth:0},
  ecardName: {fontSize:15, fontWeight:'600', color: COLORS.ink},
  ecardMeta: {fontSize:12, color: COLORS.ink3, marginTop:2},
  ecardAmt: {fontSize:21, fontStyle:'italic', fontFamily:'serif', color: COLORS.ink},
  ecardDel: {padding:6},
  recLabel: {fontSize:12, color:'rgba(255,255,255,0.55)', textTransform:'uppercase', letterSpacing:1.5, fontWeight:'600', marginBottom:6},
  recAmt: {fontSize:48, fontStyle:'italic', fontFamily:'serif', color:'#fff', lineHeight:48, marginBottom:3},
  recSub: {fontSize:13, color:'rgba(255,255,255,0.55)', marginBottom:14},
  recHelper: {backgroundColor:'rgba(0,0,0,0.18)', borderRadius:16, padding:14, marginBottom:14, flexDirection:'row', gap:11, borderWidth:1, borderColor:'rgba(255,255,255,0.14)'},
  recHelperTitle: {fontSize:13, fontWeight:'600', color:'#fff', marginBottom:3},
  recHelperBody: {fontSize:13, color:'rgba(255,255,255,0.75)', lineHeight:20},
  addRecBtn: {borderRadius:16, padding:14, borderWidth:1.5, borderColor:'rgba(255,255,255,0.25)', borderStyle:'dashed', alignItems:'center', marginBottom:14},
  addRecBtnTxt: {fontSize:15, color:'rgba(255,255,255,0.65)', fontWeight:'500'},
  rcard: {backgroundColor: COLORS.cream, borderRadius:18, padding:13, flexDirection:'row', alignItems:'center', gap:12, marginBottom:8, elevation:3},
  rcardIc: {width:42, height:42, borderRadius:13, backgroundColor: COLORS.cream2, alignItems:'center', justifyContent:'center'},
  rcardMid: {flex:1},
  rcardName: {fontSize:15, fontWeight:'600', color: COLORS.ink},
  rbadge: {backgroundColor:'#E8F5E9', borderRadius:8, paddingHorizontal:8, paddingVertical:2, alignSelf:'flex-start', marginTop:3},
  rbadgeTxt: {fontSize:11, fontWeight:'600', color:'#1B5E20'},
  rcardAmt: {fontSize:20, fontStyle:'italic', fontFamily:'serif', color: COLORS.ink},
  rcardCycle: {fontSize:11, color: COLORS.ink3, marginTop:1},
  statsRow: {flexDirection:'row', gap:8, marginBottom:16},
  statCard: {flex:1, backgroundColor:'rgba(0,0,0,0.18)', borderRadius:16, padding:12},
  statVal: {fontSize:22, fontStyle:'italic', fontFamily:'serif', color:'#fff', marginBottom:3},
  statLab: {fontSize:11, color:'rgba(255,255,255,0.5)', fontWeight:'500'},
  periodToggle: {flexDirection:'row', backgroundColor:'rgba(0,0,0,0.2)', borderRadius:20, padding:3, gap:2, alignSelf:'flex-start'},
  periodBtn: {borderRadius:16, paddingHorizontal:12, paddingVertical:4},
  periodBtnOn: {backgroundColor: COLORS.gold},
  periodBtnTxt: {fontSize:12, fontWeight:'600', color:'rgba(255,255,255,0.5)'},
  cbarRow: {flexDirection:'row', alignItems:'center', gap:10, marginBottom:10},
  cbarIc: {fontSize:14, width:20, textAlign:'center'},
  cbarNm: {fontSize:13, color:'rgba(255,255,255,0.9)', width:76, fontWeight:'500'},
  cbarTrack: {flex:1, height:6, backgroundColor:'rgba(0,0,0,0.25)', borderRadius:3, overflow:'hidden'},
  cbarFill: {height:'100%', borderRadius:3},
  cbarVal: {fontSize:12, color:'rgba(255,255,255,0.55)', width:52, textAlign:'right'},
  bnav: {backgroundColor: COLORS.terraDark, borderTopWidth:1, borderTopColor:'rgba(255,255,255,0.1)', flexDirection:'row', paddingVertical:10, paddingBottom:20},
  nb: {flex:1, alignItems:'center', gap:3},
  nbIc: {fontSize:22},
  nbLb: {fontSize:10, fontWeight:'600', letterSpacing:0.5, color:'rgba(255,255,255,0.38)', textTransform:'uppercase'},
  nbDot: {width:4, height:4, borderRadius:2, backgroundColor: COLORS.gold},
  modalBg: {flex:1, backgroundColor:'rgba(0,0,0,0.55)', justifyContent:'flex-end'},
  sheet: {backgroundColor: COLORS.cream, borderTopLeftRadius:24, borderTopRightRadius:24, padding:20, paddingBottom:40},
  sheetHandle: {width:36, height:4, backgroundColor:'#D4B8A8', borderRadius:2, alignSelf:'center', marginBottom:16},
  sheetTitle: {fontSize:26, fontStyle:'italic', fontFamily:'serif', color: COLORS.ink, marginBottom:16},
  amtRow: {flexDirection:'row', alignItems:'center', backgroundColor: COLORS.cream2, borderRadius:16, padding:12, marginBottom:10},
  amtSym: {fontSize:36, fontStyle:'italic', fontFamily:'serif', color: COLORS.ink3, marginRight:4},
  amtInp: {fontSize:42, fontStyle:'italic', fontFamily:'serif', color: COLORS.ink, flex:1},
  noteInp: {borderBottomWidth:1.5, borderBottomColor: COLORS.cream3, paddingVertical:8, fontSize:15, color: COLORS.ink, marginBottom:10},
  popCat: {flexDirection:'row', alignItems:'center', gap:5, backgroundColor: COLORS.cream2, borderRadius:20, paddingHorizontal:12, paddingVertical:7, marginRight:7, borderWidth:2, borderColor:'transparent'},
  popCatOn: {backgroundColor:'#FFE0CC', borderColor: COLORS.terra},
  popCatTxt: {fontSize:13, color: COLORS.ink2, fontWeight:'500'},
  sheetBtn: {backgroundColor: COLORS.terra, borderRadius:16, padding:16, alignItems:'center'},
  sheetBtnTxt: {fontSize:17, fontWeight:'700', color:'#fff'},
  settingsLabel: {fontSize:12, fontWeight:'700', textTransform:'uppercase', letterSpacing:1, color: COLORS.ink3, marginBottom:10},
  cycleBtn: {flex:1, backgroundColor: COLORS.cream2, borderRadius:12, padding:12, alignItems:'center'},
  cycleBtnOn: {backgroundColor:'#FFE0CC'},
  cycleBtnTxt: {fontSize:14, fontWeight:'600', color: COLORS.ink2},
  confirmBg: {flex:1, backgroundColor:'rgba(0,0,0,0.65)', alignItems:'center', justifyContent:'center', padding:24},
  confirmBox: {backgroundColor: COLORS.cream, borderRadius:22, padding:24, width:'100%', maxWidth:320, alignItems:'center'},
  confirmTitle: {fontSize:22, fontStyle:'italic', fontFamily:'serif', color: COLORS.ink, marginBottom:8},
  confirmBody: {fontSize:14, color: COLORS.ink2, marginBottom:20},
  confirmBtn: {flex:1, borderRadius:14, padding:14, alignItems:'center'},
  confirmBtnTxt: {fontSize:15, fontWeight:'700'},
  tutOverlay: {flex:1, backgroundColor:'rgba(0,0,0,0.82)', justifyContent:'flex-end'},
  tutSheet: {backgroundColor: COLORS.cream, borderTopLeftRadius:28, borderTopRightRadius:28, padding:24, paddingBottom:40, alignItems:'center'},
  tutHandle: {width:36, height:4, backgroundColor:'#D4B8A8', borderRadius:2, marginBottom:16},
  tutIc: {fontSize:52, marginBottom:14},
  tutTitle: {fontSize:28, fontStyle:'italic', fontFamily:'serif', color: COLORS.ink, marginBottom:10, textAlign:'center'},
  tutBody: {fontSize:15, color: COLORS.ink2, lineHeight:24, marginBottom:26, textAlign:'center'},
  tutDots: {flexDirection:'row', gap:7, marginBottom:20},
  tutDot: {width:7, height:7, borderRadius:4, backgroundColor:'#D4B8A8'},
  tutDotOn: {width:22, backgroundColor: COLORS.terra},
  tutBtn: {backgroundColor: COLORS.terra, borderRadius:16, padding:17, alignItems:'center', width:'100%', marginBottom:10},
  tutBtnTxt: {fontSize:17, fontWeight:'700', color:'#fff'},
  tutSkip: {fontSize:14, color: COLORS.ink3, padding:8},
  toast: {position:'absolute', bottom:90, alignSelf:'center', backgroundColor: COLORS.terraDeeper, paddingHorizontal:20, paddingVertical:11, borderRadius:22, borderWidth:1, borderColor:'rgba(255,255,255,0.15)'},
  toastTxt: {fontSize:14, fontWeight:'600', color:'#fff'},
});
