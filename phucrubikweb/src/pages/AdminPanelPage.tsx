import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ShieldAlert,
  Users,
  Package,
  Clock,
  Gift,
  Wallet,
  Building2,
  CheckSquare,
  BookOpen,
  Bell,
  FileText,
  BarChart3,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Unlock,
  Plus,
  Trash2,
  Copy,
  Edit3,
  RefreshCw,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useApp, UserAccountDoc, UserProfileDoc, ActiveMembershipDoc, WalletBalanceDoc } from '../context/AppContext';
import { MembershipPlanData, LearningLessonData } from '../data/curriculum3x3';
import {
  formatVietnamDateTime,
  formatVnd,
  getAuthoritativeNowMs,
  getDaysRemaining,
  getVietnamDateKey,
  getVietnamMonthKey,
} from '../lib/vietnamTime';
import { RevenueBarChart } from '../components/PerformanceChart';

type AdminTab =
  | 'dashboard'
  | 'users'
  | 'plans'
  | 'durations'
  | 'grant'
  | 'wallets'
  | 'bank'
  | 'transactions'
  | 'lessons'
  | 'notifications'
  | 'logs';

interface AdminPaymentReq {
  id: string;
  userId: string;
  username?: string;
  amount: number;
  transactionCode: string;
  transferContent: string;
  bankName?: string;
  accountNumber?: string;
  reviewedBy?: string;
  reviewNote?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt?: { toMillis?: () => number };
}

interface AdminTxRecord {
  id: string;
  userId: string;
  type: string;
  amount: number;
  balanceAfter: number;
  description: string;
  createdAt?: { toMillis?: () => number };
}

interface AdminLogDoc {
  id: string;
  adminUid: string;
  adminLabel: string;
  action: string;
  targetId?: string;
  details: string;
  createdAt?: { toMillis?: () => number };
}

export function AdminPanelPage() {
  const {
    firebaseUser,
    isFirebaseAdmin,
    giamdocToken,
    giamdocMustChangePw,
    setGiamdocSession,
    loginWithGoogle,
    plans,
    bankSettings,
    lessons,
    algorithms,
    refreshCatalog,
    seedDefaultFirestoreData,
    serverTimeNowMs,
  } = useApp();

  // GIAMDOC Auth State
  const [adminStatus, setAdminStatus] = useState<{ configured: boolean; username: string; mustChangePassword: boolean } | null>(null);
  const [loginUser, setLoginUser] = useState('GIAMDOC');
  const [loginPass, setLoginPass] = useState('');
  const [bootstrapPass, setBootstrapPass] = useState('');
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [authMsg, setAuthMsg] = useState('');
  const [authErr, setAuthErr] = useState('');

  // Active Admin Tab & Data
  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [revenueScope, setRevenueScope] = useState<'DAY' | 'WEEK' | 'MONTH'>('DAY');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  const [users, setUsers] = useState<UserAccountDoc[]>([]);
  const [profiles, setProfiles] = useState<UserProfileDoc[]>([]);
  const [memberships, setMemberships] = useState<ActiveMembershipDoc[]>([]);
  const [wallets, setWallets] = useState<WalletBalanceDoc[]>([]);
  const [paymentReqs, setPaymentReqs] = useState<AdminPaymentReq[]>([]);
  const [allTx, setAllTx] = useState<AdminTxRecord[]>([]);
  const [totalSolvesCount, setTotalSolvesCount] = useState(0);
  const [activeSessionsCount, setActiveSessionsCount] = useState(0);
  const [adminLogs, setAdminLogs] = useState<AdminLogDoc[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [txFilterStatus, setTxFilterStatus] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [txSearch, setTxSearch] = useState('');
  const [txNoteDrafts, setTxNoteDrafts] = useState<Record<string, string>>({});
  const [copiedBankAcc, setCopiedBankAcc] = useState(false);
  const [showQuickBankEdit, setShowQuickBankEdit] = useState(false);

  // Form states
  const [bankForm, setBankForm] = useState(bankSettings);
  const [grantUserId, setGrantUserId] = useState('');
  const [grantPlanId, setGrantPlanId] = useState('super_premium');
  const [grantDays, setGrantDays] = useState(30);
  const [grantReason, setGrantReason] = useState('');

  const [walletUserId, setWalletUserId] = useState('');
  const [walletOp, setWalletOp] = useState<'CREDIT' | 'DEBIT' | 'SET'>('CREDIT');
  const [walletAmount, setWalletAmount] = useState('100000');
  const [walletReason, setWalletReason] = useState('');

  const [newPlan, setNewPlan] = useState<Partial<MembershipPlanData>>({
    name: '',
    code: '',
    subtitle: '',
    priceVnd: 350000,
    durationDays: 30,
    tierLevel: 2,
    color: 'violet',
    icon: 'Star',
    benefits: ['Học CFOP nâng cao', 'Lưu lịch sử không giới hạn'],
  });
  const [editingPlan, setEditingPlan] = useState<MembershipPlanData | null>(null);

  const [notifAudience, setNotifAudience] = useState<'ALL' | 'USER' | 'EXPIRING' | 'EXPIRED' | 'PLAN'>('ALL');
  const [notifTargetUserId, setNotifTargetUserId] = useState('');
  const [notifTargetPlanId, setNotifTargetPlanId] = useState('pro');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMsg, setNotifMsg] = useState('');

  const [lessonForm, setLessonForm] = useState<Partial<LearningLessonData>>({
    id: '',
    level: 'CFOP',
    category: 'F2L',
    title: '',
    summary: '',
    explanation: '',
    formula: '',
    setupMoves: '',
    imageUrl: '',
    videoUrl: '',
    requiredTier: 2,
    orderIndex: 10,
  });

  useEffect(() => {
    setBankForm(bankSettings);
  }, [bankSettings]);

  useEffect(() => {
    fetch('/api/admin/status')
      .then((r) => r.json())
      .then((d) => {
        setAdminStatus(d);
        if (d?.username && typeof d.username === 'string') {
          setLoginUser(d.username);
        }
      })
      .catch(() => {});
  }, []);

  const hasPortalAccess = isFirebaseAdmin || (Boolean(giamdocToken) && !giamdocMustChangePw);

  const writeAdminLog = useCallback(
    async (action: string, details: string, targetId?: string) => {
      if (!isFirebaseAdmin) return;
      const id = `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await setDoc(doc(db, 'adminLogs', id), {
        id,
        adminUid: firebaseUser?.uid || 'GIAMDOC',
        adminLabel: giamdocToken ? 'GIAMDOC' : firebaseUser?.email || 'Admin',
        action,
        ...(targetId ? { targetId } : {}),
        details,
        createdAt: serverTimestamp(),
      });
    },
    [isFirebaseAdmin, firebaseUser, giamdocToken]
  );

  const loadAdminData = useCallback(async () => {
    if (!isFirebaseAdmin) return;
    setLoadingData(true);
    try {
      const [uSnap, pSnap, mSnap, wSnap, paySnap, txSnap, sessSnap, logSnap] = await Promise.all([
        getDocs(query(collection(db, 'users'), limit(200))),
        getDocs(query(collection(db, 'userProfiles'), limit(200))),
        getDocs(query(collection(db, 'memberships'), limit(200))),
        getDocs(query(collection(db, 'walletBalances'), limit(200))),
        getDocs(query(collection(db, 'paymentRequests'), limit(200))),
        getDocs(query(collection(db, 'walletTransactions'), limit(300))),
        getDocs(query(collection(db, 'timerSessions'), limit(200))),
        getDocs(query(collection(db, 'adminLogs'), orderBy('createdAt', 'desc'), limit(100))),
      ]);

      const uList = uSnap.docs.map((d) => d.data() as UserAccountDoc);
      const pList = pSnap.docs.map((d) => d.data() as UserProfileDoc);
      setUsers(uList);
      setProfiles(pList);
      setMemberships(mSnap.docs.map((d) => d.data() as ActiveMembershipDoc));
      setWallets(wSnap.docs.map((d) => d.data() as WalletBalanceDoc));

      const pReq = paySnap.docs.map((d) => d.data() as AdminPaymentReq);
      pReq.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      setPaymentReqs(pReq);

      const txList = txSnap.docs.map((d) => d.data() as AdminTxRecord);
      txList.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      setAllTx(txList);

      setTotalSolvesCount(pList.reduce((acc, p) => acc + (p.totalSolves || 0), 0));
      setActiveSessionsCount(sessSnap.size);
      setAdminLogs(logSnap.docs.map((d) => d.data() as AdminLogDoc));

      if (uList.length > 0 && !grantUserId) setGrantUserId(uList[0].uid);
      if (uList.length > 0 && !walletUserId) setWalletUserId(uList[0].uid);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin-dashboard');
    } finally {
      setLoadingData(false);
    }
  }, [isFirebaseAdmin, grantUserId, walletUserId]);

  useEffect(() => {
    if (isFirebaseAdmin) {
      void loadAdminData();
    }
  }, [isFirebaseAdmin, loadAdminData]);

  // GIAMDOC Auth Handlers
  const handleBootstrapGiamdoc = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr('');
    setAuthMsg('');
    try {
      const targetUser = adminStatus?.username || 'GIAMDOC';
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: targetUser, initialPassword: bootstrapPass, forceChangeOnFirstLogin: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Khởi tạo thất bại.');
      setGiamdocSession(data.token, data.mustChangePassword);
      setAdminStatus({ configured: true, username: targetUser, mustChangePassword: data.mustChangePassword });
      setOldPass(bootstrapPass);
      setAuthMsg(`Đã khởi tạo mật khẩu ${targetUser}. Vui lòng đổi sang mật khẩu mới ngay bên dưới.`);
    } catch (err: unknown) {
      setAuthErr(err instanceof Error ? err.message : 'Lỗi khởi tạo.');
    }
  };

  const handleLoginGiamdoc = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr('');
    setAuthMsg('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUser, password: loginPass }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Đăng nhập thất bại.');
      setGiamdocSession(data.token, data.mustChangePassword);
      if (data.mustChangePassword) {
        setOldPass(loginPass);
      }
    } catch (err: unknown) {
      setAuthErr(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
    }
  };

  const handleChangeGiamdocPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthErr('');
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${giamdocToken}`,
        },
        body: JSON.stringify({ currentPassword: oldPass, newPassword: newPass }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Đổi mật khẩu thất bại.');
      setGiamdocSession(giamdocToken, false);
      setOldPass('');
      setNewPass('');
      setAuthMsg('Đổi mật khẩu thành công! Bạn đã mở khóa Admin Panel.');
    } catch (err: unknown) {
      setAuthErr(err instanceof Error ? err.message : 'Lỗi đổi mật khẩu.');
    }
  };

  // Dashboard Derived KPIs
  const dashboardStats = useMemo(() => {
    const now = serverTimeNowMs;
    const sevenDaysAgo = now - 7 * 86400000;
    const newUsers = profiles.filter((p) => p.joinedAtMs >= sevenDaysAgo).length;
    const activeMembers = memberships.filter((m) => m.status === 'ACTIVE' && m.endDateMs > now).length;
    const expiredMembers = memberships.filter((m) => m.endDateMs <= now || m.status === 'EXPIRED').length;
    const totalRevenue = allTx
      .filter((t) => t.type === 'PURCHASE')
      .reduce((acc, t) => acc + (t.amount || 0), 0);
    const totalDeposited = wallets.reduce((acc, w) => acc + (w.totalDeposited || 0), 0);
    const pendingCount = paymentReqs.filter((p) => p.status === 'PENDING').length;

    // Revenue bars grouped by day/week/month in Vietnam time
    const map = new Map<string, number>();
    allTx
      .filter((t) => t.type === 'PURCHASE')
      .forEach((t) => {
        const ms = t.createdAt?.toMillis?.() || now;
        const key =
          revenueScope === 'MONTH'
            ? getVietnamMonthKey(ms)
            : revenueScope === 'WEEK'
            ? `W-${getVietnamDateKey(ms).slice(0, 7)}`
            : getVietnamDateKey(ms).slice(5);
        map.set(key, (map.get(key) || 0) + (t.amount || 0));
      });

    const bars = Array.from(map.entries())
      .slice(-8)
      .map(([label, amount]) => ({ label, amount }));

    return {
      totalUsers: users.length,
      newUsers,
      activeUsers: users.filter((u) => u.status === 'ACTIVE').length,
      activeMembers,
      expiredMembers,
      totalRevenue,
      totalDeposited,
      pendingCount,
      bars: bars.length > 0 ? bars : [{ label: getVietnamDateKey(now).slice(5), amount: 0 }],
    };
  }, [users, profiles, memberships, allTx, wallets, paymentReqs, serverTimeNowMs, revenueScope]);

  // Admin Operations
  const handleToggleLockUser = async (u: UserAccountDoc) => {
    if (!isFirebaseAdmin) return;
    const nextStatus = u.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
    try {
      await updateDoc(doc(db, 'users', u.uid), { status: nextStatus, updatedAt: serverTimestamp() });
      await writeAdminLog('TOGGLE_USER_STATUS', `${nextStatus} tài khoản ${u.username}`, u.uid);
      setFeedback({ type: 'ok', msg: `Đã chuyển trạng thái ${u.username} sang ${nextStatus}.` });
      void loadAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${u.uid}`);
    }
  };

  const handleApprovePayment = async (req: AdminPaymentReq, approve: boolean) => {
    if (!isFirebaseAdmin || req.status !== 'PENDING') return;
    try {
      const payRef = doc(db, 'paymentRequests', req.id);
      const freshPay = await getDoc(payRef);
      if (!freshPay.exists() || freshPay.data()?.status !== 'PENDING') {
        setFeedback({ type: 'err', msg: 'Giao dịch này đã được xử lý trước đó.' });
        return;
      }

      const walRef = doc(db, 'walletBalances', req.userId);
      const walSnap = await getDoc(walRef);
      const curWal = walSnap.exists()
        ? (walSnap.data() as WalletBalanceDoc)
        : { userId: req.userId, balance: 0, totalDeposited: 0, totalSpent: 0 };

      const batch = writeBatch(db);
      const customNote = (txNoteDrafts[req.id] || '').trim().slice(0, 240);
      const reviewerLabel = giamdocToken ? (adminStatus?.username || 'GIAMDOC') : firebaseUser?.email || 'Admin';

      if (approve) {
        const nextBalance = curWal.balance + req.amount;
        const nextDeposited = curWal.totalDeposited + req.amount;
        const txId = `dep_${req.id}`;
        const notifId = `notif_${Date.now()}`;
        const noteText = customNote || 'Đã xác nhận nhận tiền chuyển khoản.';

        batch.update(payRef, {
          status: 'APPROVED',
          reviewedBy: reviewerLabel,
          reviewNote: noteText,
          updatedAt: serverTimestamp(),
        });
        batch.set(
          walRef,
          {
            userId: req.userId,
            balance: nextBalance,
            totalDeposited: nextDeposited,
            totalSpent: curWal.totalSpent,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        batch.set(doc(db, 'walletTransactions', txId), {
          id: txId,
          userId: req.userId,
          type: 'DEPOSIT',
          amount: req.amount,
          balanceAfter: nextBalance,
          description: `Nạp tiền chuyển khoản (${req.transactionCode})`,
          referenceCode: req.transactionCode,
          adminId: firebaseUser?.uid || 'GIAMDOC',
          createdAt: serverTimestamp(),
        });
        batch.set(doc(db, 'notifications', notifId), {
          id: notifId,
          userId: req.userId,
          audience: 'USER',
          title: 'Nạp tiền thành công',
          message: `Yêu cầu nạp ${formatVnd(req.amount)} (Mã ${req.transactionCode}) đã được duyệt. Số dư ví hiện tại: ${formatVnd(nextBalance)}.`,
          type: 'SUCCESS',
          isRead: false,
          createdAt: serverTimestamp(),
        });
      } else {
        const rejectNote = customNote || 'Không khớp sao kê ngân hàng.';
        const notifId = `notif_${Date.now()}`;

        batch.update(payRef, {
          status: 'REJECTED',
          reviewedBy: reviewerLabel,
          reviewNote: rejectNote,
          updatedAt: serverTimestamp(),
        });
        batch.set(doc(db, 'notifications', notifId), {
          id: notifId,
          userId: req.userId,
          audience: 'USER',
          title: 'Yêu cầu nạp tiền bị từ chối',
          message: `Yêu cầu nạp ${formatVnd(req.amount)} (Mã ${req.transactionCode}) chưa được duyệt. Lý do: ${rejectNote}`,
          type: 'WARNING',
          isRead: false,
          createdAt: serverTimestamp(),
        });
      }

      await batch.commit();
      await writeAdminLog(
        approve ? 'APPROVE_PAYMENT' : 'REJECT_PAYMENT',
        `${approve ? 'Duyệt' : 'Từ chối'} giao dịch ${req.transactionCode} (${formatVnd(req.amount)})`,
        req.userId
      );
      setTxNoteDrafts((prev) => {
        const next = { ...prev };
        delete next[req.id];
        return next;
      });
      setFeedback({ type: 'ok', msg: `Đã ${approve ? 'duyệt' : 'từ chối'} giao dịch ${req.transactionCode}.` });
      void loadAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `paymentRequests/${req.id}`);
    }
  };

  const handleGrantFreeMembership = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFirebaseAdmin || !grantUserId || !grantReason.trim()) return;
    const plan = plans.find((p) => p.id === grantPlanId);
    if (!plan) return;
    try {
      const nowMs = getAuthoritativeNowMs();
      const endDateMs = nowMs + grantDays * 86400000;
      const adminName = giamdocToken ? 'GIAMDOC' : firebaseUser?.email || 'Admin';

      const batch = writeBatch(db);
      batch.set(doc(db, 'memberships', grantUserId), {
        id: grantUserId,
        userId: grantUserId,
        planId: plan.id,
        planCode: plan.code,
        planName: plan.name,
        tierLevel: plan.tierLevel,
        priceVnd: 0,
        startDateMs: nowMs,
        endDateMs,
        status: 'ACTIVE',
        grantedByAdmin: true,
        grantedByName: adminName,
        grantReason: grantReason.trim(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'userProfiles', grantUserId), {
        currentPlanId: plan.id,
        currentPlanName: plan.name,
        membershipEndMs: endDateMs,
        updatedAt: serverTimestamp(),
      });
      const notifId = `notif_grant_${Date.now()}`;
      batch.set(doc(db, 'notifications', notifId), {
        id: notifId,
        userId: grantUserId,
        audience: 'USER',
        title: `Bạn được cấp gói ${plan.name} miễn phí`,
        message: `Admin (${adminName}) đã kích hoạt gói ${plan.name} (${grantDays} ngày). Lý do: ${grantReason.trim()}`,
        type: 'SUCCESS',
        isRead: false,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
      await writeAdminLog('GRANT_FREE_MEMBERSHIP', `Cấp miễn phí gói ${plan.name} (${grantDays} ngày). Lý do: ${grantReason.trim()}`, grantUserId);
      setGrantReason('');
      setFeedback({ type: 'ok', msg: `Đã cấp miễn phí gói ${plan.name} (${grantDays} ngày) cho người dùng.` });
      void loadAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `memberships/${grantUserId}`);
    }
  };

  const handleAdjustDuration = async (m: ActiveMembershipDoc, deltaDays: number) => {
    if (!isFirebaseAdmin) return;
    const nextEnd = Math.max(getAuthoritativeNowMs(), m.endDateMs + deltaDays * 86400000);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'memberships', m.userId), {
        endDateMs: nextEnd,
        status: nextEnd > getAuthoritativeNowMs() ? 'ACTIVE' : 'EXPIRED',
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'userProfiles', m.userId), {
        membershipEndMs: nextEnd,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      await writeAdminLog('ADJUST_MEMBERSHIP_DURATION', `Điều chỉnh ${deltaDays > 0 ? '+' : ''}${deltaDays} ngày cho gói ${m.planName}`, m.userId);
      setFeedback({ type: 'ok', msg: 'Đã cập nhật thời hạn gói thành viên.' });
      void loadAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `memberships/${m.userId}`);
    }
  };

  const handleCancelMembership = async (m: ActiveMembershipDoc) => {
    if (!isFirebaseAdmin) return;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'memberships', m.userId), {
        status: 'CANCELLED',
        endDateMs: getAuthoritativeNowMs(),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'userProfiles', m.userId), {
        membershipEndMs: getAuthoritativeNowMs(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      await writeAdminLog('CANCEL_MEMBERSHIP', `Hủy gói ${m.planName}`, m.userId);
      setFeedback({ type: 'ok', msg: 'Đã hủy gói thành viên.' });
      void loadAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `memberships/${m.userId}`);
    }
  };

  const handleAdjustWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFirebaseAdmin || !walletUserId || !walletReason.trim()) return;
    const amt = Math.max(0, Math.round(Number(walletAmount) || 0));
    const wal = wallets.find((w) => w.userId === walletUserId) || {
      userId: walletUserId,
      balance: 0,
      totalDeposited: 0,
      totalSpent: 0,
    };
    const nextBalance =
      walletOp === 'CREDIT'
        ? wal.balance + amt
        : walletOp === 'DEBIT'
        ? Math.max(0, wal.balance - amt)
        : amt;
    const txType = walletOp === 'CREDIT' ? 'ADMIN_CREDIT' : walletOp === 'DEBIT' ? 'ADMIN_DEBIT' : 'ADMIN_ADJUST';
    const txId = `adj_${Date.now()}`;

    try {
      const batch = writeBatch(db);
      batch.set(
        doc(db, 'walletBalances', walletUserId),
        {
          userId: walletUserId,
          balance: nextBalance,
          totalDeposited: walletOp === 'CREDIT' ? wal.totalDeposited + amt : wal.totalDeposited,
          totalSpent: wal.totalSpent,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      batch.set(doc(db, 'walletTransactions', txId), {
        id: txId,
        userId: walletUserId,
        type: txType,
        amount: amt,
        balanceAfter: nextBalance,
        description: `Admin điều chỉnh: ${walletReason.trim()}`,
        adminId: firebaseUser?.uid || 'GIAMDOC',
        createdAt: serverTimestamp(),
      });
      await batch.commit();
      await writeAdminLog('ADJUST_WALLET', `${txType} ${formatVnd(amt)} (Số dư mới: ${formatVnd(nextBalance)}). Lý do: ${walletReason.trim()}`, walletUserId);
      setWalletReason('');
      setFeedback({ type: 'ok', msg: `Đã cập nhật số dư ví thành ${formatVnd(nextBalance)}.` });
      void loadAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `walletBalances/${walletUserId}`);
    }
  };

  const handleSaveBankSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFirebaseAdmin) return;
    try {
      await setDoc(doc(db, 'bankSettings', 'default'), {
        ...bankForm,
        id: 'default',
        updatedAt: serverTimestamp(),
      });
      await writeAdminLog('UPDATE_BANK_SETTINGS', `Cập nhật ngân hàng ${bankForm.bankName} - ${bankForm.accountNumber}`);
      await refreshCatalog();
      setShowQuickBankEdit(false);
      setFeedback({ type: 'ok', msg: 'Đã cập nhật thông tin ngân hàng theo thời gian thực!' });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'bankSettings/default');
    }
  };

  const handleSavePlan = async (plan: MembershipPlanData) => {
    if (!isFirebaseAdmin) return;
    try {
      await setDoc(doc(db, 'membershipPlans', plan.id), { ...plan, updatedAt: serverTimestamp() });
      await writeAdminLog('UPDATE_MEMBERSHIP_PLAN', `Cập nhật gói ${plan.name} (${formatVnd(plan.priceVnd)} / ${plan.durationDays} ngày)`, plan.id);
      setEditingPlan(null);
      await refreshCatalog();
      setFeedback({ type: 'ok', msg: `Đã lưu gói ${plan.name}.` });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `membershipPlans/${plan.id}`);
    }
  };

  const handleCreateCustomPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFirebaseAdmin || !newPlan.name?.trim()) return;
    const id = `plan_${Date.now()}`;
    const plan: MembershipPlanData = {
      id,
      code: (newPlan.code || newPlan.name).toUpperCase().replace(/[^A-Z0-9_]/g, '_'),
      name: newPlan.name.trim(),
      subtitle: newPlan.subtitle || 'Gói thành viên tùy chỉnh',
      priceVnd: Number(newPlan.priceVnd) || 200000,
      durationDays: Number(newPlan.durationDays) || 30,
      tierLevel: Number(newPlan.tierLevel) || 2,
      color: newPlan.color || 'violet',
      icon: newPlan.icon || 'Star',
      benefits: newPlan.benefits || ['Quyền lợi đầy đủ'],
      isActive: true,
      isDefault: false,
    };
    await handleSavePlan(plan);
    setNewPlan({ ...newPlan, name: '', code: '', subtitle: '' });
  };

  const handleDeletePlan = async (planId: string) => {
    if (!isFirebaseAdmin) return;
    try {
      await deleteDoc(doc(db, 'membershipPlans', planId));
      await writeAdminLog('DELETE_MEMBERSHIP_PLAN', `Xóa gói ${planId}`, planId);
      await refreshCatalog();
      setFeedback({ type: 'ok', msg: 'Đã xóa gói thành viên.' });
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `membershipPlans/${planId}`);
    }
  };

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFirebaseAdmin || !notifTitle.trim() || !notifMsg.trim()) return;
    const now = serverTimeNowMs;
    const targetUids: string[] = [];

    if (notifAudience === 'ALL') {
      users.forEach((u) => targetUids.push(u.uid));
    } else if (notifAudience === 'USER' && notifTargetUserId) {
      targetUids.push(notifTargetUserId);
    } else if (notifAudience === 'EXPIRING') {
      memberships
        .filter((m) => m.status === 'ACTIVE' && m.endDateMs > now && m.endDateMs - now <= 5 * 86400000)
        .forEach((m) => targetUids.push(m.userId));
    } else if (notifAudience === 'EXPIRED') {
      memberships.filter((m) => m.endDateMs <= now || m.status === 'EXPIRED').forEach((m) => targetUids.push(m.userId));
    } else if (notifAudience === 'PLAN') {
      memberships.filter((m) => m.planId === notifTargetPlanId).forEach((m) => targetUids.push(m.userId));
    }

    try {
      const batch = writeBatch(db);
      const list = targetUids.length > 0 ? targetUids : ['ALL'];
      list.slice(0, 50).forEach((uid, i) => {
        const nid = `notif_${Date.now()}_${i}`;
        batch.set(doc(db, 'notifications', nid), {
          id: nid,
          userId: uid,
          audience: notifAudience,
          ...(notifAudience === 'PLAN' ? { targetPlanId: notifTargetPlanId } : {}),
          title: notifTitle.trim(),
          message: notifMsg.trim(),
          type: 'INFO',
          isRead: false,
          createdAt: serverTimestamp(),
        });
      });
      await batch.commit();
      await writeAdminLog('SEND_NOTIFICATION', `Gửi thông báo "${notifTitle.trim()}" tới ${list.length} người nhận (${notifAudience})`);
      setNotifTitle('');
      setNotifMsg('');
      setFeedback({ type: 'ok', msg: `Đã gửi thông báo tới ${list.length} người nhận.` });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'notifications');
    }
  };

  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFirebaseAdmin || !lessonForm.title?.trim() || !lessonForm.explanation?.trim()) return;
    const id = lessonForm.id?.trim() || `lesson_${Date.now()}`;
    const level = lessonForm.level || 'CFOP';
    const courseId = level === 'BEGINNER' ? 'course_beginner' : level === 'CFOP' ? 'course_cfop' : 'course_advanced';
    try {
      await setDoc(doc(db, 'learningLessons', id), {
        id,
        courseId,
        level,
        category: lessonForm.category || 'CFOP',
        orderIndex: Number(lessonForm.orderIndex) || 10,
        title: lessonForm.title.trim(),
        summary: lessonForm.summary || lessonForm.title.trim(),
        explanation: lessonForm.explanation.trim(),
        formula: lessonForm.formula || '',
        setupMoves: lessonForm.setupMoves || '',
        imageUrl: lessonForm.imageUrl || '',
        videoUrl: lessonForm.videoUrl || '',
        requiredTier: Number(lessonForm.requiredTier) || 0,
        isPublished: true,
        updatedAt: serverTimestamp(),
      });
      await writeAdminLog('UPSERT_LESSON', `Lưu bài học ${lessonForm.title.trim()}`, id);
      await refreshCatalog();
      setLessonForm({ ...lessonForm, id: '', title: '', summary: '', explanation: '', formula: '' });
      setFeedback({ type: 'ok', msg: 'Đã lưu bài học 3x3 lên Firestore.' });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `learningLessons/${id}`);
    }
  };

  // ==================== AUTH GATE (/admin) ====================
  if (!hasPortalAccess) {
    return (
      <div className="max-w-lg mx-auto py-14 px-4 space-y-6">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs p-7 space-y-6">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-violet-600">Khu vực quản trị hệ thống</div>
            <h1 className="font-display text-2xl font-bold text-slate-900 flex items-center gap-2">
              <ShieldAlert className="w-6 h-6 text-violet-600" />
              Admin Panel — PHUCRUBIKWEB
            </h1>
            <p className="text-xs text-slate-600">
              Bảo mật 2 lớp: Xác thực máy chủ cho tài khoản GIAMDOC (bắt buộc đổi mật khẩu lần đầu) hoặc tài khoản Google Admin được cấp quyền.
            </p>
          </div>

          {authErr && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              {authErr}
            </div>
          )}
          {authMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">
              {authMsg}
            </div>
          )}

          {/* Mandatory First-Login Password Change */}
          {giamdocToken && giamdocMustChangePw ? (
            <form onSubmit={(e) => void handleChangeGiamdocPassword(e)} className="space-y-4">
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                Lần đăng nhập đầu tiên bắt buộc phải đổi mật khẩu mới cho tài khoản GIAMDOC.
              </div>
              <input
                type="password"
                required
                value={oldPass}
                onChange={(e) => setOldPass(e.target.value)}
                placeholder="Mật khẩu khởi tạo hiện tại"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-sm text-slate-900 placeholder:text-slate-400"
              />
              <input
                type="password"
                required
                minLength={8}
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="Mật khẩu mới (tối thiểu 8 ký tự)"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-sm text-slate-900 placeholder:text-slate-400"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-sm font-semibold text-white whitespace-nowrap cursor-pointer transition-colors"
              >
                Đổi mật khẩu & Vào Admin Panel
              </button>
            </form>
          ) : adminStatus && !adminStatus.configured ? (
            <form onSubmit={(e) => void handleBootstrapGiamdoc(e)} className="space-y-4">
              <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-800">
                Thiết lập mật khẩu khởi tạo lần đầu trên máy chủ cho tài khoản <strong>GIAMDOC</strong> (có thể dùng mật khẩu khởi tạo do quản trị viên quy định và đổi ngay sau đó).
              </div>
              <input
                type="password"
                required
                minLength={8}
                value={bootstrapPass}
                onChange={(e) => setBootstrapPass(e.target.value)}
                placeholder="Nhập mật khẩu khởi tạo cho GIAMDOC"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-sm text-slate-900 placeholder:text-slate-400"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-sm font-semibold text-white whitespace-nowrap cursor-pointer transition-colors"
              >
                Khởi tạo tài khoản GIAMDOC
              </button>
            </form>
          ) : (
            <form onSubmit={(e) => void handleLoginGiamdoc(e)} className="space-y-3.5">
              <input
                type="text"
                required
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                placeholder={`Tên tài khoản (${adminStatus?.username || 'GIAMDOC'})`}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-sm font-mono text-slate-900 placeholder:text-slate-400"
              />
              <input
                type="password"
                required
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                placeholder="Mật khẩu quản trị"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-sm text-slate-900 placeholder:text-slate-400"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-sm font-semibold text-white whitespace-nowrap cursor-pointer transition-colors"
              >
                Đăng nhập Quản trị ({adminStatus?.username || 'GIAMDOC'})
              </button>
            </form>
          )}

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-200" />
            <span className="shrink mx-3 text-xs text-slate-500">hoặc xác thực Firebase Admin</span>
            <div className="flex-grow border-t border-slate-200" />
          </div>

          <button
            type="button"
            onClick={() => void loginWithGoogle()}
            className="w-full py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-violet-300 text-xs font-semibold text-slate-700 whitespace-nowrap cursor-pointer transition-colors"
          >
            Đăng nhập bằng Google Admin (Firebase Security Rules)
          </button>
        </div>
      </div>
    );
  }

  const filteredUsers = users.filter((u) => {
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return (
      u.username.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.displayName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Quản trị hệ thống PHUCRUBIKWEB
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            Phiên quản trị: {giamdocToken ? 'GIAMDOC' : firebaseUser?.email} · Múi giờ Việt Nam (UTC+7)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isFirebaseAdmin && (
            <button
              onClick={() => void loginWithGoogle()}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
            >
              Liên kết Google Admin để ghi Firestore
            </button>
          )}
          {isFirebaseAdmin && (
            <button
              onClick={() => void seedDefaultFirestoreData().then(() => void loadAdminData())}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-violet-300 text-xs font-semibold text-slate-700 whitespace-nowrap cursor-pointer shadow-xs transition-colors"
            >
              Đồng bộ dữ liệu mặc định (4 gói + Bài học)
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border p-3.5 text-xs flex items-center gap-2 ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          {feedback.type === 'ok' ? <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />}
          <span>{feedback.msg}</span>
        </div>
      )}

      {/* Admin Sidebar + Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-3 rounded-2xl border border-slate-200 bg-white shadow-xs p-3 space-y-1">
          {[
            { id: 'dashboard' as const, label: 'Dashboard tổng quan', icon: BarChart3 },
            { id: 'transactions' as const, label: `Thông tin CK & Duyệt nạp (${dashboardStats.pendingCount})`, icon: CheckSquare },
            { id: 'users' as const, label: 'Quản lý người dùng', icon: Users },
            { id: 'plans' as const, label: 'Quản lý gói thành viên', icon: Package },
            { id: 'durations' as const, label: 'Quản lý thời hạn gói', icon: Clock },
            { id: 'grant' as const, label: 'Cấp gói miễn phí', icon: Gift },
            { id: 'wallets' as const, label: 'Quản lý tiền ví', icon: Wallet },
            { id: 'bank' as const, label: 'Cài đặt Ngân hàng', icon: Building2 },
            { id: 'lessons' as const, label: 'Quản lý bài học 3x3', icon: BookOpen },
            { id: 'notifications' as const, label: 'Gửi thông báo', icon: Bell },
            { id: 'logs' as const, label: 'Admin Logs', icon: FileText },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`w-full px-3 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2.5 transition-colors cursor-pointer ${
                  tab === item.id
                    ? 'bg-violet-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-9 rounded-2xl border border-slate-200 bg-white shadow-xs p-6 space-y-6">
          {loadingData && <div className="text-xs text-slate-500">Đang tải dữ liệu Firestore...</div>}

          {tab === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {[
                  ['Tổng người dùng', dashboardStats.totalUsers],
                  ['Người dùng mới (7d)', dashboardStats.newUsers],
                  ['Đang hoạt động', dashboardStats.activeUsers],
                  ['Có gói hiệu lực', dashboardStats.activeMembers],
                  ['Gói hết hạn', dashboardStats.expiredMembers],
                  ['Tổng doanh thu', formatVnd(dashboardStats.totalRevenue)],
                  ['Tổng tiền nạp', formatVnd(dashboardStats.totalDeposited)],
                  ['Chờ duyệt', dashboardStats.pendingCount],
                  ['Tổng lượt giải', totalSolvesCount],
                  ['Phiên Timer', activeSessionsCount],
                ].map(([lbl, val]) => (
                  <div key={String(lbl)} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="text-[11px] text-slate-500">{lbl}</div>
                    <div className="font-mono text-base font-bold text-slate-900 mt-1 tabular-nums">{val}</div>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-slate-900">Biểu đồ doanh thu</h2>
                  <div className="flex gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200 text-xs">
                    {(['DAY', 'WEEK', 'MONTH'] as const).map((s) => (
                      <button
                        key={s}
                        onClick={() => setRevenueScope(s)}
                        className={`px-3 py-1 rounded font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                          revenueScope === s ? 'bg-violet-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {s === 'DAY' ? 'Ngày' : s === 'WEEK' ? 'Tuần' : 'Tháng'}
                      </button>
                    ))}
                  </div>
                </div>
                <RevenueBarChart bars={dashboardStats.bars} />
              </div>
            </div>
          )}

          {tab === 'transactions' && (() => {
            const pendingListCount = paymentReqs.filter((r) => r.status === 'PENDING').length;
            const approvedListCount = paymentReqs.filter((r) => r.status === 'APPROVED').length;
            const rejectedListCount = paymentReqs.filter((r) => r.status === 'REJECTED').length;
            const filteredPaymentReqs = paymentReqs.filter((r) => {
              if (txFilterStatus !== 'ALL' && r.status !== txFilterStatus) return false;
              if (!txSearch.trim()) return true;
              const q = txSearch.toLowerCase();
              return (
                r.transactionCode.toLowerCase().includes(q) ||
                (r.username || '').toLowerCase().includes(q) ||
                r.userId.toLowerCase().includes(q) ||
                (r.transferContent || '').toLowerCase().includes(q)
              );
            });

            return (
              <div className="space-y-6">
                {/* 1. Bảng thông tin chuyển khoản ngân hàng hiện hành */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 bg-slate-100/80 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-violet-600" />
                      <h2 className="font-display text-sm font-bold text-slate-900">
                        Bảng thông tin chuyển khoản nhận tiền (đang hiển thị cho thành viên)
                      </h2>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowQuickBankEdit((v) => !v)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 hover:border-violet-300 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-violet-600" />
                        {showQuickBankEdit ? 'Đóng chỉnh sửa' : 'Sửa thông tin CK'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void loadAdminData()}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-600 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
                        title="Làm mới danh sách nạp tiền"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Làm mới
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto bg-white">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/60 text-slate-500">
                          <th className="py-2.5 px-4 font-semibold">Ngân hàng</th>
                          <th className="py-2.5 px-4 font-semibold">Chủ tài khoản</th>
                          <th className="py-2.5 px-4 font-semibold">Số tài khoản</th>
                          <th className="py-2.5 px-4 font-semibold">Chi nhánh</th>
                          <th className="py-2.5 px-4 font-semibold">Tiền tố nội dung</th>
                          <th className="py-2.5 px-4 font-semibold">Mã QR</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className="py-3 px-4 font-semibold text-slate-900">{bankSettings.bankName}</td>
                          <td className="py-3 px-4 font-semibold text-slate-800">{bankSettings.accountHolder}</td>
                          <td className="py-3 px-4">
                            <div className="inline-flex items-center gap-2">
                              <span className="font-mono font-bold text-sky-700">{bankSettings.accountNumber}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  void navigator.clipboard.writeText(bankSettings.accountNumber);
                                  setCopiedBankAcc(true);
                                  window.setTimeout(() => setCopiedBankAcc(false), 1800);
                                }}
                                className="px-2 py-0.5 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Copy className="w-3 h-3" />
                                {copiedBankAcc ? 'Đã chép' : 'Chép'}
                              </button>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-slate-600">{bankSettings.branch || 'Toàn quốc'}</td>
                          <td className="py-3 px-4 font-mono font-bold text-violet-700">{bankSettings.transferPrefix}</td>
                          <td className="py-3 px-4 text-slate-600">
                            {bankSettings.qrCodeUrl ? 'Ảnh QR tĩnh' : 'Tự động sinh QR theo số tiền'}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {showQuickBankEdit && (
                    <form onSubmit={(e) => void handleSaveBankSettings(e)} className="p-4 border-t border-slate-200 bg-violet-50/40 space-y-3 text-xs">
                      <div className="font-bold text-slate-900">Cập nhật nhanh thông tin chuyển khoản</div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input
                          type="text"
                          required
                          value={bankForm.bankName}
                          onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })}
                          placeholder="Tên ngân hàng"
                          className="px-3 py-2 rounded-lg bg-white border border-slate-200 focus:border-violet-400 focus:outline-none text-slate-900"
                        />
                        <input
                          type="text"
                          required
                          value={bankForm.accountHolder}
                          onChange={(e) => setBankForm({ ...bankForm, accountHolder: e.target.value })}
                          placeholder="Chủ tài khoản"
                          className="px-3 py-2 rounded-lg bg-white border border-slate-200 focus:border-violet-400 focus:outline-none text-slate-900"
                        />
                        <input
                          type="text"
                          required
                          value={bankForm.accountNumber}
                          onChange={(e) => setBankForm({ ...bankForm, accountNumber: e.target.value })}
                          placeholder="Số tài khoản"
                          className="px-3 py-2 rounded-lg bg-white border border-slate-200 focus:border-violet-400 focus:outline-none text-slate-900 font-mono"
                        />
                        <input
                          type="text"
                          value={bankForm.branch}
                          onChange={(e) => setBankForm({ ...bankForm, branch: e.target.value })}
                          placeholder="Chi nhánh"
                          className="px-3 py-2 rounded-lg bg-white border border-slate-200 focus:border-violet-400 focus:outline-none text-slate-900"
                        />
                        <input
                          type="text"
                          required
                          value={bankForm.transferPrefix}
                          onChange={(e) => setBankForm({ ...bankForm, transferPrefix: e.target.value })}
                          placeholder="Tiền tố nội dung CK"
                          className="px-3 py-2 rounded-lg bg-white border border-slate-200 focus:border-violet-400 focus:outline-none text-slate-900 font-mono"
                        />
                        <input
                          type="text"
                          value={bankForm.qrCodeUrl}
                          onChange={(e) => setBankForm({ ...bankForm, qrCodeUrl: e.target.value })}
                          placeholder="URL ảnh QR tĩnh (tùy chọn)"
                          className="px-3 py-2 rounded-lg bg-white border border-slate-200 focus:border-violet-400 focus:outline-none text-slate-900"
                        />
                      </div>
                      <textarea
                        rows={2}
                        value={bankForm.instructions}
                        onChange={(e) => setBankForm({ ...bankForm, instructions: e.target.value })}
                        placeholder="Hướng dẫn chuyển khoản"
                        className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 focus:border-violet-400 focus:outline-none text-slate-900"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white font-semibold whitespace-nowrap cursor-pointer transition-colors"
                        >
                          Lưu thông tin ngân hàng
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowQuickBankEdit(false)}
                          className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 whitespace-nowrap cursor-pointer"
                        >
                          Hủy
                        </button>
                      </div>
                    </form>
                  )}
                </div>

                {/* 2. Bảng duyệt yêu cầu nạp tiền chuyển khoản */}
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900">
                        Duyệt yêu cầu nạp tiền chuyển khoản
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Đối chiếu mã giao dịch và nội dung chuyển khoản trước khi duyệt cộng tiền vào ví thành viên.
                      </p>
                    </div>
                    <input
                      type="text"
                      value={txSearch}
                      onChange={(e) => setTxSearch(e.target.value)}
                      placeholder="Tìm mã GD, người nạp, nội dung CK..."
                      className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-xs text-slate-900 placeholder:text-slate-400 w-64"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs">
                    {[
                      { id: 'ALL' as const, label: `Tất cả (${paymentReqs.length})` },
                      { id: 'PENDING' as const, label: `Chờ duyệt (${pendingListCount})` },
                      { id: 'APPROVED' as const, label: `Đã duyệt (${approvedListCount})` },
                      { id: 'REJECTED' as const, label: `Từ chối (${rejectedListCount})` },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setTxFilterStatus(f.id)}
                        className={`px-3 py-1.5 rounded-lg border font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                          txFilterStatus === f.id
                            ? 'bg-violet-600 border-violet-600 text-white'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                          <th className="py-2.5 px-3 font-semibold">Mã GD</th>
                          <th className="py-2.5 px-3 font-semibold">Người nạp</th>
                          <th className="py-2.5 px-3 font-semibold">Số tiền</th>
                          <th className="py-2.5 px-3 font-semibold">Nội dung & Tài khoản CK</th>
                          <th className="py-2.5 px-3 font-semibold">Thời gian (UTC+7)</th>
                          <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
                          <th className="py-2.5 px-3 font-semibold text-right">Duyệt nạp tiền</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/80">
                        {filteredPaymentReqs.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="py-8 px-4 text-center text-slate-500">
                              Không có yêu cầu nạp tiền nào phù hợp bộ lọc hiện tại.
                            </td>
                          </tr>
                        ) : (
                          filteredPaymentReqs.map((r) => (
                            <tr key={r.id} className="hover:bg-slate-50/70 align-top">
                              <td className="py-3 px-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                                {r.transactionCode}
                              </td>
                              <td className="py-3 px-3 text-slate-700 font-medium">{r.username || r.userId}</td>
                              <td className="py-3 px-3 font-mono text-emerald-700 font-bold whitespace-nowrap">
                                {formatVnd(r.amount)}
                              </td>
                              <td className="py-3 px-3 space-y-0.5">
                                <div className="font-mono font-semibold text-violet-700">{r.transferContent}</div>
                                {(r.bankName || r.accountNumber) && (
                                  <div className="text-[11px] text-slate-500">
                                    {r.bankName || ''} {r.accountNumber ? `· ${r.accountNumber}` : ''}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 px-3 font-mono text-slate-500 whitespace-nowrap">
                                {formatVietnamDateTime(r.createdAt?.toMillis?.() || 0)}
                              </td>
                              <td className="py-3 px-3">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap ${
                                    r.status === 'APPROVED'
                                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                      : r.status === 'REJECTED'
                                      ? 'bg-rose-50 border-rose-200 text-rose-700'
                                      : 'bg-amber-50 border-amber-200 text-amber-800'
                                  }`}
                                >
                                  {r.status === 'PENDING' ? 'CHỜ DUYỆT' : r.status === 'APPROVED' ? 'ĐÃ DUYỆT' : 'TỪ CHỐI'}
                                </span>
                                {r.reviewNote && (
                                  <div className="text-[11px] text-slate-500 mt-1 max-w-[180px]">{r.reviewNote}</div>
                                )}
                              </td>
                              <td className="py-3 px-3 text-right">
                                {r.status === 'PENDING' ? (
                                  <div className="flex flex-col items-end gap-1.5">
                                    <input
                                      type="text"
                                      value={txNoteDrafts[r.id] || ''}
                                      onChange={(e) =>
                                        setTxNoteDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))
                                      }
                                      placeholder="Ghi chú duyệt / lý do..."
                                      className="w-44 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-[11px] text-slate-800 placeholder:text-slate-400"
                                    />
                                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                                      <button
                                        type="button"
                                        onClick={() => void handleApprovePayment(r, true)}
                                        className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer transition-colors"
                                      >
                                        Duyệt nạp
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => void handleApprovePayment(r, false)}
                                        className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer transition-colors"
                                      >
                                        Từ chối
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="text-[11px] text-slate-500 whitespace-nowrap">
                                    {r.reviewedBy ? `Bởi ${r.reviewedBy}` : 'Đã xử lý'}
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })()}

          {tab === 'users' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-slate-900">Quản lý người dùng ({filteredUsers.length})</h2>
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Tìm tài khoản, email..."
                  className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-xs text-slate-900 placeholder:text-slate-400 w-64"
                />
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                      <th className="py-2.5 px-3 font-semibold">Tài khoản</th>
                      <th className="py-2.5 px-3 font-semibold">Email</th>
                      <th className="py-2.5 px-3 font-semibold">Gói hiện tại</th>
                      <th className="py-2.5 px-3 font-semibold">Ví VNĐ</th>
                      <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80">
                    {filteredUsers.map((u) => {
                      const mem = memberships.find((m) => m.userId === u.uid);
                      const wal = wallets.find((w) => w.userId === u.uid);
                      const days = mem ? getDaysRemaining(mem.endDateMs, serverTimeNowMs) : 0;
                      return (
                        <tr key={u.uid} className="hover:bg-slate-50/70">
                          <td className="py-3 px-3">
                            <div className="font-semibold text-slate-900">{u.displayName}</div>
                            <div className="font-mono text-slate-500">@{u.username}</div>
                          </td>
                          <td className="py-3 px-3 text-slate-700">{u.email}</td>
                          <td className="py-3 px-3 text-slate-700">
                            {mem ? `${mem.planName} (${days} ngày)` : 'Chưa có'}
                          </td>
                          <td className="py-3 px-3 font-mono text-emerald-700 font-semibold">{formatVnd(wal?.balance ?? 0)}</td>
                          <td className="py-3 px-3 font-semibold text-slate-700">{u.status}</td>
                          <td className="py-3 px-3 text-right">
                            <button
                              onClick={() => void handleToggleLockUser(u)}
                              className="px-3 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 hover:border-violet-300 text-slate-700 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
                            >
                              {u.status === 'ACTIVE' ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                              {u.status === 'ACTIVE' ? 'Khóa' : 'Mở khóa'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'plans' && (
            <div className="space-y-6">
              <h2 className="font-display text-lg font-bold text-slate-900">Quản lý gói thành viên</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {plans.map((p) => (
                  <div key={p.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-bold text-slate-900">{p.name}</span>
                      <span className="font-mono text-violet-700 font-bold">{formatVnd(p.priceVnd)} / {p.durationDays} ngày</span>
                    </div>
                    <p className="text-slate-600">{p.subtitle}</p>
                    <div className="flex gap-2 pt-2">
                      <button
                        onClick={() => setEditingPlan(p)}
                        className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-700 text-white font-semibold whitespace-nowrap cursor-pointer transition-colors"
                      >
                        Sửa gói
                      </button>
                      <button
                        onClick={() => void handleSavePlan({ ...p, isActive: !p.isActive })}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-medium whitespace-nowrap cursor-pointer transition-colors"
                      >
                        {p.isActive ? 'Tạm tắt' : 'Bật lại'}
                      </button>
                      {!p.isDefault && (
                        <button
                          onClick={() => void handleDeletePlan(p.id)}
                          className="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {editingPlan && (
                <div className="rounded-xl border border-violet-200 bg-violet-50/40 p-5 space-y-3 text-xs">
                  <div className="font-bold text-slate-900">Chỉnh sửa gói: {editingPlan.name}</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={editingPlan.name}
                      onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-white border border-slate-200 focus:border-violet-400 focus:outline-none text-slate-900"
                      placeholder="Tên gói"
                    />
                    <input
                      type="number"
                      value={editingPlan.priceVnd}
                      onChange={(e) => setEditingPlan({ ...editingPlan, priceVnd: Number(e.target.value) })}
                      className="px-3 py-2 rounded-lg bg-white border border-slate-200 focus:border-violet-400 focus:outline-none text-slate-900 font-mono"
                      placeholder="Giá VNĐ"
                    />
                    <input
                      type="number"
                      value={editingPlan.durationDays}
                      onChange={(e) => setEditingPlan({ ...editingPlan, durationDays: Number(e.target.value) })}
                      className="px-3 py-2 rounded-lg bg-white border border-slate-200 focus:border-violet-400 focus:outline-none text-slate-900 font-mono"
                      placeholder="Số ngày"
                    />
                  </div>
                  <textarea
                    rows={3}
                    value={editingPlan.benefits.join('\n')}
                    onChange={(e) => setEditingPlan({ ...editingPlan, benefits: e.target.value.split('\n').filter(Boolean) })}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 focus:border-violet-400 focus:outline-none text-slate-900"
                    placeholder="Mỗi quyền lợi một dòng"
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => void handleSavePlan(editingPlan)}
                      className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white font-semibold whitespace-nowrap cursor-pointer transition-colors"
                    >
                      Lưu thay đổi
                    </button>
                    <button
                      onClick={() => setEditingPlan(null)}
                      className="px-4 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      Hủy
                    </button>
                  </div>
                </div>
              )}

              <form onSubmit={(e) => void handleCreateCustomPlan(e)} className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-3 text-xs">
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-violet-600" /> Tạo gói thành viên mới
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    type="text"
                    required
                    value={newPlan.name || ''}
                    onChange={(e) => setNewPlan({ ...newPlan, name: e.target.value })}
                    placeholder="Tên gói mới"
                    className="px-3 py-2 rounded-lg bg-white border border-slate-200 focus:border-violet-400 focus:outline-none text-slate-900 placeholder:text-slate-400"
                  />
                  <input
                    type="number"
                    required
                    value={newPlan.priceVnd || 0}
                    onChange={(e) => setNewPlan({ ...newPlan, priceVnd: Number(e.target.value) })}
                    placeholder="Giá VNĐ"
                    className="px-3 py-2 rounded-lg bg-white border border-slate-200 focus:border-violet-400 focus:outline-none text-slate-900 font-mono"
                  />
                  <input
                    type="number"
                    required
                    value={newPlan.durationDays || 30}
                    onChange={(e) => setNewPlan({ ...newPlan, durationDays: Number(e.target.value) })}
                    placeholder="Thời hạn (ngày)"
                    className="px-3 py-2 rounded-lg bg-white border border-slate-200 focus:border-violet-400 focus:outline-none text-slate-900 font-mono"
                  />
                  <input
                    type="number"
                    min={1}
                    max={4}
                    value={newPlan.tierLevel || 2}
                    onChange={(e) => setNewPlan({ ...newPlan, tierLevel: Number(e.target.value) })}
                    placeholder="Cấp quyền (1-4)"
                    className="px-3 py-2 rounded-lg bg-white border border-slate-200 focus:border-violet-400 focus:outline-none text-slate-900 font-mono"
                  />
                </div>
                <button type="submit" className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white font-semibold whitespace-nowrap cursor-pointer transition-colors">
                  Tạo gói mới
                </button>
              </form>
            </div>
          )}

          {tab === 'durations' && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">Quản lý thời hạn thành viên</h2>
              <div className="space-y-2.5 text-xs">
                {memberships.map((m) => {
                  const u = users.find((x) => x.uid === m.userId);
                  const days = getDaysRemaining(m.endDateMs, serverTimeNowMs);
                  return (
                    <div key={m.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-semibold text-slate-900">
                          {u?.displayName || m.userId} · <span className="text-violet-700">{m.planName}</span>
                        </div>
                        <div className="text-slate-600 font-mono mt-0.5">
                          Hết hạn: {formatVietnamDateTime(m.endDateMs)} · Còn {days} ngày · {m.status}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => void handleAdjustDuration(m, 30)}
                          className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-700 font-semibold whitespace-nowrap cursor-pointer transition-colors"
                        >
                          +30 ngày
                        </button>
                        <button
                          onClick={() => void handleAdjustDuration(m, -7)}
                          className="px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 hover:bg-amber-100 text-amber-800 font-semibold whitespace-nowrap cursor-pointer transition-colors"
                        >
                          -7 ngày
                        </button>
                        <button
                          onClick={() => void handleCancelMembership(m)}
                          className="px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 font-semibold whitespace-nowrap cursor-pointer transition-colors"
                        >
                          Hủy gói
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'grant' && (
            <form onSubmit={(e) => void handleGrantFreeMembership(e)} className="space-y-4 max-w-xl text-xs">
              <h2 className="font-display text-lg font-bold text-slate-900">Cấp gói miễn phí (Đặc quyền Admin)</h2>
              <p className="text-slate-600">
                Kích hoạt trực tiếp không cần nạp tiền hay trừ số dư ví. Mọi lượt cấp được ghi nhận vào nhật ký Admin.
              </p>
              <div className="space-y-1.5">
                <label className="text-slate-700 font-medium">Chọn người dùng</label>
                <select
                  value={grantUserId}
                  onChange={(e) => setGrantUserId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-slate-900"
                >
                  {users.map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.displayName} (@{u.username})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-slate-700 font-medium">Chọn gói</label>
                  <select
                    value={grantPlanId}
                    onChange={(e) => setGrantPlanId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-slate-900"
                  >
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-slate-700 font-medium">Số ngày sử dụng</label>
                  <input
                    type="number"
                    min={1}
                    max={3650}
                    value={grantDays}
                    onChange={(e) => setGrantDays(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-slate-900 font-mono"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-slate-700 font-medium">Lý do cấp gói (bắt buộc)</label>
                <input
                  type="text"
                  required
                  value={grantReason}
                  onChange={(e) => setGrantReason(e.target.value)}
                  placeholder="VD: Giải thưởng giải đấu / Tài trợ CLB"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-slate-900 placeholder:text-slate-400"
                />
              </div>
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold whitespace-nowrap cursor-pointer transition-colors">
                Cấp gói miễn phí ngay
              </button>
            </form>
          )}

          {tab === 'wallets' && (
            <form onSubmit={(e) => void handleAdjustWallet(e)} className="space-y-4 max-w-xl text-xs">
              <h2 className="font-display text-lg font-bold text-slate-900">Quản lý tiền ví người dùng</h2>
              <div className="space-y-1.5">
                <label className="text-slate-700 font-medium">Người dùng</label>
                <select
                  value={walletUserId}
                  onChange={(e) => setWalletUserId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-slate-900"
                >
                  {users.map((u) => {
                    const bal = wallets.find((w) => w.userId === u.uid)?.balance ?? 0;
                    return (
                      <option key={u.uid} value={u.uid}>
                        {u.displayName} (@{u.username}) — Số dư: {formatVnd(bal)}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={walletOp}
                  onChange={(e) => setWalletOp(e.target.value as 'CREDIT' | 'DEBIT' | 'SET')}
                  className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-slate-900"
                >
                  <option value="CREDIT">Cộng tiền (+)</option>
                  <option value="DEBIT">Trừ tiền (-)</option>
                  <option value="SET">Đặt số dư mới (=)</option>
                </select>
                <input
                  type="number"
                  min={0}
                  required
                  value={walletAmount}
                  onChange={(e) => setWalletAmount(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-slate-900 font-mono"
                />
              </div>
              <input
                type="text"
                required
                value={walletReason}
                onChange={(e) => setWalletReason(e.target.value)}
                placeholder="Lý do điều chỉnh tiền (ghi vào nhật ký)"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-slate-900 placeholder:text-slate-400"
              />
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold whitespace-nowrap cursor-pointer transition-colors">
                Thực hiện điều chỉnh ví
              </button>
            </form>
          )}

          {tab === 'bank' && (
            <form onSubmit={(e) => void handleSaveBankSettings(e)} className="space-y-4 max-w-2xl text-xs">
              <h2 className="font-display text-lg font-bold text-slate-900">Cài đặt thông tin ngân hàng nhận chuyển khoản</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={bankForm.bankName}
                  onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })}
                  placeholder="Tên ngân hàng"
                  className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-slate-900 placeholder:text-slate-400"
                />
                <input
                  type="text"
                  required
                  value={bankForm.accountHolder}
                  onChange={(e) => setBankForm({ ...bankForm, accountHolder: e.target.value })}
                  placeholder="Chủ tài khoản"
                  className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-slate-900 placeholder:text-slate-400"
                />
                <input
                  type="text"
                  required
                  value={bankForm.accountNumber}
                  onChange={(e) => setBankForm({ ...bankForm, accountNumber: e.target.value })}
                  placeholder="Số tài khoản"
                  className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-slate-900 placeholder:text-slate-400 font-mono"
                />
                <input
                  type="text"
                  value={bankForm.branch}
                  onChange={(e) => setBankForm({ ...bankForm, branch: e.target.value })}
                  placeholder="Chi nhánh"
                  className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-slate-900 placeholder:text-slate-400"
                />
                <input
                  type="text"
                  value={bankForm.transferPrefix}
                  onChange={(e) => setBankForm({ ...bankForm, transferPrefix: e.target.value })}
                  placeholder="Tiền tố nội dung CK"
                  className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-slate-900 placeholder:text-slate-400 font-mono"
                />
                <input
                  type="text"
                  value={bankForm.qrCodeUrl}
                  onChange={(e) => setBankForm({ ...bankForm, qrCodeUrl: e.target.value })}
                  placeholder="URL ảnh QR tĩnh (để trống nếu tự sinh QR)"
                  className="px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-slate-900 placeholder:text-slate-400"
                />
              </div>
              <textarea
                rows={3}
                value={bankForm.instructions}
                onChange={(e) => setBankForm({ ...bankForm, instructions: e.target.value })}
                placeholder="Hướng dẫn nạp tiền"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-slate-900 placeholder:text-slate-400"
              />
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold whitespace-nowrap cursor-pointer transition-colors">
                Lưu & Cập nhật thời gian thực
              </button>
            </form>
          )}

          {tab === 'lessons' && (
            <div className="space-y-6 text-xs">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Quản lý bài học Rubik 3x3 ({lessons.length} bài · {algorithms.length} công thức)
              </h2>
              <form onSubmit={(e) => void handleSaveLesson(e)} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="font-bold text-slate-900">Thêm hoặc cập nhật bài học</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    value={lessonForm.level}
                    onChange={(e) => setLessonForm({ ...lessonForm, level: e.target.value as 'BEGINNER' | 'CFOP' | 'ADVANCED' })}
                    className="px-3 py-2 rounded-lg bg-white border border-slate-200 focus:border-violet-400 focus:outline-none text-slate-900"
                  >
                    <option value="BEGINNER">Cơ bản</option>
                    <option value="CFOP">Rút gọn CFOP</option>
                    <option value="ADVANCED">Siêu rút gọn</option>
                  </select>
                  <input
                    type="text"
                    value={lessonForm.category || ''}
                    onChange={(e) => setLessonForm({ ...lessonForm, category: e.target.value })}
                    placeholder="Chuyên mục (F2L, OLL, PLL...)"
                    className="px-3 py-2 rounded-lg bg-white border border-slate-200 focus:border-violet-400 focus:outline-none text-slate-900 placeholder:text-slate-400"
                  />
                  <select
                    value={lessonForm.requiredTier}
                    onChange={(e) => setLessonForm({ ...lessonForm, requiredTier: Number(e.target.value) })}
                    className="px-3 py-2 rounded-lg bg-white border border-slate-200 focus:border-violet-400 focus:outline-none text-slate-900"
                  >
                    <option value={0}>Miễn phí</option>
                    <option value={1}>Gói PRO</option>
                    <option value={2}>Gói PREMIUM</option>
                    <option value={3}>Gói SUPER PREMIUM</option>
                  </select>
                </div>
                <input
                  type="text"
                  required
                  value={lessonForm.title || ''}
                  onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
                  placeholder="Tiêu đề bài học"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 focus:border-violet-400 focus:outline-none text-slate-900 placeholder:text-slate-400"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={lessonForm.formula || ''}
                    onChange={(e) => setLessonForm({ ...lessonForm, formula: e.target.value })}
                    placeholder="Công thức (VD: R U R' U')"
                    className="px-3 py-2 rounded-lg bg-white border border-slate-200 focus:border-violet-400 focus:outline-none text-slate-900 placeholder:text-slate-400 font-mono"
                  />
                  <input
                    type="text"
                    value={lessonForm.setupMoves || ''}
                    onChange={(e) => setLessonForm({ ...lessonForm, setupMoves: e.target.value })}
                    placeholder="Setup mô phỏng (tùy chọn)"
                    className="px-3 py-2 rounded-lg bg-white border border-slate-200 focus:border-violet-400 focus:outline-none text-slate-900 placeholder:text-slate-400 font-mono"
                  />
                </div>
                <textarea
                  rows={3}
                  required
                  value={lessonForm.explanation || ''}
                  onChange={(e) => setLessonForm({ ...lessonForm, explanation: e.target.value })}
                  placeholder="Nội dung giải thích bằng tiếng Việt"
                  className="w-full px-3 py-2 rounded-lg bg-white border border-slate-200 focus:border-violet-400 focus:outline-none text-slate-900 placeholder:text-slate-400"
                />
                <button type="submit" className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white font-semibold whitespace-nowrap cursor-pointer transition-colors">
                  Lưu bài học
                </button>
              </form>
            </div>
          )}

          {tab === 'notifications' && (
            <form onSubmit={(e) => void handleSendNotification(e)} className="space-y-4 max-w-xl text-xs">
              <h2 className="font-display text-lg font-bold text-slate-900">Gửi thông báo tới thành viên</h2>
              <select
                value={notifAudience}
                onChange={(e) => setNotifAudience(e.target.value as 'ALL' | 'USER' | 'EXPIRING' | 'EXPIRED' | 'PLAN')}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-slate-900"
              >
                <option value="ALL">Toàn bộ người dùng</option>
                <option value="USER">Một người dùng cụ thể</option>
                <option value="EXPIRING">Người dùng sắp hết hạn gói (≤ 5 ngày)</option>
                <option value="EXPIRED">Người dùng đã hết hạn gói</option>
                <option value="PLAN">Người dùng thuộc một gói cụ thể</option>
              </select>

              {notifAudience === 'USER' && (
                <select
                  value={notifTargetUserId}
                  onChange={(e) => setNotifTargetUserId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-slate-900"
                >
                  <option value="">Chọn người dùng</option>
                  {users.map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.displayName} (@{u.username})
                    </option>
                  ))}
                </select>
              )}

              {notifAudience === 'PLAN' && (
                <select
                  value={notifTargetPlanId}
                  onChange={(e) => setNotifTargetPlanId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-slate-900"
                >
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              )}

              <input
                type="text"
                required
                value={notifTitle}
                onChange={(e) => setNotifTitle(e.target.value)}
                placeholder="Tiêu đề thông báo"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-slate-900 placeholder:text-slate-400"
              />
              <textarea
                rows={3}
                required
                value={notifMsg}
                onChange={(e) => setNotifMsg(e.target.value)}
                placeholder="Nội dung thông báo"
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-violet-400 focus:outline-none text-slate-900 placeholder:text-slate-400"
              />
              <button type="submit" className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold whitespace-nowrap cursor-pointer transition-colors">
                Gửi thông báo ngay
              </button>
            </form>
          )}

          {tab === 'logs' && (
            <div className="space-y-4 text-xs">
              <h2 className="font-display text-lg font-bold text-slate-900">Nhật ký thao tác Admin (Admin Logs)</h2>
              <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                {adminLogs.map((l) => (
                  <div key={l.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-violet-700 mr-2">{l.action}</span>
                      <span className="text-slate-700">{l.details}</span>
                    </div>
                    <div className="font-mono text-slate-500">
                      {l.adminLabel} · {formatVietnamDateTime(l.createdAt?.toMillis?.() || 0)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
