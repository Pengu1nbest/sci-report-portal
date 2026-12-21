// State Management (Dual-mode: supports both Node.js Backend & Static GitHub Pages + Google Apps Script)
const state = {
  user: null, // { id, name, email, password, groupOrder, groupName, role, isAdmin, active }
  admins: ['teacher@stu.edu.tw', 's25101114@stu.edu.tw'],
  criteria: [],
  groups: [],
  accounts: [],
  ratings: [],
  reflections: [],
  issues: [],
  reflectionReminders: [],
  reflectionSettings: { publicOpen: true, manualOpenAll: false, allowedUserIds: [], deadlineIso: '2027-01-08T23:59:59+08:00', updatedAt: '' },
  extraStudents: [],
  classStats: {},
  googleResources: {},
  searchQuery: '',
  adminAccountSearch: '',
  adminRatingGroupFilter: '',
  viewMode: 'table', // 'table' | 'cards'
  activeRateGroupOrder: null,
  adminProxyUploadGroupOrder: null,
  isStaticMode: false,
  googleClientId: localStorage.getItem('sci_google_client_id') || '',
  gasWebAppUrl: localStorage.getItem('sci_gas_webapp_url') || ''
};

const GROUP_CLOUD_MAP = {
  1: { formId: '1k1G1nApnFEgCr0QEH7OtKkVTp_eKiJU0pXgh6CnUrmY', sheetId: '1iLbBMufB6H33tuGqE_s9jehTI5vBMi_peE4twQ6ZKxM', qrDriveId: '1s2VnwkRl_yswwVG01KZgywqTY93mLYYO' },
  2: { formId: '1iDCH_7F5wEzKe13D5DbBdmAjEIBCUHS_N6hUPhm2PVI', sheetId: '1-RdHWNoXJj3d1Ty5TlClQf9cNAmYEO4HsUzdXRK46IM', qrDriveId: '16zxFHwQrRZMCarBUgQ9u8QgwA43jMYm3' },
  3: { formId: '1iCAer4_A1R8JRmQ4lq-hRDhdcK3n8stIQtvbiPJ8pcU', sheetId: '1Un0WT3JcqD-Z7Xh5evQ70hUcEvso1tGOqOuwCPjRgSc', qrDriveId: '1C04YtVxhsUDHs1Izau_76hEVg5a-AO-F' },
  4: { formId: '1U2lAsOt_y2FCD7u3J0TnisiXtUAr9eSlwgm8u_GZ3P8', sheetId: '1crdychJQc_opZUAYIecKSX4oL3TA1Jo1XCfKoXpnXY4', qrDriveId: '1czLrAUGyY43TMdCraNHiDB4e7J_VfkWZ' },
  5: { formId: '1U5Q28TCVg2M-gsv1ri3C9wUuYTxkJBjzABv1AiY3SkI', sheetId: '1cMNadGQ10juZV6XHH7eLpUZyyN6dS2h41Hx2eR_eLOw', qrDriveId: '1yJFxq0JlWPTybIQYTqclF1KQwMKr9m3-' },
  6: { formId: '1rLj6u7oL1XHZel_IJhdhWjoIcSblLwy5Tr9AMnrfvwI', sheetId: '17iq5ikoGaxGZok1AvLVqapfrJ25UnOrTzjel27_A4dc', qrDriveId: '1xEQMSuXYdqB2_ya8g3bFSAvaLN_0TR-Q' },
  7: { formId: '1cU12RfHYHDmfs5GHxkDfQNGpyWmIdtLwSHRBCM9dAgo', sheetId: '1bImwMoWwA2aDM7XEKP852tirwU0439xT3A840wWmGZ8', qrDriveId: '13H0XLhS_oUS2N44hXRThAnXFt17XT0x-' },
  8: { formId: '12SvrV85dfBoywXFnXeoYVGR-Vdj8FSdpGhDOOds6JGI', sheetId: '1zOl3hwW0CdH46zPCuJhhyh7lyqZvf0I4sozhUYHid7E', qrDriveId: '1m1IWbq0Xz6SoZrCX2tjNYzUesnxkg623' },
  9: { formId: '1t7LSn_2vS4hVum6EJp8Goa40-MGSzrpb5x61P0Uc1Y4', sheetId: '1g13goJHeKAtKZDDX07NnP4GxlAkXfVQ-w0gGIZM18AQ', qrDriveId: '1lcVOVieYDFqjYf8N4Qem_IVMO3ZXjXg6' },
  10: { formId: '1xyTxaLaVK4cwVgqMEitM9pLPUGvNtvQG6_og7jTyzCQ', sheetId: '1zmopD7oFqZk5ZQj-wPXyvbMG8MW-v8ROIJD2D7nKgkI', qrDriveId: '1LAFKZimTNDruVMn0HNsTCcOi5Wg9rrSx' },
  11: { formId: '1NWGuJg57xdfXzKcc0gVhQ9epwCuwWnVbGsIHhbmOG9Y', sheetId: '1jdl29m-v08PACWHxrmZCRqycmKwGrFVTa6I4P8cDbRM', qrDriveId: '17u9mkVNZ1GhGo7jTBb8iF4o1gW1ig4AP' },
  12: { formId: '1yETAYtxGfCxRat3H59Pa070Ap5aGL2pQ9iuHb-xAjro', sheetId: '1701gKKXLTG_BEc0Vq4R-7B0Y1AN7Ukn4nPELWQuDBW4', qrDriveId: '18dSDKOP6JR3og6Mzyvuo0sCoEe-p43AB' }
};

const PASSWORD_SALT = 'sci_report_portal_v1';
const ACCOUNTS_GAS_URL = 'https://script.google.com/macros/s/AKfycbxVh2ghlRURIfeuV1Y8b-a_cu3SisIjPWepEwHhChVKy5OVMd_GAEQoqhYpTysD-xQb/exec';

async function postAccountToCloud(payload) {
  if (!ACCOUNTS_GAS_URL) return false;
  try {
    await fetch(ACCOUNTS_GAS_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    return true;
  } catch (e) {
    console.warn('Accounts GAS POST warning:', e);
    return false;
  }
}

// ==================== SHARED CLOUD PORTAL DATA (Apps Script + Google Drive) ====================
const MAX_UPLOAD_MB = 30;

function friendlyCloudError(err) {
  const msg = (err && err.message) || String(err);
  if (/未知的操作類型/.test(msg)) return '雲端 Apps Script 尚未更新為新版，請管理員重新部署後再試。';
  if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) return '無法連線到雲端，請確認網路後再試一次。';
  return msg;
}

async function portalCloudRequest(payload) {
  const res = await fetch(ACCOUNTS_GAS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
    redirect: 'follow'
  });
  const data = await res.json();
  if (!data || !data.success) throw new Error((data && data.error) || '雲端處理失敗');
  if (data.portal) applyCloudPortalToState(data.portal);
  return data;
}

async function fetchCloudPortal() {
  if (!ACCOUNTS_GAS_URL) return null;
  try {
    const res = await fetch(`${ACCOUNTS_GAS_URL}?action=portalData&t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    return data && data.success && data.portal && data.portal.initialized ? data.portal : null;
  } catch (e) {
    console.warn('Portal cloud GET warning:', e);
    return null;
  }
}

function mergeCloudPortalIntoDb(db, portal) {
  if (!portal) return db;
  const byOrder = new Map((portal.groups || []).map(g => [Number(g.order), g]));
  for (const g of db.groups || []) {
    const cg = byOrder.get(Number(g.order));
    if (cg) {
      g.title = cg.title || '';
      g.sourceUrl = cg.sourceUrl || '';
      g.files = Array.isArray(cg.files) ? cg.files : [];
      if (cg.updatedAt) g.updatedAt = cg.updatedAt;
    } else {
      // Drop any local-only blob: links that only ever worked on one device
      g.files = (g.files || []).filter(f => f.url && !String(f.url).startsWith('blob:'));
    }
  }
  db.ratings = Array.isArray(portal.ratings) ? portal.ratings : db.ratings || [];
  if (Array.isArray(portal.reflections)) db.reflections = portal.reflections;
  if (Array.isArray(portal.issues)) db.issues = portal.issues;
  if (Array.isArray(portal.reflectionReminders)) db.reflectionReminders = portal.reflectionReminders;
  if (portal.reflectionSettings) db.reflectionSettings = portal.reflectionSettings;
  return db;
}

function applyCloudPortalToState(portal) {
  const byOrder = new Map((portal.groups || []).map(g => [Number(g.order), g]));
  state.groups.forEach(g => {
    const cg = byOrder.get(Number(g.order));
    if (cg) {
      g.title = cg.title || '';
      g.sourceUrl = cg.sourceUrl || '';
      g.files = Array.isArray(cg.files) ? cg.files : [];
      if (cg.updatedAt) g.updatedAt = cg.updatedAt;
    }
  });
  if (Array.isArray(portal.ratings)) state.ratings = portal.ratings;
  if (Array.isArray(portal.reflections)) state.reflections = portal.reflections;
  if (Array.isArray(portal.issues)) state.issues = portal.issues;
  if (Array.isArray(portal.reflectionReminders)) state.reflectionReminders = portal.reflectionReminders;
  if (portal.reflectionSettings) state.reflectionSettings = portal.reflectionSettings;
  saveStaticDb();
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(new Error('讀取檔案失敗'));
    reader.readAsDataURL(file);
  });
}

async function uploadFileToCloud(groupOrder, file, uploadedBy) {
  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
    throw new Error(`檔案超過 ${MAX_UPLOAD_MB} MB，請壓縮後再上傳，或把雲端連結貼在「參考來源」。`);
  }
  const base64 = await fileToBase64(file);
  return portalCloudRequest({
    action: 'uploadFile',
    groupOrder,
    fileName: file.name,
    mimeType: file.type || 'application/octet-stream',
    uploadedBy,
    base64
  });
}

async function mergeCloudAccountsIntoDb(db) {
  if (!ACCOUNTS_GAS_URL) return db;
  try {
    const res = await fetch(`${ACCOUNTS_GAS_URL}?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return db;
    const data = await res.json();
    if (!data || !data.success || !Array.isArray(data.accounts) || data.accounts.length === 0) {
      return db;
    }

    const cloudMap = new Map();
    const adminsSet = new Set((db.admins || ['teacher@stu.edu.tw', 's25101114@stu.edu.tw']).map(e => e.toLowerCase()));

    for (const ca of data.accounts) {
      const keyId = String(ca.id || '').trim().toLowerCase();
      const keyEmail = String(ca.email || '').trim().toLowerCase();
      if (keyId) cloudMap.set(keyId, ca);
      if (keyEmail) cloudMap.set(keyEmail, ca);
      if (ca.role === 'admin' && keyEmail) adminsSet.add(keyEmail);
    }

    const seenIds = new Set();
    const applyCloud = member => {
      const match =
        cloudMap.get(String(member.id || '').trim().toLowerCase()) ||
        cloudMap.get(String(member.email || '').trim().toLowerCase());
      if (match) {
        member.name = match.name || member.name;
        member.email = match.email || member.email;
        member.role = match.role || member.role;
        member.active = match.active !== false;
        if (match.passwordHash) {
          member.password = match.passwordHash;
          member.passwordHash = match.passwordHash;
        }
        member.passwordUpdatedAt = match.passwordUpdatedAt || null;
        seenIds.add(String(match.id || '').trim().toLowerCase());
      }
    };

    for (const g of db.groups || []) {
      for (const m of g.members || []) applyCloud(m);
    }
    for (const ex of db.extraStudents || []) applyCloud(ex);

    // Add any newly created accounts from cloud sheet that aren't in local db yet
    db.extraStudents = db.extraStudents || [];
    for (const ca of data.accounts) {
      const cid = String(ca.id || '').trim().toLowerCase();
      if (!cid || seenIds.has(cid)) continue;
      const newObj = {
        id: ca.id,
        name: ca.name,
        email: ca.email,
        password: ca.passwordHash || ca.password || '',
        passwordHash: ca.passwordHash || ca.password || '',
        passwordUpdatedAt: ca.passwordUpdatedAt || null,
        role: ca.role === 'admin' ? 'admin' : 'student',
        active: ca.active !== false
      };
      if (ca.groupOrder) {
        const grp = (db.groups || []).find(g => g.order === Number(ca.groupOrder));
        if (grp) grp.members.push(newObj);
        else db.extraStudents.push({ ...newObj, groupOrder: null });
      } else {
        db.extraStudents.push({ ...newObj, groupOrder: null });
      }
    }

    db.admins = Array.from(adminsSet);
    return db;
  } catch (e) {
    console.warn('Accounts GAS GET warning:', e);
    return db;
  }
}

function generateRandomPasswordClient(len = 8) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return out;
}

async function hashPasswordClient(pwd) {
  if (!pwd) return '';
  const s = String(pwd).trim();
  if (s.startsWith('sha256$')) return s;
  const enc = new TextEncoder().encode(`${PASSWORD_SALT}:${s}`);
  const buf = await crypto.subtle.digest('SHA-256', enc);
  const hex = Array.from(new Uint8Array(buf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  return `sha256$${hex}`;
}

async function verifyPasswordClient(inputPlain, storedValue) {
  if (!inputPlain || !storedValue) return false;
  const plain = String(inputPlain).trim();
  const stored = String(storedValue).trim();
  const hashedInput = await hashPasswordClient(plain);
  if (stored.startsWith('sha256$')) {
    return hashedInput === stored;
  }
  return plain === stored || hashedInput === stored;
}

// Initialize app on DOMContentLoaded
document.addEventListener('DOMContentLoaded', async () => {
  loadSavedUser();
  bindEvents();
  await fetchPortalData();
});

// ==================== STATIC / LOCAL DB ENGINE (FOR GITHUB PAGES) ====================
function buildAccountsFromDb(db) {
  const adminSet = new Set((db.admins || ['teacher@stu.edu.tw', 's25101114@stu.edu.tw']).map(e => e.toLowerCase()));
  const accounts = [];

  // Ensure teacher account is always present (with SHA-256 hash of TeAcHeR8)
  db.extraStudents = db.extraStudents || [];
  if (!db.extraStudents.some(ex => ex.id === 'teacher' || ex.email.toLowerCase() === 'teacher@stu.edu.tw')) {
    const teacherHash = 'sha256$384ac62f0cf183536d8647778d91788406df02d6a4547409aff55f3a63021914';
    db.extraStudents.unshift({
      id: 'teacher',
      name: '授課老師',
      email: 'teacher@stu.edu.tw',
      password: teacherHash,
      passwordHash: teacherHash,
      groupOrder: null,
      role: 'admin',
      active: true
    });
  }

  for (const g of db.groups || []) {
    for (const m of g.members || []) {
      const isAdmin = adminSet.has(m.email.toLowerCase()) || m.role === 'admin' || m.id === '25101114';
      const pwdHash = m.passwordHash || m.password || '';
      accounts.push({
        id: m.id,
        name: m.name,
        email: m.email,
        altEmail: m.altEmail || '',
        password: pwdHash,
        passwordHash: pwdHash,
        passwordUpdatedAt: m.passwordUpdatedAt || null,
        groupOrder: g.order,
        groupName: g.name,
        role: isAdmin ? 'admin' : 'student',
        isAdmin,
        active: m.active !== false
      });
    }
  }
  for (const ex of db.extraStudents || []) {
    const isAdmin = adminSet.has(ex.email.toLowerCase()) || ex.role === 'admin' || ex.id === 'teacher';
    const pwdHash = ex.passwordHash || ex.password || '';
    accounts.push({
      id: ex.id,
      name: ex.name,
      email: ex.email,
      altEmail: ex.altEmail || '',
      password: pwdHash,
      passwordHash: pwdHash,
      passwordUpdatedAt: ex.passwordUpdatedAt || null,
      groupOrder: ex.groupOrder || null,
      groupName: ex.id === 'teacher' ? '授課教師 / 管理員' : ex.groupOrder ? `第${ex.groupOrder}組` : '未分組/其他',
      role: isAdmin ? 'admin' : 'student',
      isAdmin,
      active: ex.active !== false
    });
  }
  return accounts;
}

function hydrateStaticState(db) {
  state.admins = db.admins || ['s25101114@stu.edu.tw'];
  state.criteria = db.criteria || [];
  state.extraStudents = db.extraStudents || [];
  if (Array.isArray(db.reflections)) state.reflections = db.reflections;
  if (Array.isArray(db.issues)) state.issues = db.issues;
  if (Array.isArray(db.reflectionReminders)) state.reflectionReminders = db.reflectionReminders;
  if (db.reflectionSettings) state.reflectionSettings = db.reflectionSettings;
  state.ratings = (db.ratings || []).map((r, i) => ({
    ...r,
    id: r.id || `r_${r.groupOrder}_${i + 1}`
  }));

  state.groups = (db.groups || []).map(group => {
    const cloudCfg = GROUP_CLOUD_MAP[group.order] || {};
    const groupRatings = state.ratings.filter(r => r.groupOrder === group.order);
    const count = groupRatings.length;
    let avgScores = { content: 0, visuals: 0, delivery: 0, qna: 0, teamwork: 0 };
    let totalScore = 0;

    if (count > 0) {
      const sums = groupRatings.reduce(
        (acc, r) => {
          acc.content += Number(r.scores.content || 0);
          acc.visuals += Number(r.scores.visuals || 0);
          acc.delivery += Number(r.scores.delivery || 0);
          acc.qna += Number(r.scores.qna || 0);
          acc.teamwork += Number(r.scores.teamwork || 0);
          return acc;
        },
        { content: 0, visuals: 0, delivery: 0, qna: 0, teamwork: 0 }
      );

      avgScores = {
        content: Number((sums.content / count).toFixed(1)),
        visuals: Number((sums.visuals / count).toFixed(1)),
        delivery: Number((sums.delivery / count).toFixed(1)),
        qna: Number((sums.qna / count).toFixed(1)),
        teamwork: Number((sums.teamwork / count).toFixed(1))
      };
      totalScore = Number(
        (avgScores.content + avgScores.visuals + avgScores.delivery + avgScores.qna + avgScores.teamwork).toFixed(1)
      );
    }

    const comments = groupRatings
      .filter(r => r.comment && r.comment.trim() !== '')
      .map(r => ({
        reviewerName: r.reviewerName,
        reviewerEmail: r.reviewerEmail,
        comment: r.comment,
        timestamp: r.timestamp
      }));

    return {
      ...group,
      formId: cloudCfg.formId || group.formId,
      formUrl: cloudCfg.formId ? `https://docs.google.com/forms/d/${cloudCfg.formId}/viewform` : group.formUrl,
      sheetId: cloudCfg.sheetId || group.sheetId,
      sheetUrl: cloudCfg.sheetId ? `https://docs.google.com/spreadsheets/d/${cloudCfg.sheetId}/edit` : group.sheetUrl,
      qrDriveId: cloudCfg.qrDriveId || group.qrDriveId,
      qrDriveUrl: cloudCfg.qrDriveId ? `https://drive.google.com/file/d/${cloudCfg.qrDriveId}/view` : group.qrDriveUrl,
      qrLocalUrl: `./qrcodes/group-${group.order}.png`,
      ratingCount: count,
      avgScores,
      totalScore,
      comments,
      ratings: groupRatings
    };
  });

  state.accounts = buildAccountsFromDb(db);
  const scoredGroups = state.groups.filter(g => g.ratingCount > 0);
  state.classStats = {
    totalGroups: state.groups.length,
    scoredGroupsCount: scoredGroups.length,
    totalRatingsCount: state.ratings.length,
    totalAccountsCount: state.accounts.length,
    adminAccountsCount: state.accounts.filter(a => a.isAdmin).length,
    averageScore:
      scoredGroups.length > 0
        ? Number((scoredGroups.reduce((s, g) => s + g.totalScore, 0) / scoredGroups.length).toFixed(1))
        : 0,
    maxScore: scoredGroups.length > 0 ? Number(Math.max(...scoredGroups.map(g => g.totalScore)).toFixed(1)) : 0,
    minScore: scoredGroups.length > 0 ? Number(Math.min(...scoredGroups.map(g => g.totalScore)).toFixed(1)) : 0
  };
}

function saveStaticDb() {
  const rawDb = {
    admins: state.admins,
    criteria: state.criteria,
    groups: state.groups.map(g => ({
      order: g.order,
      name: g.name,
      members: g.members,
      title: g.title,
      sourceUrl: g.sourceUrl,
      files: g.files || [],
      updatedAt: g.updatedAt
    })),
    extraStudents: state.extraStudents || [],
    ratings: state.ratings,
    reflections: state.reflections || [],
    issues: state.issues || [],
    reflectionReminders: state.reflectionReminders || [],
    reflectionSettings: state.reflectionSettings
  };
  localStorage.setItem('sci_portal_static_db', JSON.stringify(rawDb));
  hydrateStaticState(rawDb);
}

async function callGasWebApp(payload) {
  if (!state.gasWebAppUrl) return false;
  try {
    await fetch(state.gasWebAppUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    return true;
  } catch (e) {
    console.warn('GAS sync warning:', e);
    return false;
  }
}

const INACTIVITY_LOGOUT_MS = 30 * 24 * 60 * 60 * 1000; // 30 days (1 month)

function loadSavedUser() {
  try {
    const raw = localStorage.getItem('sci_portal_user');
    const lastVisit = Number(localStorage.getItem('sci_portal_last_visit') || 0);
    if (raw) {
      if (lastVisit > 0 && Date.now() - lastVisit > INACTIVITY_LOGOUT_MS) {
        localStorage.removeItem('sci_portal_user');
        localStorage.removeItem('sci_portal_last_visit');
        state.user = null;
        setTimeout(() => {
          showToast('因超過 30 天未造訪本網站，系統已自動登出，請重新登入。', 'info');
        }, 300);
      } else {
        state.user = JSON.parse(raw);
        localStorage.setItem('sci_portal_last_visit', String(Date.now()));
      }
    }
  } catch (e) {
    console.warn('Could not load saved user:', e);
  }
  updateUserTopbar();
}

function saveUser(user) {
  state.user = user;
  if (user) {
    localStorage.setItem('sci_portal_user', JSON.stringify(user));
    localStorage.setItem('sci_portal_last_visit', String(Date.now()));
  } else {
    localStorage.removeItem('sci_portal_user');
    localStorage.removeItem('sci_portal_last_visit');
  }
  updateUserTopbar();
  renderAll();
  const loadingOverlay = document.getElementById('portal-loading-overlay');
  if (loadingOverlay) loadingOverlay.classList.add('is-hidden');
}

function isUserAdmin() {
  if (!state.user) return false;
  return Boolean(
    state.user.isAdmin ||
      state.user.role === 'admin' ||
      state.user.id === '25101114' ||
      state.user.id === 'teacher' ||
      (state.admins || []).some(e => e.toLowerCase() === (state.user.email || '').toLowerCase())
  );
}

function isTeacherUser() {
  if (!state.user) return false;
  return (
    (state.user.id || '').toLowerCase() === 'teacher' ||
    (state.user.email || '').toLowerCase() === 'teacher@stu.edu.tw'
  );
}

function isPrimaryAdminAccount(acc) {
  if (!acc) return false;
  const id = String(acc.id || '').toLowerCase();
  const email = String(acc.email || '').toLowerCase();
  return (
    id === 'teacher' ||
    email === 'teacher@stu.edu.tw' ||
    id === '25101114' ||
    email === 's25101114@stu.edu.tw'
  );
}

// Role hierarchy: 2 = Super Admin (teacher / 25101114), 1 = Sub-Admin, 0 = Student
function getAccountRank(acc) {
  if (!acc) return 0;
  if (isPrimaryAdminAccount(acc)) return 2;
  if (acc.isAdmin || acc.role === 'admin') return 1;
  return 0;
}

function canManageOtherAccount(targetAcc) {
  if (!state.user || !targetAcc) return false;
  return getAccountRank(state.user) > getAccountRank(targetAcc);
}

// Enforce Mandatory Login Gate: hide #portal-main until state.user is authenticated
function updateUserTopbar() {
  const badge = document.getElementById('user-badge');
  const syncBtn = document.getElementById('btn-sync-google');
  const myTabBadge = document.getElementById('my-group-tab-badge');
  const myGroupNavTab = document.querySelector('[data-tab="tab-my-group"]');
  const myGroupPanel = document.getElementById('tab-my-group');
  const adminTag = document.getElementById('user-display-admin');
  const adminNavTab = document.getElementById('nav-tab-admin');
  const masterExportBtn = document.getElementById('btn-master-export-excel');
  const masterSheetBtn = document.getElementById('btn-master-google-sheet');
  const loginGate = document.getElementById('login-gate-screen');
  const portalMain = document.getElementById('portal-main');

  if (state.user) {
    if (loginGate) loginGate.classList.add('hidden');
    if (portalMain) portalMain.classList.remove('hidden');
    if (syncBtn) syncBtn.classList.remove('hidden');
    const reportBtn = document.getElementById('btn-report-issue');
    if (reportBtn) reportBtn.classList.remove('hidden');
    const devBtn = document.getElementById('btn-view-issues');
    const drawerDevBtn = document.getElementById('drawer-btn-view-issues');
    const isDev = String(state.user.id || '').trim() === '25101114';
    if (devBtn) {
      if (isDev) {
        devBtn.classList.remove('hidden');
        const openCount = (state.issues || []).filter(x => x.status !== 'resolved').length;
        const badgeEl = document.getElementById('dev-issues-badge');
        if (badgeEl) badgeEl.textContent = String(openCount);
      } else {
        devBtn.classList.add('hidden');
      }
    }
    if (drawerDevBtn) {
      if (isDev) drawerDevBtn.classList.remove('hidden');
      else drawerDevBtn.classList.add('hidden');
    }
    const menuBtnShow = document.getElementById('btn-mobile-menu');
    if (menuBtnShow) menuBtnShow.classList.remove('hidden');

    badge.classList.remove('hidden');
    document.getElementById('user-avatar').textContent = state.user.name.charAt(0);
    document.getElementById('user-display-name').textContent = `${state.user.name} (${state.user.id})`;
    document.getElementById('user-display-group').textContent = state.user.groupOrder
      ? `第 ${state.user.groupOrder} 組`
      : state.user.groupName;

    // Hide "我的組別與上傳報告" tab for teacher account
    if (isTeacherUser()) {
      if (myGroupNavTab) myGroupNavTab.classList.add('hidden');
      if (myGroupPanel && myGroupPanel.classList.contains('active')) {
        const scoresTab = document.getElementById('nav-tab-scores');
        if (scoresTab) scoresTab.click();
      }
    } else {
      if (myGroupNavTab) myGroupNavTab.classList.remove('hidden');
    }

    if (state.user.groupOrder) {
      myTabBadge.textContent = `第 ${state.user.groupOrder} 組`;
      myTabBadge.classList.remove('hidden');
    } else {
      myTabBadge.classList.add('hidden');
    }

    if (isUserAdmin()) {
      adminTag.classList.remove('hidden');
      adminNavTab.classList.remove('hidden');
      const refNavTab = document.getElementById('nav-tab-reflection');
      const refTabBadge = document.getElementById('reflection-tab-badge');
      if (refNavTab) refNavTab.classList.remove('hidden');
      if (refTabBadge) {
        if (!state.reflectionSettings || !state.reflectionSettings.publicOpen) refTabBadge.classList.remove('hidden');
        else refTabBadge.classList.add('hidden');
      }
      if (masterExportBtn) masterExportBtn.classList.remove('hidden');
      if (masterSheetBtn) masterSheetBtn.classList.remove('hidden');
    } else {
      adminTag.classList.add('hidden');
      adminNavTab.classList.add('hidden');
      const refNavTab = document.getElementById('nav-tab-reflection');
      if (refNavTab) refNavTab.classList.remove('hidden');
      if (masterExportBtn) masterExportBtn.classList.add('hidden');
      if (masterSheetBtn) masterSheetBtn.classList.add('hidden');
      if (document.getElementById('tab-admin').classList.contains('active')) {
        document.getElementById('nav-tab-scores').click();
      }
    }
  } else {
    // Not logged in: lock the portal and show mandatory Login Gate
    if (loginGate) loginGate.classList.remove('hidden');
    if (portalMain) portalMain.classList.add('hidden');
    if (syncBtn) syncBtn.classList.add('hidden');
    const reportBtnHide = document.getElementById('btn-report-issue');
    if (reportBtnHide) reportBtnHide.classList.add('hidden');
    const devBtnHide = document.getElementById('btn-view-issues');
    if (devBtnHide) devBtnHide.classList.add('hidden');
    const menuBtnHide = document.getElementById('btn-mobile-menu');
    if (menuBtnHide) menuBtnHide.classList.add('hidden');
    if (typeof closeMobileMenu === 'function' && document.getElementById('mobile-drawer')) closeMobileMenu();

    badge.classList.add('hidden');
    myTabBadge.classList.add('hidden');
    adminTag.classList.add('hidden');
    adminNavTab.classList.add('hidden');
    if (masterExportBtn) masterExportBtn.classList.add('hidden');
      if (masterSheetBtn) masterSheetBtn.classList.add('hidden');
  }
}

// Client-side & Server-side Excel (.xlsx) Export
window.exportAllScoresExcel = async function () {
  if (!isUserAdmin()) {
    showToast('僅限管理員可匯出分數總覽 Excel 檔', 'error');
    return;
  }

  showToast('正在產生「所有組別分數總覽 Excel (.xlsx)」檔案...', 'info');

  if (!state.isStaticMode) {
    try {
      const res = await fetch(`/api/admin/export-excel?adminEmail=${encodeURIComponent(state.user.email)}`, {
        method: 'GET',
        headers: { 'x-admin-email': state.user.email }
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        const dateStr = new Date().toISOString().slice(0, 10);
        a.href = url;
        a.download = `科技文選_所有組別分數總覽表_${dateStr}.xlsx`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
        showToast('已成功匯出並下載「科技文選_所有組別分數總覽表.xlsx」！', 'success');
        return;
      }
    } catch (e) {
      console.warn('Falling back to browser SheetJS export:', e);
    }
  }

  if (window.XLSX) {
    try {
      const wb = window.XLSX.utils.book_new();

      // Sheet 1: 分組報告評分總覽
      const summaryRows = [
        ['科技文選 分組報告評分總覽表（五項指標各 20 分，滿分 100 分）'],
        [`匯出時間：${new Date().toLocaleString('zh-TW')} ｜ 匯出管理員：${state.user.name} (${state.user.id})`],
        [],
        [
          '上台順序',
          '組員姓名',
          '學號',
          '報告題目',
          '參考來源',
          '內容掌握(20)',
          '簡報製作(20)',
          '口語台風(20)',
          '時間問答(20)',
          '團隊表現(20)',
          '總分(100)',
          '評分筆數 / 評語'
        ]
      ];

      state.groups.forEach(g => {
        const hasScore = g.ratingCount > 0;
        const commentsStr = (g.comments || []).map(c => `${c.reviewerName}: ${c.comment}`).join(' | ');
        summaryRows.push([
          g.order,
          g.members.map(m => m.name).join('、'),
          g.members.map(m => m.id).join('、'),
          g.title || '未定',
          g.sourceUrl || '無',
          hasScore ? g.avgScores.content : '',
          hasScore ? g.avgScores.visuals : '',
          hasScore ? g.avgScores.delivery : '',
          hasScore ? g.avgScores.qna : '',
          hasScore ? g.avgScores.teamwork : '',
          hasScore ? g.totalScore : 0,
          `${g.ratingCount} 筆評分${commentsStr ? ' — ' + commentsStr : ''}`
        ]);
      });

      const s = state.classStats;
      summaryRows.push(['平均 (Average)', '', '', '', '', '', '', '', '', '', s.averageScore || 0, '']);
      summaryRows.push(['最高 (Max)', '', '', '', '', '', '', '', '', '', s.maxScore || 0, '']);
      summaryRows.push(['最低 (Min)', '', '', '', '', '', '', '', '', '', s.minScore || 0, '']);

      const ws1 = window.XLSX.utils.aoa_to_sheet(summaryRows);
      window.XLSX.utils.book_append_sheet(wb, ws1, '分組報告評分總覽');

      // Sheet 2: 各組評分明細紀錄
      const ratingRows = [
        ['受評組別', '報告題目', '評分者姓名', '評分者信箱', '評分時間', '內容(20)', '簡報(20)', '口語(20)', '問答(20)', '團隊(20)', '總分(100)', '評語']
      ];
      state.ratings.forEach(r => {
        const grp = state.groups.find(g => g.order === r.groupOrder);
        const sc = r.scores || {};
        const tot =
          Number(sc.content || 0) +
          Number(sc.visuals || 0) +
          Number(sc.delivery || 0) +
          Number(sc.qna || 0) +
          Number(sc.teamwork || 0);
        ratingRows.push([
          `第 ${r.groupOrder} 組`,
          grp ? grp.title : '',
          r.reviewerName || '',
          r.reviewerEmail || '',
          r.timestamp || '',
          sc.content,
          sc.visuals,
          sc.delivery,
          sc.qna,
          sc.teamwork,
          tot,
          r.comment || ''
        ]);
      });
      const ws2 = window.XLSX.utils.aoa_to_sheet(ratingRows);
      window.XLSX.utils.book_append_sheet(wb, ws2, '各組評分明細紀錄');

      // Sheet 3: 學生與管理員帳號密碼雜湊名單
      const accRows = [['所屬組別', '登入帳號 (學號)', '密碼 SHA-256 雜湊值 (Password Hash)', '姓名', '學校 Google 信箱', '角色權限', '狀態']];
      state.accounts.forEach(a => {
        accRows.push([
          a.groupOrder ? `第 ${a.groupOrder} 組` : '未分組',
          a.id,
          a.passwordHash || a.password || '',
          a.name,
          a.email,
          a.isAdmin ? '系統管理員 (Admin)' : '一般學生 (Student)',
          a.active !== false ? '啟用中' : '已停用'
        ]);
      });
      const ws3 = window.XLSX.utils.aoa_to_sheet(accRows);
      window.XLSX.utils.book_append_sheet(wb, ws3, '學生與管理員帳號名單');

      const dateStr = new Date().toISOString().slice(0, 10);
      window.XLSX.writeFile(wb, `科技文選_所有組別分數總覽表_${dateStr}.xlsx`);
      showToast('已成功匯出並下載「科技文選_所有組別分數總覽表.xlsx」！', 'success');
    } catch (err) {
      showToast('匯出 Excel 失敗：' + err.message, 'error');
    }
  }
};

async function fetchPortalData() {
  try {
    const res = await fetch('/api/portal-data');
    if (!res.ok) throw new Error('Static mode fallback');
    const data = await res.json();
    state.isStaticMode = false;
    state.admins = data.admins || ['s25101114@stu.edu.tw'];
    state.criteria = data.criteria || [];
    state.groups = (data.groups || []).map(g => ({
      ...g,
      qrLocalUrl: `./qrcodes/group-${g.order}.png`
    }));
    state.accounts = data.accounts || [];
    state.ratings = data.ratings || [];
    state.classStats = data.classStats || {};
    state.googleResources = data.googleResources || {};
  } catch (err) {
    state.isStaticMode = true;
    const savedStatic = localStorage.getItem('sci_portal_static_db');
    const initRes = await fetch('./initial-db.json');
    const initDb = await initRes.json();

    let workingDb = initDb;
    if (savedStatic) {
      const parsed = JSON.parse(savedStatic);
      const existingOrders = new Set((parsed.groups || []).map(g => Number(g.order)));
      const newGroupMemberIds = new Set();
      for (const ig of initDb.groups || []) {
        if (!existingOrders.has(Number(ig.order))) {
          parsed.groups.push(ig);
          (ig.members || []).forEach(m => newGroupMemberIds.add(String(m.id || '').toLowerCase()));
        }
      }
      if (newGroupMemberIds.size > 0 && Array.isArray(parsed.extraStudents)) {
        parsed.extraStudents = parsed.extraStudents.filter(ex => !newGroupMemberIds.has(String(ex.id || '').toLowerCase()));
      }
      workingDb = parsed;
    }
    // Render immediately so main page appears and loading overlay fades out without hanging
    hydrateStaticState(workingDb);
    // Async background sync with cloud (accounts + portalData)
    Promise.all([mergeCloudAccountsIntoDb(workingDb), fetchCloudPortal()])
      .then(([, cloudPortal]) => {
        mergeCloudPortalIntoDb(workingDb, cloudPortal);
        localStorage.setItem('sci_portal_static_db', JSON.stringify(workingDb));
        hydrateStaticState(workingDb);
        if (state.user) {
          const latest = state.accounts.find(
            a => a.id.toLowerCase() === (state.user.id || '').toLowerCase() || a.email.toLowerCase() === (state.user.email || '').toLowerCase()
          );
          if (latest && latest.active !== false) {
            state.user = latest;
            localStorage.setItem('sci_portal_user', JSON.stringify(latest));
          }
        }
        updateUserTopbar();
        renderAll();
      })
      .catch(e => console.warn('Background cloud sync warning:', e));
  }

  if (state.user) {
    const latest = state.accounts.find(
      a => a.id.toLowerCase() === (state.user.id || '').toLowerCase() || a.email.toLowerCase() === (state.user.email || '').toLowerCase()
    );
    if (latest && latest.active !== false) {
      state.user = latest;
      localStorage.setItem('sci_portal_user', JSON.stringify(latest));
    } else if (latest && latest.active === false) {
      state.user = null;
      localStorage.removeItem('sci_portal_user');
    }
  }

  updateUserTopbar();
  renderAll();
  if (state.user) {
    checkPasswordPolicy(state.user);
  }
}

function renderAll() {
  if (!state.user) return;
  renderCriteriaChips();
  renderClassStats();
  renderMasterTable();
  renderGroupCards();
  renderMyGroupWorkspace();
  renderAdminBackend();
  renderCloudResources();
  renderReflectionTab();
}

// 1. Criteria Chips (5 x 20 pts = 100 pts) — Show current user's group scores only
function renderCriteriaChips() {
  const container = document.getElementById('criteria-chips-list');
  if (!container) return;
  const myGroup =
    state.user && state.user.groupOrder
      ? state.groups.find(g => Number(g.order) === Number(state.user.groupOrder))
      : null;
  const hasScore = Boolean(myGroup && myGroup.ratingCount > 0);

  container.innerHTML = state.criteria
    .map(c => {
      const valText = hasScore
        ? `${Number((myGroup.avgScores || {})[c.key] || 0).toFixed(1)} / ${c.maxScore}分`
        : `— / ${c.maxScore}分`;
      return `
      <span class="criterion-chip">
        <span>${escapeHtml(c.name)}</span>
        <strong>${valText}</strong>
      </span>
    `;
    })
    .join('');
}

function getScoreTierColor(score) {
  const n = Number(score);
  if (isNaN(n)) return '#64748b';
  if (n >= 75) return '#059669'; // 綠（75分以上）
  if (n >= 70) return '#ca8a04'; // 黃（70~74.9分）
  if (n >= 60) return '#ea580c'; // 橘（60~69.9分）
  return '#dc2626';              // 紅（60分以下）
}

// 2. Current Group Report Score & Personal Reflection Score (no class-wide aggregation)
function renderClassStats() {
  const lblEl = document.getElementById('stat-group-report-label');
  const repScoreEl = document.getElementById('stat-group-report-score');
  const repSubEl = document.getElementById('stat-group-report-sub');
  const refScoreEl = document.getElementById('stat-my-reflection-score');
  const refSubEl = document.getElementById('stat-my-reflection-sub');
  if (!repScoreEl || !refScoreEl) return;

  const myGroup =
    state.user && state.user.groupOrder
      ? state.groups.find(g => Number(g.order) === Number(state.user.groupOrder))
      : null;

  if (lblEl) {
    lblEl.textContent = myGroup ? `第 ${myGroup.order} 組報告分數` : '本組報告分數';
  }
  if (!myGroup) {
    repScoreEl.textContent = '無組別';
    repScoreEl.style.color = '#64748b';
    if (repSubEl) repSubEl.textContent = '尚未分配組別';
  } else if (myGroup.ratingCount > 0) {
    repScoreEl.textContent = `${Number(myGroup.totalScore || 0).toFixed(1)} 分`;
    repScoreEl.style.color = getScoreTierColor(myGroup.totalScore);
    if (repSubEl) repSubEl.textContent = `共 ${myGroup.ratingCount} 筆評分`;
  } else {
    repScoreEl.textContent = '尚未評分';
    repScoreEl.style.color = '#64748b';
    if (repSubEl) repSubEl.textContent = '0 筆評分';
  }

  const uid = state.user ? String(state.user.id || '').trim().toLowerCase() : '';
  const mine = uid ? (state.reflections || []).find(r => String(r.userId || '').trim().toLowerCase() === uid) : null;
  if (mine && mine.score !== null && mine.score !== undefined && mine.score !== '') {
    refScoreEl.textContent = `${mine.score} 分`;
    refScoreEl.style.color = getScoreTierColor(mine.score);
    if (refSubEl) refSubEl.textContent = mine.status === 'submitted' ? '已正式繳交' : '草稿';
  } else {
    refScoreEl.textContent = '尚未評分';
    refScoreEl.style.color = '#64748b';
    if (refSubEl) {
      refSubEl.textContent = !mine ? '尚未填寫' : mine.status === 'submitted' ? '已繳交（待評分）' : '草稿（未繳交）';
    }
  }
}

function getFilteredGroups() {
  const q = state.searchQuery.trim().toLowerCase();
  if (!q) return state.groups;
  return state.groups.filter(g => {
    const memberText = g.members.map(m => `${m.name} ${m.id} ${m.email}`).join(' ').toLowerCase();
    return (
      `第${g.order}組`.includes(q) ||
      String(g.order) === q ||
      g.name.toLowerCase().includes(q) ||
      g.title.toLowerCase().includes(q) ||
      memberText.includes(q)
    );
  });
}

function findMyExistingRating(group) {
  if (!state.user || !group || !group.ratings) return null;
  const myEmail = (state.user.email || '').toLowerCase();
  const myAlt = (state.user.altEmail || '').toLowerCase();
  return group.ratings.find(r => {
    const rev = (r.reviewerEmail || '').toLowerCase();
    return rev === myEmail || (myAlt && rev === myAlt);
  });
}

// 3. Master Grading Table
function renderMasterTable() {
  const tbody = document.getElementById('grading-table-body');
  const tfoot = document.getElementById('grading-table-foot');
  const groups = getFilteredGroups();

  tbody.innerHTML = groups
    .map(g => {
      const isMyGroup = state.user && state.user.groupOrder === g.order;
      const myRating = findMyExistingRating(g);
      const memberNames = g.members.map(m => m.name).join('、');
      const memberIds = g.members.map(m => m.id).join('、');
      const hasScore = g.ratingCount > 0;

      const filesHtml = (g.files || [])
        .map(
          f => `
          <a href="${escapeAttr(f.url)}" target="_blank" rel="noopener" class="file-pill" title="開啟已上傳報告：${escapeAttr(f.name)}">
            📄 ${escapeHtml(truncate(f.name, 26))} ↗
          </a>
        `
        )
        .join('');

      const sourceLink =
        g.sourceUrl && g.sourceUrl.startsWith('http')
          ? `<a href="${escapeAttr(g.sourceUrl)}" target="_blank" rel="noopener" class="ext-link">參考連結 ↗</a>`
          : `<span class="score-empty">無</span>`;

      const scoreCell = val =>
        hasScore ? `<span class="score-num">${Number(val).toFixed(1)}</span>` : `<span class="score-empty">—</span>`;

      let myRatingTotal = 0;
      if (myRating && myRating.scores) {
        const ms = myRating.scores;
        myRatingTotal = Number(ms.content || 0) + Number(ms.visuals || 0) + Number(ms.delivery || 0) + Number(ms.qna || 0) + Number(ms.teamwork || 0);
      }

      return `
        <tr class="${isMyGroup ? 'is-my-group' : ''}">
          <td class="col-order">
            <span class="order-badge">${g.order}</span>
          </td>
          <td>
            <div class="member-names">
              <span>${escapeHtml(memberNames)}</span>
              ${isMyGroup ? '<span class="my-group-pill">本組</span>' : ''}
            </div>
            <div class="member-ids">${escapeHtml(memberIds)}</div>
          </td>
          <td class="report-title-cell">
            <div>${escapeHtml(g.title || '未定')}</div>
            ${filesHtml ? `<div class="attached-files-inline">${filesHtml}</div>` : ''}
          </td>
          <td>${sourceLink}</td>
          <td class="col-score">${scoreCell(g.avgScores.content)}</td>
          <td class="col-score">${scoreCell(g.avgScores.visuals)}</td>
          <td class="col-score">${scoreCell(g.avgScores.delivery)}</td>
          <td class="col-score">${scoreCell(g.avgScores.qna)}</td>
          <td class="col-score">${scoreCell(g.avgScores.teamwork)}</td>
          <td class="col-total">
            <span class="total-pill ${hasScore ? '' : 'unscored'}">
              ${hasScore ? g.totalScore.toFixed(1) : '尚未評分'}
            </span>
            <span class="rating-count-sub">${g.ratingCount} 筆評分</span>
          </td>
          <td>
            ${myRating ? `<span class="my-rated-tag">✓ 您已評 ${myRatingTotal} 分</span><br>` : ''}
            <button class="btn ${isMyGroup ? 'btn-outline' : myRating ? 'btn-outline' : 'btn-primary'} btn-sm" onclick="openRateModal(${g.order})">
              ${isMyGroup ? '查看明細' : myRating ? '修改我的評分' : '立即評分'}
            </button>
          </td>
        </tr>
      `;
    })
    .join('');

  // Mobile: simple tap-to-open group list (no spreadsheet-style table)
  const mobileList = document.getElementById('master-mobile-list');
  if (mobileList) {
    mobileList.innerHTML = groups.length
      ? groups
          .map(g => {
            const isMyGroup = state.user && state.user.groupOrder === g.order;
            const myRating = findMyExistingRating(g);
            const hasScore = g.ratingCount > 0;
            return `
              <button type="button" class="master-mobile-item ${isMyGroup ? 'is-my-group' : ''}" onclick="openGroupDetail(${g.order})">
                <span class="order-badge">${g.order}</span>
                <div class="master-mobile-main">
                  <div class="master-mobile-title">${escapeHtml(g.title || '未定')}</div>
                  <div class="master-mobile-sub">${escapeHtml(g.members.map(m => m.name).join('、') || '無組員')}${isMyGroup ? ' <span class="my-group-pill">本組</span>' : ''}${myRating ? ' <span class="my-rated-tag">✓ 已評</span>' : ''}</div>
                </div>
                <div class="master-mobile-score">
                  <span class="total-pill ${hasScore ? '' : 'unscored'}">${hasScore ? g.totalScore.toFixed(1) : '未評'}</span>
                  <span class="rating-count-sub">${g.ratingCount} 筆</span>
                </div>
                <span class="account-mobile-chevron" aria-hidden="true">›</span>
              </button>`;
          })
          .join('')
      : '<p class="score-empty" style="padding:16px; text-align:center;">找不到符合的組別</p>';
  }

  const s = state.classStats;
  tfoot.innerHTML = `
    <tr>
      <td colspan="9">平均 (Average)</td>
      <td class="col-total">${(s.averageScore || 0).toFixed(1)}</td>
      <td></td>
    </tr>
    <tr>
      <td colspan="9">最高 (Max)</td>
      <td class="col-total" style="color: var(--accent);">${(s.maxScore || 0).toFixed(1)}</td>
      <td></td>
    </tr>
    <tr>
      <td colspan="9">最低 (Min)</td>
      <td class="col-total">${(s.minScore || 0).toFixed(1)}</td>
      <td></td>
    </tr>
  `;
}

// 4. Detailed Cards Grid View
function renderGroupCards() {
  const container = document.getElementById('groups-cards-container');
  const groups = getFilteredGroups();

  container.innerHTML = groups
    .map(g => {
      const isMyGroup = state.user && state.user.groupOrder === g.order;
      const myRating = findMyExistingRating(g);
      const memberNames = g.members.map(m => `${m.name} (${m.id})`).join('、');
      const hasScore = g.ratingCount > 0;

      let myRatingTotal = 0;
      if (myRating && myRating.scores) {
        const ms = myRating.scores;
        myRatingTotal = Number(ms.content || 0) + Number(ms.visuals || 0) + Number(ms.delivery || 0) + Number(ms.qna || 0) + Number(ms.teamwork || 0);
      }

      const barsHtml = state.criteria
        .map(c => {
          const val = hasScore ? g.avgScores[c.key] : 0;
          const pct = Math.min(100, Math.round((val / 20) * 100));
          return `
            <div class="bar-row">
              <span>${escapeHtml(c.name)}</span>
              <div class="bar-track">
                <div class="bar-fill" style="width: ${pct}%;"></div>
              </div>
              <span class="bar-val">${hasScore ? val.toFixed(1) : '—'}<small>/20</small></span>
            </div>
          `;
        })
        .join('');

      const filesHtml = (g.files || [])
        .map(
          f => `
          <a href="${escapeAttr(f.url)}" target="_blank" rel="noopener" class="file-pill">
            📄 ${escapeHtml(truncate(f.name, 28))} ↗
          </a>
        `
        )
        .join('');

      return `
        <article class="group-card ${isMyGroup ? 'is-my-group' : ''}">
          <div>
            <div class="group-card-top">
              <div>
                <span class="group-order-pill">第 ${g.order} 組</span>
                ${isMyGroup ? '<span class="my-group-pill" style="margin-left:6px;">您的組別</span>' : ''}
                ${myRating ? `<span class="my-rated-tag" style="margin-left:6px;">✓ 您已評 ${myRatingTotal} 分</span>` : ''}
              </div>
              <div style="text-align:right;">
                <span class="total-pill ${hasScore ? '' : 'unscored'}">
                  ${hasScore ? `${g.totalScore.toFixed(1)} / 100 分` : '尚未評分'}
                </span>
                <span class="rating-count-sub">共 ${g.ratingCount} 人評分</span>
              </div>
            </div>

            <h3 class="group-card-title">${escapeHtml(g.title || '未定')}</h3>
            <p class="group-card-members">組員：${escapeHtml(memberNames)}</p>
            ${filesHtml ? `<div class="attached-files-inline" style="margin-top:8px;">${filesHtml}</div>` : ''}
          </div>

          <div class="card-criteria-bars">
            ${barsHtml}
          </div>

          <div class="group-card-footer">
            <div>
              ${
                g.sourceUrl && g.sourceUrl.startsWith('http')
                  ? `<a href="${escapeAttr(g.sourceUrl)}" target="_blank" rel="noopener" class="ext-link">參考文章 / 簡報來源 ↗</a>`
                  : `<span class="score-empty" style="font-size:12px;">尚未提供參考網址</span>`
              }
            </div>
            <button class="btn ${isMyGroup ? 'btn-outline' : myRating ? 'btn-outline' : 'btn-primary'} btn-sm" onclick="openRateModal(${g.order})">
              ${isMyGroup ? '檢視本組評分明細' : myRating ? '修改我的評分 / 明細' : '線上評分 / 明細'}
            </button>
          </div>
        </article>
      `;
    })
    .join('');
}

// 5. My Group Upload & Report Management Workspace
function renderMyGroupWorkspace() {
  const unauthCard = document.getElementById('my-group-unauth');
  const workspace = document.getElementById('my-group-workspace');

  if (!state.user || !state.user.groupOrder) {
    unauthCard.classList.remove('hidden');
    workspace.classList.add('hidden');
    return;
  }

  const myGroup = state.groups.find(g => g.order === state.user.groupOrder);
  if (!myGroup) {
    unauthCard.classList.remove('hidden');
    workspace.classList.add('hidden');
    return;
  }

  unauthCard.classList.add('hidden');
  workspace.classList.remove('hidden');

  document.getElementById('my-group-order-pill').textContent = `第 ${myGroup.order} 組（上台順序 #${myGroup.order}）`;
  document.getElementById('my-group-heading').textContent = `${myGroup.name} — 報告與簡報上傳管理`;

  document.getElementById('my-group-members-list').innerHTML = myGroup.members
    .map(
      m => `
      <div class="roster-member-chip">
        <strong>${escapeHtml(m.name)} ${m.role === 'admin' ? '<span class="admin-badge-pill">管理員</span>' : ''}</strong>
        <span>學號：${escapeHtml(m.id)} · ${escapeHtml(m.email)}</span>
      </div>
    `
    )
    .join('');

  document.getElementById('input-report-title').value = myGroup.title || '';
  document.getElementById('input-report-source').value = myGroup.sourceUrl || '';

  const hasScore = myGroup.ratingCount > 0;
  document.getElementById('my-group-score-snapshot').innerHTML = `
    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px;">
      <strong>本組目前評分統計（共 ${myGroup.ratingCount} 筆同儕評分）</strong>
      <span class="total-pill ${hasScore ? '' : 'unscored'}">
        ${hasScore ? `${myGroup.totalScore.toFixed(1)} / 100 分` : '尚無評分'}
      </span>
    </div>
    <p style="font-size:12.5px; color:var(--text-secondary);">
      內容掌握：<strong>${hasScore ? myGroup.avgScores.content : '—'}</strong>/20 ·
      簡報製作：<strong>${hasScore ? myGroup.avgScores.visuals : '—'}</strong>/20 ·
      口語台風：<strong>${hasScore ? myGroup.avgScores.delivery : '—'}</strong>/20 ·
      時間問答：<strong>${hasScore ? myGroup.avgScores.qna : '—'}</strong>/20 ·
      團隊表現：<strong>${hasScore ? myGroup.avgScores.teamwork : '—'}</strong>/20
    </p>
  `;

  const filesContainer = document.getElementById('my-group-files-list');
  const files = myGroup.files || [];
  if (files.length === 0) {
    filesContainer.innerHTML = `
      <div class="file-item-card" style="background:#fef2f2; border:1.5px solid #ef4444;">
        <div class="file-item-meta">
          <span class="file-item-name" style="color:#dc2626; font-weight:700;">⚠️ 目前尚未上傳簡報檔案</span>
          <span class="file-item-sub" style="color:#b91c1c;">請盡快使用上方上傳區選擇 PDF 或 PPTX 簡報上傳。</span>
        </div>
      </div>
    `;
  } else {
    filesContainer.innerHTML = files
      .map(f => {
        const badge = getFileTypeMeta(f.name);
        return `
        <div class="file-item-card" style="background:#ecfdf5; border:1.5px solid #10b981; align-items:center;">
          <div style="display:flex; align-items:center; gap:12px; flex:1; min-width:0;">
            <div style="width:42px; height:42px; border-radius:8px; background:${badge.bg}; color:#fff; font-weight:800; font-size:12px; display:flex; align-items:center; justify-content:center; flex-shrink:0; letter-spacing:0.5px;">
              ${badge.ext}
            </div>
            <div class="file-item-meta" style="min-width:0;">
              <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                <span style="background:#10b981; color:#fff; font-size:11px; font-weight:700; padding:2px 8px; border-radius:999px; white-space:nowrap;">✅ 已上傳</span>
                <span class="file-item-name" style="color:#065f46; font-weight:700; word-break:break-all;">${escapeHtml(f.name)}</span>
              </div>
              <span class="file-item-sub" style="color:#047857;">
                類型：${badge.label} · 上傳者：${escapeHtml(f.uploadedBy || '組員')}
              </span>
            </div>
          </div>
          <div style="display:flex; gap:6px; flex-shrink:0; flex-wrap:wrap;">
            <a href="${escapeAttr(f.url)}" target="_blank" rel="noopener" class="btn btn-outline btn-sm" style="white-space:nowrap; background:#fff;">開啟 / 下載 ↗</a>
            <button type="button" class="btn btn-primary btn-sm" style="white-space:nowrap;" onclick="document.getElementById('input-report-file').click()">
              🔄 重新上傳
            </button>
            <button type="button" class="btn-danger-sm" style="white-space:nowrap;" onclick="deleteMyGroupFile(${myGroup.order}, '${escapeAttr(f.id)}', '${escapeAttr(f.name)}')">
              🗑️ 移除
            </button>
          </div>
        </div>
      `;
      })
      .join('');
  }
}

window.deleteMyGroupFile = async function (groupOrder, fileId, fileName) {
  if (!state.user) return;
  const confirmed = confirm(`確定要移除已上傳的檔案「${fileName}」嗎？\n\n移除後將從本組報告清單中刪除，需要時可再重新上傳。`);
  if (!confirmed) return;

  if (state.isStaticMode) {
    showToast('正在從雲端移除檔案...', 'info');
    try {
      await portalCloudRequest({ action: 'deleteFile', groupOrder: Number(groupOrder), fileId });
      renderAll();
      showToast(`已移除檔案「${fileName}」`, 'success');
    } catch (err) {
      showToast('移除失敗：' + friendlyCloudError(err), 'error');
    }
    return;
  }

  try {
    const res = await fetch(`/api/groups/${groupOrder}/files/${encodeURIComponent(fileId)}`, {
      method: 'DELETE'
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || '移除失敗', 'error');
      return;
    }
    await fetchPortalData();
    showToast(`已成功移除檔案「${fileName}」`, 'success');
  } catch (err) {
    showToast('移除失敗：' + err.message, 'error');
  }
};

// ==================== 6. ADMIN BACKEND & ACCOUNT MANAGEMENT ====================
function renderAdminBackend() {
  if (!isUserAdmin()) return;

  const totalFiles = state.groups.reduce((acc, g) => acc + (g.files ? g.files.length : 0), 0);
  const kpiStrip = document.getElementById('admin-kpi-strip');
  kpiStrip.innerHTML = `
    <div class="admin-kpi-card">
      <div class="admin-kpi-label">系統總帳號數</div>
      <div class="admin-kpi-val">${state.accounts.length} <small style="font-size:13px;font-weight:500;">位學生</small></div>
    </div>
    <div class="admin-kpi-card">
      <div class="admin-kpi-label">系統管理員數</div>
      <div class="admin-kpi-val" style="color:#b45309;">${state.accounts.filter(a => a.isAdmin).length} <small style="font-size:13px;font-weight:500;">位管理員</small></div>
    </div>
    <div class="admin-kpi-card">
      <div class="admin-kpi-label">已收到評分組數 / 總組數</div>
      <div class="admin-kpi-val">${state.classStats.scoredGroupsCount || 0} / ${state.groups.length} <small style="font-size:13px;font-weight:500;">組</small></div>
    </div>
    <div class="admin-kpi-card">
      <div class="admin-kpi-label">已上傳簡報與連結數</div>
      <div class="admin-kpi-val" style="color:var(--accent);">${totalFiles} <small style="font-size:13px;font-weight:500;">份檔案</small></div>
    </div>
  `;

  const q = state.adminAccountSearch.trim().toLowerCase();
  const filteredAccounts = state.accounts.filter(a => {
    if (!q) return true;
    return (
      a.name.toLowerCase().includes(q) ||
      a.id.toLowerCase().includes(q) ||
      a.email.toLowerCase().includes(q) ||
      (a.groupName || '').toLowerCase().includes(q)
    );
  });

  const accTbody = document.getElementById('admin-accounts-tbody');
  accTbody.innerHTML = filteredAccounts
    .map(acc => {
      const targetRank = getAccountRank(acc);
      const isPrimaryAdmin = targetRank === 2;
      const isSelf =
        state.user &&
        (acc.email.toLowerCase() === (state.user.email || '').toLowerCase() ||
          acc.id.toLowerCase() === (state.user.id || '').toLowerCase());
      const canManage = isSelf || canManageOtherAccount(acc);

      const roleBadgeHtml =
        targetRank === 2
          ? '<span class="admin-badge-pill" style="white-space:nowrap; background:#fef3c7; color:#92400e; border:1px solid #f59e0b;">👑 最高管理員</span>'
          : targetRank === 1
          ? '<span class="admin-badge-pill" style="white-space:nowrap;">🛡️ 一般管理員</span>'
          : '<span class="role-pill-student" style="white-space:nowrap;">一般學生 (Student)</span>';

      return `
        <tr>
          <td style="white-space:nowrap;">
            <span class="group-order-pill" style="white-space:nowrap;">${acc.id === 'teacher' ? '授課老師' : acc.groupOrder ? `第 ${acc.groupOrder} 組` : '未分組'}</span>
          </td>
          <td style="white-space:nowrap;">
            <strong>${escapeHtml(acc.name)}</strong>${isSelf ? ' <span class="my-group-pill">您</span>' : ''}
          </td>
          <td style="font-family:var(--font-mono); font-weight:700; white-space:nowrap;">
            ${escapeHtml(acc.id)}
          </td>
          <td style="font-family:var(--font-mono); font-size:12.5px; color:var(--text-secondary); white-space:nowrap;">
            ${escapeHtml(acc.email)}
          </td>
          <td style="white-space:nowrap;">
            ${roleBadgeHtml}
          </td>
          <td style="white-space:nowrap;">
            ${
              acc.active !== false
                ? '<span class="status-pill-active" style="white-space:nowrap;">啟用中</span>'
                : '<span class="status-pill-disabled" style="white-space:nowrap;">已停用</span>'
            }
          </td>
          <td style="white-space:nowrap;">
            <div style="display:flex; gap:6px; align-items:center; flex-wrap:nowrap;">
              ${
                !canManage
                  ? `<span style="font-size:12px; color:var(--text-muted); padding:4px 8px; background:#f1f5f9; border-radius:6px; white-space:nowrap;">🔒 ${targetRank === 2 ? '最高管理員（不可修改）' : '同階級管理員（不可修改）'}</span>`
                  : `<button type="button" class="btn btn-outline btn-sm" style="white-space:nowrap;" onclick="populateAdminEditAccount('${escapeAttr(acc.email)}')">
                      編輯 / 重設密碼
                    </button>
                    ${
                      !isPrimaryAdmin && !isSelf
                        ? `<button type="button" class="btn btn-outline btn-sm" style="white-space:nowrap;" onclick="toggleAccountAdminRole('${escapeAttr(acc.email)}')">
                            ${acc.isAdmin ? '移除管理員權限' : '設為一般管理員'}
                          </button>
                          <button type="button" class="btn-danger-sm" style="white-space:nowrap;" onclick="deleteAdminAccount('${escapeAttr(acc.email)}')">
                            刪除
                          </button>`
                        : `<span style="font-size:11.5px; color:var(--text-muted); padding:4px 6px; white-space:nowrap;">${acc.id === 'teacher' ? '預設老師管理員' : isPrimaryAdmin ? '預設主管理員' : '目前登入帳號'}</span>`
                    }`
              }
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  // Mobile: simple tap-to-view account list (no spreadsheet-style table)
  state.adminFilteredAccounts = filteredAccounts;
  const mobileList = document.getElementById('admin-accounts-mobile-list');
  if (mobileList) {
    mobileList.innerHTML = filteredAccounts.length
      ? filteredAccounts
          .map((acc, i) => {
            const rank = getAccountRank(acc);
            const groupLabel = acc.id === 'teacher' ? '授課老師' : acc.groupOrder ? `第 ${acc.groupOrder} 組` : '未分組';
            const roleIcon = rank === 2 ? '👑' : rank === 1 ? '🛡️' : '';
            return `
              <button type="button" class="account-mobile-item" onclick="openAccountDetail(${i})">
                <div class="account-mobile-avatar">${escapeHtml((acc.name || '?').charAt(0))}</div>
                <div class="account-mobile-main">
                  <div class="account-mobile-name">${escapeHtml(acc.name)} ${roleIcon}${acc.active === false ? ' <span class="status-pill-disabled">已停用</span>' : ''}</div>
                  <div class="account-mobile-sub">${escapeHtml(acc.id)} · ${groupLabel}</div>
                </div>
                <span class="account-mobile-chevron" aria-hidden="true">›</span>
              </button>`;
          })
          .join('')
      : '<p class="score-empty" style="padding:16px; text-align:center;">找不到符合的帳號</p>';
  }

  const grpTbody = document.getElementById('admin-groups-tbody');
  grpTbody.innerHTML = state.groups
    .map(g => {
      const membersStr = g.members.map(m => `${m.name}(${m.id})`).join('、');
      const filesListHtml = (g.files || [])
        .map(
          f => `
          <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; margin-bottom:4px;">
            <a href="${escapeAttr(f.url)}" target="_blank" rel="noopener" class="file-pill">
              📄 ${escapeHtml(truncate(f.name, 22))} ↗
            </a>
            <button type="button" class="btn-danger-sm" style="padding:1px 6px; font-size:11px;" onclick="adminDeleteGroupFile(${g.order}, '${escapeAttr(f.id)}')">
              移除
            </button>
          </div>
        `
        )
        .join('');

      return `
        <tr>
          <td class="col-order"><span class="order-badge">${g.order}</span></td>
          <td style="font-size:12.5px;">${escapeHtml(membersStr || '無組員')}</td>
          <td>
            <input type="text" class="admin-inline-input" id="admin-grp-title-${g.order}" value="${escapeAttr(g.title || '')}" />
          </td>
          <td>
            <input type="text" class="admin-inline-input" id="admin-grp-source-${g.order}" value="${escapeAttr(g.sourceUrl || '')}" placeholder="https://..." />
          </td>
          <td>
            ${filesListHtml || '<div style="font-size:12px;color:var(--text-muted);margin-bottom:4px;">尚未上傳簡報</div>'}
            <button type="button" class="btn btn-outline btn-sm" onclick="triggerAdminProxyUpload(${g.order})">
              + 代傳簡報檔案
            </button>
          </td>
          <td>
            <button type="button" class="btn btn-primary btn-sm" onclick="adminSaveGroupInfo(${g.order})">
              儲存並同步
            </button>
          </td>
        </tr>
      `;
    })
    .join('');

  const filterOrder = state.adminRatingGroupFilter ? Number(state.adminRatingGroupFilter) : null;
  const filteredRatings = state.ratings.filter(r => (!filterOrder ? true : r.groupOrder === filterOrder));

  const ratingsTbody = document.getElementById('admin-ratings-tbody');
  if (filteredRatings.length === 0) {
    ratingsTbody.innerHTML = `
      <tr>
        <td colspan="11" style="text-align:center; padding:24px; color:var(--text-muted);">
          沒有符合篩選條件的評分紀錄
        </td>
      </tr>
    `;
  } else {
    ratingsTbody.innerHTML = filteredRatings
      .map(r => {
        const s = r.scores || {};
        const tot =
          Number(s.content || 0) +
          Number(s.visuals || 0) +
          Number(s.delivery || 0) +
          Number(s.qna || 0) +
          Number(s.teamwork || 0);
        return `
          <tr>
            <td><span class="group-order-pill">第 ${r.groupOrder} 組</span></td>
            <td>
              <strong>${escapeHtml(r.reviewerName)}</strong>
              <div class="member-ids">${escapeHtml(r.reviewerEmail)}</div>
            </td>
            <td style="font-size:12px; color:var(--text-muted);">${escapeHtml(r.timestamp)}</td>
            <td class="col-score">${s.content}</td>
            <td class="col-score">${s.visuals}</td>
            <td class="col-score">${s.delivery}</td>
            <td class="col-score">${s.qna}</td>
            <td class="col-score">${s.teamwork}</td>
            <td class="col-total"><span class="total-pill">${tot}</span></td>
            <td style="max-width:200px; font-size:12.5px;">${escapeHtml(r.comment || '—')}</td>
            <td>
              <button type="button" class="btn-danger-sm" onclick="adminDeleteRating('${escapeAttr(r.id)}')">
                刪除此筆
              </button>
            </td>
          </tr>
        `;
      })
      .join('');
  }
}

window.populateAdminEditAccount = function (email) {
  const acc = state.accounts.find(a => a.email.toLowerCase() === email.toLowerCase());
  if (!acc) return;

  const isSelf =
    state.user &&
    (acc.email.toLowerCase() === (state.user.email || '').toLowerCase() ||
      acc.id.toLowerCase() === (state.user.id || '').toLowerCase());
  if (!isSelf && !canManageOtherAccount(acc)) {
    showToast('權限限制：僅能修改自己或較低階級帳號的資料。', 'error');
    return;
  }

  document.getElementById('admin-account-form-title').textContent = `編輯帳號：${acc.name} (${acc.id})`;
  document.getElementById('admin-acc-original-email').value = acc.email;
  document.getElementById('admin-acc-id').value = acc.id;
  const pwdInput = document.getElementById('admin-acc-password');
  pwdInput.value = '';
  pwdInput.placeholder = '留空代表保持原雜湊密碼不變，或輸入新明文密碼以重設';
  document.getElementById('admin-acc-name').value = acc.name;
  document.getElementById('admin-acc-email').value = acc.email;
  document.getElementById('admin-acc-group').value = acc.groupOrder ? String(acc.groupOrder) : '';
  document.getElementById('admin-acc-role').value = acc.isAdmin ? 'admin' : 'student';
  document.getElementById('admin-acc-active').value = acc.active !== false ? 'true' : 'false';

  document.getElementById('btn-admin-save-acc').textContent = '更新帳號與密碼設定';
  openModal('modal-admin-account');
};

function resetAdminAccountForm() {
  document.getElementById('admin-account-form-title').textContent = '新增學生 / 管理員帳號';
  document.getElementById('admin-acc-original-email').value = '';
  document.getElementById('admin-acc-id').value = '';
  const pwdInput = document.getElementById('admin-acc-password');
  pwdInput.value = '';
  pwdInput.placeholder = '留空自動隨機生成 8 碼並以 SHA-256 Hash 存入 JSON';
  document.getElementById('admin-acc-name').value = '';
  document.getElementById('admin-acc-email').value = '';
  document.getElementById('admin-acc-group').value = '';
  document.getElementById('admin-acc-role').value = 'student';
  document.getElementById('admin-acc-active').value = 'true';
  document.getElementById('btn-admin-save-acc').textContent = '儲存帳號與密碼設定';
}

async function upsertStaticAccount(originalEmail, payload) {
  const cleanId = String(payload.id).trim();
  const cleanName = String(payload.name).trim();
  const cleanEmail = String(payload.email || `s${cleanId}@stu.edu.tw`).trim().toLowerCase();
  const targetRole = payload.role === 'admin' ? 'admin' : 'student';
  const targetGroupOrder = payload.groupOrder ? Number(payload.groupOrder) : null;
  const targetActive = payload.active !== false;

  let existingHash = '';
  if (originalEmail) {
    const orig = originalEmail.toLowerCase();
    const existingAcc = state.accounts.find(a => a.email.toLowerCase() === orig);
    if (existingAcc) {
      existingHash = existingAcc.passwordHash || existingAcc.password || '';
    }
    state.groups.forEach(g => {
      g.members = g.members.filter(m => m.email.toLowerCase() !== orig);
    });
    state.extraStudents = (state.extraStudents || []).filter(m => m.email.toLowerCase() !== orig);
    state.admins = (state.admins || []).filter(a => a.toLowerCase() !== orig && a.toLowerCase() !== cleanEmail);
  }

  let plainOrHash = payload.password && String(payload.password).trim() ? String(payload.password).trim() : '';
  if (!plainOrHash) {
    plainOrHash = existingHash || generateRandomPasswordClient(8);
  }
  const hashedPassword = await hashPasswordClient(plainOrHash);

  if (targetRole === 'admin' && !state.admins.some(a => a.toLowerCase() === cleanEmail)) {
    state.admins.push(cleanEmail);
  }

  const memberObj = {
    id: cleanId,
    name: cleanName,
    email: cleanEmail,
    password: hashedPassword,
    passwordHash: hashedPassword,
    role: targetRole,
    active: targetActive
  };

  if (targetGroupOrder) {
    const grp = state.groups.find(g => g.order === targetGroupOrder);
    if (grp) grp.members.push(memberObj);
  } else {
    state.extraStudents = state.extraStudents || [];
    state.extraStudents.push({ ...memberObj, groupOrder: null });
  }

  saveStaticDb();
  await postAccountToCloud({
    action: 'upsertAccount',
    originalEmail: originalEmail || cleanEmail,
    account: { ...memberObj, groupOrder: targetGroupOrder }
  });
  return { memberObj, plainGenerated: !plainOrHash.startsWith('sha256$') ? plainOrHash : '' };
}

window.toggleAccountAdminRole = async function (email) {
  if (!isUserAdmin()) return;
  const acc = state.accounts.find(a => a.email.toLowerCase() === email.toLowerCase());
  if (!acc) return;

  const newRole = acc.isAdmin ? 'student' : 'admin';

  if (state.isStaticMode) {
    await upsertStaticAccount(acc.email, {
      id: acc.id,
      name: acc.name,
      email: acc.email,
      password: acc.passwordHash || acc.password,
      groupOrder: acc.groupOrder,
      role: newRole,
      active: acc.active
    });
    renderAll();
    showToast(`已將「${acc.name}」的角色更新為 ${newRole === 'admin' ? '一般管理員' : '一般學生'}！`, 'success');
    return;
  }

  try {
    const res = await fetch(`/api/admin/accounts/${encodeURIComponent(acc.email)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-email': state.user.email
      },
      body: JSON.stringify({
        id: acc.id,
        name: acc.name,
        email: acc.email,
        password: acc.passwordHash || acc.password,
        groupOrder: acc.groupOrder,
        role: newRole,
        active: acc.active
      })
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || '權限變更失敗', 'error');
      return;
    }
    await fetchPortalData();
    showToast(`已將「${acc.name}」的角色更新為 ${newRole === 'admin' ? '一般管理員' : '一般學生'}！`, 'success');
  } catch (err) {
    showToast('操作失敗：' + err.message, 'error');
  }
};

window.deleteAdminAccount = async function (email) {
  if (!isUserAdmin()) return;
  const acc = state.accounts.find(a => a.email.toLowerCase() === email.toLowerCase());
  if (!acc) return;
  if (!confirm(`確定要刪除帳號「${acc.name} (${acc.id})」嗎？此操作也會同步更新分組名單。`)) return;

  if (state.isStaticMode) {
    const target = acc.email.toLowerCase();
    state.groups.forEach(g => {
      g.members = g.members.filter(m => m.email.toLowerCase() !== target);
    });
    state.extraStudents = (state.extraStudents || []).filter(m => m.email.toLowerCase() !== target);
    state.admins = (state.admins || []).filter(a => a.toLowerCase() !== target);
    saveStaticDb();
    await postAccountToCloud({ action: 'deleteAccount', email: acc.email });
    renderAll();
    showToast(`已刪除帳號 ${acc.name} (${acc.id})`, 'success');
    return;
  }

  try {
    const res = await fetch(`/api/admin/accounts/${encodeURIComponent(acc.email)}`, {
      method: 'DELETE',
      headers: { 'x-admin-email': state.user.email }
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || '刪除失敗', 'error');
      return;
    }
    await fetchPortalData();
    showToast(`已刪除帳號 ${acc.name} (${acc.id})`, 'success');
  } catch (err) {
    showToast('刪除失敗：' + err.message, 'error');
  }
};

window.adminSaveGroupInfo = async function (groupOrder) {
  if (!isUserAdmin()) return;
  const title = document.getElementById(`admin-grp-title-${groupOrder}`).value;
  const sourceUrl = document.getElementById(`admin-grp-source-${groupOrder}`).value;

  if (state.isStaticMode) {
    try {
      await portalCloudRequest({ action: 'updateGroupInfo', groupOrder: Number(groupOrder), title: title.trim(), sourceUrl: sourceUrl.trim() });
      await callGasWebApp({ action: 'updateInfo', groupOrder, title: title.trim(), sourceUrl: sourceUrl.trim() });
      renderAll();
      showToast(`已更新第 ${groupOrder} 組報告資訊！`, 'success');
    } catch (err) {
      showToast('儲存失敗：' + friendlyCloudError(err), 'error');
    }
    return;
  }

  try {
    const res = await fetch(`/api/groups/${groupOrder}/info`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, sourceUrl })
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || '儲存失敗', 'error');
      return;
    }
    await fetchPortalData();
    showToast(`已更新第 ${groupOrder} 組報告資訊並同步至 Google 試算表！`, 'success');
  } catch (err) {
    showToast('儲存失敗：' + err.message, 'error');
  }
};

window.triggerAdminProxyUpload = function (groupOrder) {
  state.adminProxyUploadGroupOrder = groupOrder;
  const input = document.getElementById('admin-proxy-file-input');
  input.value = '';
  input.click();
};

window.adminDeleteGroupFile = async function (groupOrder, fileId) {
  if (!isUserAdmin()) return;
  if (!confirm(`確定要移除第 ${groupOrder} 組的這份簡報檔案紀錄嗎？`)) return;

  if (state.isStaticMode) {
    try {
      await portalCloudRequest({ action: 'deleteFile', groupOrder: Number(groupOrder), fileId });
      renderAll();
      showToast(`已移除第 ${groupOrder} 組的檔案`, 'success');
    } catch (err) {
      showToast('移除失敗：' + friendlyCloudError(err), 'error');
    }
    return;
  }

  try {
    const res = await fetch(`/api/admin/groups/${groupOrder}/files/${encodeURIComponent(fileId)}`, {
      method: 'DELETE',
      headers: { 'x-admin-email': state.user.email }
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || '移除失敗', 'error');
      return;
    }
    await fetchPortalData();
    showToast(`已移除第 ${groupOrder} 組的檔案紀錄`, 'success');
  } catch (err) {
    showToast('移除失敗：' + err.message, 'error');
  }
};

window.adminDeleteRating = async function (ratingId) {
  if (!isUserAdmin()) return;
  if (!confirm('確定要刪除此筆評分紀錄嗎？刪除後將自動重算該組平均分數並同步至 Google 試算表總表。')) return;

  if (state.isStaticMode) {
    try {
      await portalCloudRequest({ action: 'deleteRating', ratingId });
      renderAll();
      showToast('已刪除此筆評分紀錄並重新計算總分！', 'success');
    } catch (err) {
      showToast('刪除失敗：' + friendlyCloudError(err), 'error');
    }
    return;
  }

  try {
    const res = await fetch(`/api/admin/ratings/${encodeURIComponent(ratingId)}`, {
      method: 'DELETE',
      headers: { 'x-admin-email': state.user.email }
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || '刪除失敗', 'error');
      return;
    }
    await fetchPortalData();
    showToast('已刪除此筆評分紀錄並重新同步總表！', 'success');
  } catch (err) {
    showToast('刪除失敗：' + err.message, 'error');
  }
};

// 7. Grading Form Responder Links Only (No QR Codes, No Sheets, No Folders)
function renderCloudResources() {
  const container = document.getElementById('cloud-resources-list');

  const groupCardsHtml = state.groups
    .map(g => {
      const membersStr = g.members.map(m => `${m.name}(${m.id})`).join('、');
      const formUrl = g.formUrl || '#';

      return `
        <div class="cloud-card" style="background: var(--bg-surface);">
          <div>
            <span class="cloud-card-type">第 ${g.order} 組（${escapeHtml(g.name)}）</span>
            <div class="cloud-card-title" style="margin-top:4px;">${escapeHtml(g.title || '未定')}</div>
            <div style="font-size:12px; color:var(--text-secondary); margin-top:4px;">
              組員：${escapeHtml(membersStr)}
            </div>
          </div>
          <div style="margin-top:8px;">
            <a href="${escapeAttr(formUrl)}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">
              📝 開啟第 ${g.order} 組評分表單 ↗
            </a>
          </div>
        </div>
      `;
    })
    .join('');

  container.innerHTML = groupCardsHtml;
}

// 8. Authenticate with Student ID + Password (verifies SHA-256 password hash)
async function performLogin(studentId, password) {
  const errEl = document.getElementById('gate-login-error');
  if (errEl) errEl.classList.add('hidden');
  const q = (studentId || '').trim().toLowerCase();
  const pwd = (password || '').trim();

  if (state.isStaticMode) {
    const matched = state.accounts.find(
      acc =>
        acc.id.toLowerCase() === q ||
        `s${acc.id.toLowerCase()}` === q ||
        acc.email.toLowerCase() === q
    );

    if (!matched) {
      if (errEl) {
        errEl.textContent = '找不到對應的學號，請確認輸入的學號是否正確（例如：25101114）。';
        errEl.classList.remove('hidden');
      }
      return;
    }

    const isValid = await verifyPasswordClient(pwd, matched.passwordHash || matched.password);
    if (!isValid) {
      if (errEl) {
        errEl.textContent = '密碼錯誤，請確認您的 8 碼隨機密碼是否輸入正確（注意大小寫）。';
        errEl.classList.remove('hidden');
      }
      return;
    }

    if (matched.active === false) {
      if (errEl) {
        errEl.textContent = '此帳號目前已被管理員停用。';
        errEl.classList.remove('hidden');
      }
      return;
    }

    saveUser(matched);
    document.getElementById('gate-input-password').value = '';
    if (matched.isAdmin || matched.role === 'admin') {
      showToast(`歡迎管理員 ${matched.name} (${matched.id}) 登入！已解鎖「管理員後台與帳號管理」`, 'success');
    } else {
      showToast(`歡迎登入！${matched.name}（第 ${matched.groupOrder || '—'} 組）`, 'success');
    }
    checkPasswordPolicy(matched);
    return;
  }

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId: q, password: pwd })
    });
    const data = await res.json();
    if (!res.ok) {
      if (errEl) {
        errEl.textContent = data.error || '登入失敗';
        errEl.classList.remove('hidden');
      }
      return;
    }

    saveUser(data.user);
    document.getElementById('gate-input-password').value = '';

    if (data.user.isAdmin || data.user.role === 'admin') {
      showToast(`歡迎管理員 ${data.user.name} (${data.user.id}) 登入！已解鎖「管理員後台與帳號管理」`, 'success');
    } else {
      showToast(`歡迎登入！${data.user.name}（第 ${data.user.groupOrder || '—'} 組）`, 'success');
    }
    checkPasswordPolicy(data.user);
  } catch (err) {
    if (errEl) {
      errEl.textContent = '網路連線異常：' + err.message;
      errEl.classList.remove('hidden');
    }
  }
}

// 8b. Check First-Login Password Change & 180-Day Password Policy
const PASSWORD_EXPIRE_DAYS = 180;

function checkPasswordPolicy(user) {
  if (!user) return;
  const modal = document.getElementById('modal-password-policy');
  if (!modal) return;

  const titleEl = document.getElementById('pwd-policy-title');
  const subEl = document.getElementById('pwd-policy-subtitle');
  const lastDateEl = document.getElementById('pwd-policy-last-date');
  const keepBtn = document.getElementById('btn-keep-old-password');
  const errEl = document.getElementById('pwd-policy-error');

  if (errEl) errEl.classList.add('hidden');
  document.getElementById('policy-new-password').value = '';
  document.getElementById('policy-confirm-password').value = '';

  const updatedAt = user.passwordUpdatedAt;
  if (!updatedAt) {
    // First-time login: automatically prompt to change initial password
    titleEl.textContent = `歡迎 ${user.name} — 首次登入請修改初始密碼`;
    subEl.textContent = '為保護您的帳號安全，新登入進來請先設定個人專屬密碼（系統將保存修改日期，並每 180 天定期詢問）。';
    lastDateEl.textContent = '📅 最後修改密碼日期：尚未修改（首次登入）';
    keepBtn.classList.add('hidden');
    openModal('modal-password-policy');
    return;
  }

  const lastTime = new Date(updatedAt).getTime();
  const daysElapsed = (Date.now() - lastTime) / (1000 * 60 * 60 * 24);
  if (daysElapsed >= PASSWORD_EXPIRE_DAYS) {
    const formattedDate = new Date(updatedAt).toLocaleDateString('zh-TW');
    titleEl.textContent = '密碼已滿 180 天 — 請選擇沿用或修改密碼';
    subEl.textContent = '距離您上次修改或確認密碼已達 180 天，您可選擇設定新密碼，或直接沿用舊密碼並刷新 180 天有效期。';
    lastDateEl.textContent = `📅 最後修改密碼日期：${formattedDate}（已過 ${Math.floor(daysElapsed)} 天）`;
    keepBtn.classList.remove('hidden');
    openModal('modal-password-policy');
  }
}

async function applyPasswordPolicyUpdate(action, newPassword = '') {
  if (!state.user) return;
  const errEl = document.getElementById('pwd-policy-error');
  if (errEl) errEl.classList.add('hidden');

  if (action === 'change') {
    const p1 = String(newPassword || '').trim();
    const p2 = String(document.getElementById('policy-confirm-password').value || '').trim();
    if (p1.length < 6) {
      if (errEl) {
        errEl.textContent = '新密碼長度至少需要 6 個字元。';
        errEl.classList.remove('hidden');
      }
      return;
    }
    if (p1 !== p2) {
      if (errEl) {
        errEl.textContent = '兩次輸入的新密碼不一致，請重新確認。';
        errEl.classList.remove('hidden');
      }
      return;
    }
  }

  const nowIso = new Date().toISOString();

  if (state.isStaticMode) {
    const newHash = action === 'change' ? await hashPasswordClient(newPassword) : (state.user.passwordHash || state.user.password);
    const targetEmail = (state.user.email || '').toLowerCase();
    const targetId = (state.user.id || '').toLowerCase();

    for (const g of state.groups) {
      for (const m of g.members || []) {
        if (m.email.toLowerCase() === targetEmail || m.id.toLowerCase() === targetId) {
          m.password = newHash;
          m.passwordHash = newHash;
          m.passwordUpdatedAt = nowIso;
        }
      }
    }
    for (const ex of state.extraStudents || []) {
      if (ex.email.toLowerCase() === targetEmail || ex.id.toLowerCase() === targetId) {
        ex.password = newHash;
        ex.passwordHash = newHash;
        ex.passwordUpdatedAt = nowIso;
      }
    }

    saveStaticDb();
    await postAccountToCloud({
      action: 'updatePassword',
      id: state.user.id,
      email: state.user.email,
      passwordHash: newHash,
      passwordUpdatedAt: nowIso
    });
    const updatedUser = state.accounts.find(
      a => a.email.toLowerCase() === targetEmail || a.id.toLowerCase() === targetId
    );
    if (updatedUser) saveUser(updatedUser);
    closeModal('modal-password-policy');
    showToast(
      action === 'keep'
        ? '已沿用舊密碼，並已同步刷新 180 天有效期至雲端！'
        : '密碼修改成功（已加密同步至雲端，手機與電腦皆可使用新密碼登入）！',
      'success'
    );
    return;
  }

  try {
    const res = await fetch('/api/auth/update-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentId: state.user.id,
        email: state.user.email,
        action,
        newPassword
      })
    });
    const data = await res.json();
    if (!res.ok) {
      if (errEl) {
        errEl.textContent = data.error || '更新密碼失敗';
        errEl.classList.remove('hidden');
      }
      return;
    }
    if (data.user) saveUser(data.user);
    closeModal('modal-password-policy');
    await fetchPortalData();
    showToast(
      action === 'keep'
        ? '已沿用舊密碼，並成功刷新 180 天有效期！'
        : '密碼修改成功（已加密儲存並記錄修改日期，180 天後將再次提醒）！',
      'success'
    );
  } catch (err) {
    if (errEl) {
      errEl.textContent = '網路連線異常：' + err.message;
      errEl.classList.remove('hidden');
    }
  }
}

// Convert 20-point score to 1~5 Google Form level
function score20ToLevel5(score20) {
  const n = Number(score20 || 16);
  if (n <= 5) return Math.max(1, Math.min(5, Math.round(n)));
  return Math.max(1, Math.min(5, Math.round(n / 4)));
}

// 9. Open Rate & Detailed Breakdown Modal for a Group (Google Form 1~5 Linear Scale Style, each 20% = 20 pts)
window.openRateModal = function (groupOrder) {
  if (!state.user) return;
  const group = state.groups.find(g => g.order === Number(groupOrder));
  if (!group) return;

  state.activeRateGroupOrder = group.order;
  document.getElementById('rate-group-order-input').value = group.order;
  document.getElementById('rate-modal-order').textContent = `第 ${group.order} 組`;
  document.getElementById('rate-modal-members').textContent = `組員：${group.members.map(m => `${m.name} (${m.id})`).join('、')}`;
  document.getElementById('rate-modal-title').textContent = group.title || '未定';

  const existingRating = findMyExistingRating(group);
  document.getElementById('rate-identity-tag').textContent = `評分者：${state.user.name} (${state.user.id})`;

  const initialScores = existingRating
    ? existingRating.scores
    : { content: 16, visuals: 16, delivery: 16, qna: 16, teamwork: 16 };

  const statusBannerHtml = existingRating
    ? `<div class="gform-status-banner has-existing">
        <span>✓ 試算表中已有您對此組的評分紀錄（時間：${escapeHtml(existingRating.timestamp)}）</span>
        <span>可直接修改並同步覆寫</span>
      </div>`
    : `<div class="gform-status-banner new-rating">
        <span>📝 尚未對第 ${group.order} 組評分（請點選 1～5 等第，每格 4 分，滿分 20 分）</span>
      </div>`;

  const slidersContainer = document.getElementById('rate-sliders-container');
  slidersContainer.innerHTML =
    statusBannerHtml +
    state.criteria
      .map(c => {
        const val20 = initialScores[c.key] !== undefined ? Number(initialScores[c.key]) : 16;
        const level5 = score20ToLevel5(val20);

        const scaleBtns = [1, 2, 3, 4, 5]
          .map(
            lvl => `
            <button
              type="button"
              class="gform-scale-btn ${lvl === level5 ? 'selected' : ''}"
              id="scale-btn-${c.key}-${lvl}"
              onclick="selectFormScale('${c.key}', ${lvl})"
              title="${lvl} 級分（換算 ${lvl * 4} / 20 分）"
            >
              ${lvl}
            </button>
          `
          )
          .join('');

        return `
          <div class="gform-question-card">
            <div class="gform-q-header">
              <div>
                <span class="gform-q-title">${escapeHtml(c.name)} (${c.weight}) <span class="req">*</span></span>
                <span class="gform-q-en">${escapeHtml(c.en)}</span>
              </div>
              <div class="gform-q-score-readout" id="readout-${c.key}">
                ${level5} 級分（${level5 * 4} / 20 分）
              </div>
            </div>
            <input type="hidden" id="num-score-${c.key}" value="${level5 * 4}" data-level="${level5}" />
            <div class="gform-scale-row">
              <span class="gform-scale-end">待加強 (1)</span>
              <div class="gform-scale-options">
                ${scaleBtns}
              </div>
              <span class="gform-scale-end">極佳 (5)</span>
            </div>
          </div>
        `;
      })
      .join('');

  document.getElementById('rate-comment-input').value = existingRating ? existingRating.comment || '' : '';

  updateLiveRateTotal();

  const isSelfGroup = state.user && state.user.groupOrder === group.order;
  const selfWarn = document.getElementById('rate-self-warning');
  const submitBtn = document.getElementById('btn-submit-rating');
  if (isSelfGroup) {
    selfWarn.classList.remove('hidden');
    submitBtn.disabled = true;
    submitBtn.textContent = '本組組員不可評分自己的組別';
  } else {
    selfWarn.classList.add('hidden');
    submitBtn.disabled = false;
    submitBtn.textContent = existingRating
      ? '🔄 更新我的評分並同步覆寫至 Google 試算表'
      : '✅ 送出評分並同步寫入 Google 試算表';
  }

  document.getElementById('rate-records-count').textContent = `${group.ratingCount} 筆評分`;
  const hasScore = group.ratingCount > 0;

  document.getElementById('rate-breakdown-bars').innerHTML = state.criteria
    .map(c => {
      const avg = hasScore ? group.avgScores[c.key] : 0;
      const pct = Math.min(100, Math.round((avg / 20) * 100));
      return `
        <div class="bar-row">
          <span>${escapeHtml(c.name)}</span>
          <div class="bar-track">
            <div class="bar-fill" style="width: ${pct}%;"></div>
          </div>
          <span class="bar-val">${hasScore ? avg.toFixed(1) : '—'}<small>/20</small></span>
        </div>
      `;
    })
    .join('');

  const recordsTbody = document.getElementById('rate-records-tbody');
  if (!group.ratings || group.ratings.length === 0) {
    recordsTbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align:center; color:var(--text-muted); padding:18px;">
          目前尚無評分紀錄，歡迎成為第一位評分者！
        </td>
      </tr>
    `;
  } else {
    recordsTbody.innerHTML = group.ratings
      .map(r => {
        const s = r.scores;
        const tot = Number(s.content) + Number(s.visuals) + Number(s.delivery) + Number(s.qna) + Number(s.teamwork);
        const isMe =
          state.user &&
          ((r.reviewerEmail || '').toLowerCase() === (state.user.email || '').toLowerCase() ||
            (state.user.altEmail && (r.reviewerEmail || '').toLowerCase() === state.user.altEmail.toLowerCase()));
        return `
          <tr style="${isMe ? 'background:#f0fdfa;' : ''}">
            <td>
              <strong>${escapeHtml(r.reviewerName || r.reviewerEmail.split('@')[0])}</strong>
              ${isMe ? '<span class="my-group-pill" style="margin-left:4px;">您</span>' : ''}
              <div style="font-size:10.5px; color:var(--text-muted);">${escapeHtml(r.reviewerEmail)}</div>
            </td>
            <td>${s.content} <small style="color:var(--text-muted);">(${score20ToLevel5(s.content)})</small></td>
            <td>${s.visuals} <small style="color:var(--text-muted);">(${score20ToLevel5(s.visuals)})</small></td>
            <td>${s.delivery} <small style="color:var(--text-muted);">(${score20ToLevel5(s.delivery)})</small></td>
            <td>${s.qna} <small style="color:var(--text-muted);">(${score20ToLevel5(s.qna)})</small></td>
            <td>${s.teamwork} <small style="color:var(--text-muted);">(${score20ToLevel5(s.teamwork)})</small></td>
            <td><strong>${tot}</strong></td>
          </tr>
        `;
      })
      .join('');
  }

  const commentsFeed = document.getElementById('rate-comments-list');
  const comments = group.comments || [];
  commentsFeed.innerHTML = comments
    .map(
      c => `
      <div class="comment-bubble">
        <strong>${escapeHtml(c.reviewerName)}：</strong>
        <span>${escapeHtml(c.comment)}</span>
      </div>
    `
    )
    .join('');

  openModal('modal-rate');
};

window.selectFormScale = function (key, level5) {
  const numEl = document.getElementById(`num-score-${key}`);
  const readoutEl = document.getElementById(`readout-${key}`);
  if (numEl) {
    numEl.value = level5 * 4;
    numEl.setAttribute('data-level', level5);
  }
  if (readoutEl) {
    readoutEl.textContent = `${level5} 級分（${level5 * 4} / 20 分）`;
  }
  for (let lvl = 1; lvl <= 5; lvl++) {
    const btn = document.getElementById(`scale-btn-${key}-${lvl}`);
    if (btn) {
      if (lvl === level5) btn.classList.add('selected');
      else btn.classList.remove('selected');
    }
  }
  updateLiveRateTotal();
};

function updateLiveRateTotal() {
  let sum = 0;
  state.criteria.forEach(c => {
    const numEl = document.getElementById(`num-score-${c.key}`);
    if (numEl) {
      let val = Number(numEl.value) || 0;
      if (val < 0) val = 0;
      if (val > 20) val = 20;
      sum += val;
    }
  });
  document.getElementById('rate-live-total').textContent = sum;
}

// ==================== EVENT LISTENERS ====================
function bindEvents() {
  // Mandatory Gate Login Form
  const gateForm = document.getElementById('form-gate-login');
  if (gateForm) {
    gateForm.addEventListener('submit', async e => {
      e.preventDefault();
      const studentId = document.getElementById('gate-input-student-id').value;
      const password = document.getElementById('gate-input-password').value;
      await performLogin(studentId, password);
    });
  }

  // First-Login Password Change & 180-Day Password Policy Modal Handlers
  const pwdPolicyForm = document.getElementById('form-password-policy');
  if (pwdPolicyForm) {
    pwdPolicyForm.addEventListener('submit', async e => {
      e.preventDefault();
      const newPwd = document.getElementById('policy-new-password').value;
      await applyPasswordPolicyUpdate('change', newPwd);
    });
  }
  const keepOldPwdBtn = document.getElementById('btn-keep-old-password');
  if (keepOldPwdBtn) {
    keepOldPwdBtn.addEventListener('click', async () => {
      await applyPasswordPolicyUpdate('keep');
    });
  }

  // Logout Button
  const logoutBtn = document.getElementById('btn-logout-user');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      saveUser(null);
      showToast('您已安全登出系統', 'info');
    });
  }

  // Random password generator button in Admin Account Form
  const genPwdBtn = document.getElementById('btn-gen-random-pwd');
  if (genPwdBtn) {
    genPwdBtn.addEventListener('click', () => {
      document.getElementById('admin-acc-password').value = generateRandomPasswordClient(8);
    });
  }

  document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => {
      closeModal(btn.getAttribute('data-close-modal'));
    });
  });

  // Save Google OAuth Client ID & GAS Web App URL
  const oauthForm = document.getElementById('form-admin-oauth-config');
  if (oauthForm) {
    oauthForm.addEventListener('submit', e => {
      e.preventDefault();
      state.googleClientId = document.getElementById('input-google-client-id').value.trim();
      state.gasWebAppUrl = document.getElementById('input-gas-webapp-url').value.trim();
      localStorage.setItem('sci_google_client_id', state.googleClientId);
      localStorage.setItem('sci_gas_webapp_url', state.gasWebAppUrl);
      showToast('已儲存雲端 API 設定！', 'success');
    });
  }

  // Primary Workspace Tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => {
        p.classList.remove('active');
        p.classList.add('hidden');
      });

      btn.classList.add('active');
      const targetId = btn.getAttribute('data-tab');
      const targetPanel = document.getElementById(targetId);
      targetPanel.classList.remove('hidden');
      targetPanel.classList.add('active');

      const filterControls = document.getElementById('scores-filter-controls');
      if (targetId === 'tab-all-scores') {
        filterControls.classList.remove('hidden');
      } else {
        filterControls.classList.add('hidden');
      }
    });
  });

  // Admin Subtabs Navigation
  document.querySelectorAll('.admin-subtab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.admin-subtab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.admin-section').forEach(sec => {
        sec.classList.remove('active');
        sec.classList.add('hidden');
      });

      btn.classList.add('active');
      const secId = btn.getAttribute('data-admin-section');
      const secEl = document.getElementById(secId);
      secEl.classList.remove('hidden');
      secEl.classList.add('active');
    });
  });

  // Open Add Account Modal Button
  const openAddAccBtn = document.getElementById('btn-open-add-account-modal');
  if (openAddAccBtn) {
    openAddAccBtn.addEventListener('click', () => {
      resetAdminAccountForm();
      openModal('modal-admin-account');
    });
  }

  // Admin Account Create / Edit Form Submit
  document.getElementById('form-admin-account').addEventListener('submit', async e => {
    e.preventDefault();
    if (!isUserAdmin()) return;

    const originalEmail = document.getElementById('admin-acc-original-email').value.trim();
    const cleanId = document.getElementById('admin-acc-id').value.trim();
    const payload = {
      id: cleanId,
      password: document.getElementById('admin-acc-password').value.trim(),
      name: document.getElementById('admin-acc-name').value.trim(),
      email: document.getElementById('admin-acc-email').value.trim() || `s${cleanId}@stu.edu.tw`,
      groupOrder: document.getElementById('admin-acc-group').value,
      role: document.getElementById('admin-acc-role').value,
      active: document.getElementById('admin-acc-active').value === 'true'
    };

    const isEdit = Boolean(originalEmail);

    if (state.isStaticMode) {
      const { plainGenerated } = await upsertStaticAccount(originalEmail, payload);
      resetAdminAccountForm();
      closeModal('modal-admin-account');
      renderAll();
      showToast(
        isEdit
          ? `已更新帳號與密碼 SHA-256 雜湊設定${plainGenerated ? `（新密碼：${plainGenerated}）` : ''}！`
          : `已成功新增帳號並儲存 SHA-256 雜湊（明文密碼：${plainGenerated}）！`,
        'success'
      );
      return;
    }

    const url = isEdit
      ? `/api/admin/accounts/${encodeURIComponent(originalEmail)}`
      : '/api/admin/accounts';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'x-admin-email': state.user.email
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || '儲存帳號失敗', 'error');
        return;
      }

      resetAdminAccountForm();
      closeModal('modal-admin-account');
      await fetchPortalData();
      showToast(
        isEdit
          ? '已更新帳號與密碼 SHA-256 雜湊設定！'
          : `已成功新增帳號並儲存 SHA-256 雜湊（明文密碼：${data.plainPassword || payload.password}）！`,
        'success'
      );
    } catch (err) {
      showToast('儲存帳號發生錯誤：' + err.message, 'error');
    }
  });

  document.getElementById('btn-admin-cancel-edit').addEventListener('click', () => {
    resetAdminAccountForm();
  });

  document.getElementById('admin-search-accounts').addEventListener('input', e => {
    state.adminAccountSearch = e.target.value;
    renderAdminBackend();
  });

  document.getElementById('admin-filter-rating-group').addEventListener('change', e => {
    state.adminRatingGroupFilter = e.target.value;
    renderAdminBackend();
  });

  // Admin Proxy File Upload Handler
  const proxyInput = document.getElementById('admin-proxy-file-input');
  proxyInput.addEventListener('change', async () => {
    if (!proxyInput.files || !proxyInput.files[0] || !state.adminProxyUploadGroupOrder) return;
    const groupOrder = state.adminProxyUploadGroupOrder;
    const file = proxyInput.files[0];

    if (state.isStaticMode) {
      showToast(`正在為第 ${groupOrder} 組上傳簡報至 Google Drive...`, 'info');
      try {
        await uploadFileToCloud(Number(groupOrder), file, `管理員代傳 (${state.user.name})`);
        renderAll();
        showToast(`已為第 ${groupOrder} 組上傳簡報「${file.name}」！`, 'success');
      } catch (err) {
        showToast('代傳失敗：' + friendlyCloudError(err), 'error');
      }
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('uploadedBy', `管理員代傳 (${state.user.name})`);

    showToast(`正在為第 ${groupOrder} 組上傳簡報至 Google Drive...`, 'info');
    try {
      const res = await fetch(`/api/groups/${groupOrder}/upload`, {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || '代傳失敗', 'error');
        return;
      }
      await fetchPortalData();
      showToast(`已成功為第 ${groupOrder} 組上傳簡報「${data.file.name}」！`, 'success');
    } catch (err) {
      showToast('代傳錯誤：' + err.message, 'error');
    }
  });

  // Search Input
  document.getElementById('search-groups').addEventListener('input', e => {
    state.searchQuery = e.target.value;
    renderMasterTable();
    renderGroupCards();
  });

  // Table vs Cards View Toggle
  const btnTable = document.getElementById('btn-view-table');
  const btnCards = document.getElementById('btn-view-cards');
  btnTable.addEventListener('click', () => {
    btnTable.classList.add('active');
    btnCards.classList.remove('active');
    document.getElementById('master-table-container').classList.remove('hidden');
    document.getElementById('groups-cards-container').classList.add('hidden');
  });
  btnCards.addEventListener('click', () => {
    btnCards.classList.add('active');
    btnTable.classList.remove('active');
    document.getElementById('groups-cards-container').classList.remove('hidden');
    document.getElementById('master-table-container').classList.add('hidden');
  });

  // Submit Rating Form
  document.getElementById('form-rate-group').addEventListener('submit', async e => {
    e.preventDefault();
    if (!state.user) return;

    const groupOrder = Number(document.getElementById('rate-group-order-input').value);
    const scores = {};
    state.criteria.forEach(c => {
      scores[c.key] = Number(document.getElementById(`num-score-${c.key}`).value);
    });
    const comment = document.getElementById('rate-comment-input').value;

    const submitBtn = document.getElementById('btn-submit-rating');
    submitBtn.disabled = true;
    submitBtn.textContent = '正在同步評分至 Google 試算表...';

    if (state.isStaticMode) {
      const nowStr = new Date().toLocaleString('zh-TW', { hour12: true });
      const existingIdx = state.ratings.findIndex(
        r => r.groupOrder === groupOrder && r.reviewerEmail.toLowerCase() === state.user.email.toLowerCase()
      );
      const record = {
        id: existingIdx >= 0 ? state.ratings[existingIdx].id : `r_${groupOrder}_${Date.now()}`,
        groupOrder,
        reviewerEmail: state.user.email,
        reviewerName: state.user.name,
        timestamp: nowStr,
        scores,
        comment: (comment || '').trim()
      };
      try {
        await portalCloudRequest({ action: 'upsertRating', rating: record });
      } catch (err) {
        submitBtn.disabled = false;
        submitBtn.textContent = '送出評分';
        showToast('評分送出失敗：' + friendlyCloudError(err), 'error');
        return;
      }
      const updatedGrp = state.groups.find(g => g.order === groupOrder);
      await callGasWebApp({
        action: 'rate',
        groupOrder,
        rating: record,
        avgScores: updatedGrp ? updatedGrp.avgScores : null
      });
      renderAll();
      openRateModal(groupOrder);
      submitBtn.disabled = false;
      showToast(`已成功送出對「第 ${groupOrder} 組」的評分！`, 'success');
      return;
    }

    try {
      const res = await fetch(`/api/groups/${groupOrder}/rate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewerEmail: state.user.email,
          reviewerName: state.user.name,
          scores,
          comment
        })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || '評分送出失敗', 'error');
        return;
      }

      await fetchPortalData();
      openRateModal(groupOrder);
      showToast(
        `已成功送出對「第 ${groupOrder} 組」的評分${data.syncedToGoogle ? '，並同步更新 Google 試算表總表！' : '！'}`,
        'success'
      );
    } catch (err) {
      showToast('評分送出異常：' + err.message, 'error');
    } finally {
      submitBtn.disabled = false;
    }
  });

  // Update Own Group Report Info
  document.getElementById('form-update-report-info').addEventListener('submit', async e => {
    e.preventDefault();
    if (!state.user || !state.user.groupOrder) return;

    const btn = document.getElementById('btn-save-group-info');
    btn.disabled = true;
    btn.textContent = '儲存並同步至 Google 試算表中...';

    const title = document.getElementById('input-report-title').value;
    const sourceUrl = document.getElementById('input-report-source').value;

    if (state.isStaticMode) {
      const grp = state.groups.find(g => g.order === state.user.groupOrder);
      if (grp) {
        try {
          await portalCloudRequest({ action: 'updateGroupInfo', groupOrder: grp.order, title: title.trim(), sourceUrl: sourceUrl.trim() });
        } catch (err) {
          showToast('儲存失敗：' + friendlyCloudError(err), 'error');
          btn.disabled = false;
          btn.textContent = '儲存並同步更新至 Google 試算表';
          return;
        }
        await callGasWebApp({
          action: 'updateInfo',
          groupOrder: grp.order,
          title: grp.title,
          sourceUrl: grp.sourceUrl
        });
        renderAll();
        showToast('已更新本組報告資訊！', 'success');
      }
      btn.disabled = false;
      btn.textContent = '儲存並同步更新至 Google 試算表';
      return;
    }

    try {
      const res = await fetch(`/api/groups/${state.user.groupOrder}/info`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          sourceUrl,
          userEmail: state.user.email
        })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || '更新失敗', 'error');
        return;
      }

      await fetchPortalData();
      showToast('已更新本組報告資訊並同步回寫至 Google 試算表！', 'success');
    } catch (err) {
      showToast('儲存失敗：' + err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = '儲存並同步更新至 Google 試算表';
    }
  });

  // File Selection & Upload Form
  const fileInput = document.getElementById('input-report-file');
  const fileLabel = document.getElementById('selected-file-label');
  const dropzoneArea = document.getElementById('dropzone-area');
  const dropzoneIcon = document.getElementById('dropzone-icon');
  const dropzoneText = document.getElementById('dropzone-text');
  const uploadBtn = document.getElementById('btn-submit-upload');

  const defaultDropzoneIconHtml = `
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
      <polyline points="17 8 12 3 7 8"></polyline>
      <line x1="12" y1="3" x2="12" y2="15"></line>
    </svg>
  `;

  function resetDropzoneUI() {
    if (dropzoneArea) {
      dropzoneArea.style.border = '2px dashed #0d9488';
      dropzoneArea.style.background = '#ffffff';
    }
    if (dropzoneIcon) {
      dropzoneIcon.innerHTML = defaultDropzoneIconHtml;
    }
    if (dropzoneText) {
      dropzoneText.innerHTML = '<strong style="color:#0f766e;">點擊選擇檔案</strong> 或將簡報拖曳至此區域';
    }
    if (fileLabel) {
      fileLabel.textContent = '支援 .pdf, .pptx, .docx（自動命名為「第X組_檔名」上傳）';
    }
    if (uploadBtn) {
      uploadBtn.disabled = true;
      uploadBtn.textContent = '開始上傳本組報告檔案';
    }
  }

  fileInput.addEventListener('change', () => {
    if (fileInput.files && fileInput.files[0]) {
      const f = fileInput.files[0];
      const meta = getFileTypeMeta(f.name);
      const sizeStr = f.size >= 1024 * 1024 ? `${(f.size / (1024 * 1024)).toFixed(2)} MB` : `${(f.size / 1024).toFixed(1)} KB`;

      if (dropzoneArea) {
        dropzoneArea.style.border = `2px solid ${meta.bg}`;
        dropzoneArea.style.background = meta.lightBg;
      }
      if (dropzoneIcon) {
        dropzoneIcon.innerHTML = `
          <div style="display:inline-flex; flex-direction:column; align-items:center; justify-content:center; width:64px; height:64px; border-radius:14px; background:${meta.bg}; color:#ffffff; box-shadow:0 6px 16px rgba(0,0,0,0.15);">
            <span style="font-size:18px; font-weight:800; letter-spacing:0.5px; line-height:1.1;">${meta.ext}</span>
            <span style="font-size:10px; opacity:0.9; margin-top:2px;">已選取</span>
          </div>
        `;
      }
      if (dropzoneText) {
        dropzoneText.innerHTML = `
          <span style="display:inline-block; background:${meta.bg}; color:#fff; font-size:11.5px; font-weight:700; padding:2px 8px; border-radius:999px; margin-bottom:4px;">${meta.label}</span><br/>
          <strong style="color:#0f172a; font-size:15px;">${escapeHtml(f.name)}</strong>
        `;
      }
      if (fileLabel) {
        fileLabel.innerHTML = `<span style="color:#0f766e; font-weight:600;">檔案大小：${sizeStr} ｜ 請點擊下方按鈕完成上傳（或點擊此區更換檔案）</span>`;
      }
      uploadBtn.disabled = false;
      uploadBtn.textContent = `📤 確認上傳此 ${meta.ext} 檔案`;
    } else {
      resetDropzoneUI();
    }
  });

  document.getElementById('form-upload-file').addEventListener('submit', async e => {
    e.preventDefault();
    if (!state.user || !state.user.groupOrder) return;
    if (!fileInput.files || !fileInput.files[0]) return;

    const file = fileInput.files[0];

    if (state.isStaticMode) {
      uploadBtn.disabled = true;
      uploadBtn.textContent = '正在上傳檔案，請稍候...';
      try {
        await uploadFileToCloud(state.user.groupOrder, file, `${state.user.name} (${state.user.id})`);
        fileInput.value = '';
        resetDropzoneUI();
        renderAll();
        showToast(`簡報「${file.name}」上傳成功！`, 'success');
      } catch (err) {
        uploadBtn.disabled = false;
        uploadBtn.textContent = '📤 重新嘗試上傳';
        showToast('上傳失敗：' + friendlyCloudError(err), 'error');
      }
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('uploadedBy', `${state.user.name} (${state.user.id})`);

    uploadBtn.disabled = true;
    uploadBtn.textContent = '正在上傳檔案至網站與雲端...';

    try {
      const res = await fetch(`/api/groups/${state.user.groupOrder}/upload`, {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || '上傳失敗', 'error');
        return;
      }

      fileInput.value = '';
      resetDropzoneUI();
      await fetchPortalData();
      showToast(
        `簡報「${data.file.name}」上傳成功${data.file.driveUrl ? '，已同步備份至雲端！' : '！'}`,
        'success'
      );
    } catch (err) {
      showToast('檔案上傳錯誤：' + err.message, 'error');
    } finally {
      resetDropzoneUI();
    }
  });

  // Manual Sync with Google Sheets Button
  document.getElementById('btn-sync-google').addEventListener('click', async () => {
    const btn = document.getElementById('btn-sync-google');
    btn.disabled = true;
    if (state.isStaticMode) {
      const portal = await fetchCloudPortal();
      if (portal) {
        applyCloudPortalToState(portal);
        renderAll();
        showToast('已從雲端載入最新的報告、簡報與評分！', 'success');
      } else {
        showToast('暫時無法連線到雲端，請稍後再試。', 'error');
      }
      btn.disabled = false;
      return;
    }
    try {
      const res = await fetch('/api/sync-google', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message, 'success');
      } else {
        showToast(data.error || '同步失敗', 'error');
      }
    } catch (err) {
      showToast('同步發生錯誤：' + err.message, 'error');
    } finally {
      btn.disabled = false;
    }
  });
}

window.openGroupDetail = function (order) {
  const g = state.groups.find(x => x.order === order);
  if (!g) return;
  const isMyGroup = state.user && state.user.groupOrder === g.order;
  const myRating = findMyExistingRating(g);
  const hasScore = g.ratingCount > 0;
  let myTotal = 0;
  if (myRating && myRating.scores) {
    const ms = myRating.scores;
    myTotal = ['content', 'visuals', 'delivery', 'qna', 'teamwork'].reduce((a, k) => a + Number(ms[k] || 0), 0);
  }
  const labels = [
    ['content', '內容掌握與深度'],
    ['visuals', '簡報結構與視覺設計'],
    ['delivery', '口語表達與台風'],
    ['qna', '時間掌控與問答表現'],
    ['teamwork', '團隊分工與整體表現']
  ];
  const rows = labels
    .map(([k, label]) => {
      const v = Number((g.avgScores || {})[k] || 0);
      return `<div class="gd-score-row">
        <span class="gd-score-label">${label}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${hasScore ? (v / 20) * 100 : 0}%"></div></div>
        <span class="gd-score-val">${hasScore ? v.toFixed(1) : '—'}<small>/20</small></span>
      </div>`;
    })
    .join('');
  const files = (g.files || [])
    .map(f => `<a href="${escapeAttr(f.url)}" target="_blank" rel="noopener" class="file-pill">📄 ${escapeHtml(truncate(f.name, 30))} ↗</a>`)
    .join('');

  document.getElementById('group-detail-title').textContent = `第 ${g.order} 組`;
  document.getElementById('group-detail-subtitle').textContent = g.title || '未定';
  document.getElementById('group-detail-body').innerHTML = `
    <div class="gd-total">
      <div>
        <div class="gd-total-label">平均總分</div>
        <div class="gd-total-val">${hasScore ? g.totalScore.toFixed(1) : '尚未評分'}<small>${hasScore ? ' / 100' : ''}</small></div>
      </div>
      <div class="gd-total-count">${g.ratingCount} 筆評分${myRating ? `<br><span class="my-rated-tag">✓ 您已評 ${myTotal} 分</span>` : ''}</div>
    </div>
    <dl class="account-detail-list">
      <div><dt>組員</dt><dd>${g.members.map(m => `${escapeHtml(m.name)} <span class="mono" style="font-weight:500;color:var(--text-secondary);">${escapeHtml(m.id)}</span>`).join('<br>') || '無組員'}</dd></div>
      <div><dt>參考來源</dt><dd>${g.sourceUrl && g.sourceUrl.startsWith('http') ? `<a href="${escapeAttr(g.sourceUrl)}" target="_blank" rel="noopener" class="ext-link">參考連結 ↗</a>` : '無'}</dd></div>
    </dl>
    ${files ? `<div class="gd-files"><div class="gd-section-label">報告檔案</div>${files}</div>` : ''}
    <div class="gd-section-label">各項平均分數</div>
    <div class="gd-scores">${rows}</div>
    <div class="account-detail-actions">
      <button type="button" class="btn ${isMyGroup || myRating ? 'btn-outline' : 'btn-primary'}" onclick="closeModal('modal-group-detail'); openRateModal(${g.order});">
        ${isMyGroup ? '查看本組評分明細' : myRating ? '修改我的評分 / 明細' : '立即評分 / 明細'}
      </button>
    </div>
  `;
  openModal('modal-group-detail');
};

// ==================== MOBILE: ACCOUNT DETAIL & HAMBURGER MENU ====================
window.openAccountDetail = function (index) {
  const acc = (state.adminFilteredAccounts || [])[index];
  if (!acc) return;
  const row = document.getElementById('admin-accounts-tbody').rows[index];
  const cellHtml = n => (row && row.cells[n] ? row.cells[n].innerHTML : '');
  const groupLabel = acc.id === 'teacher' ? '授課老師' : acc.groupOrder ? `第 ${acc.groupOrder} 組` : '未分組';
  const pwDate = acc.passwordUpdatedAt ? new Date(acc.passwordUpdatedAt).toLocaleDateString('zh-TW') : '尚未修改（首次登入）';

  document.getElementById('account-detail-title').textContent = acc.name;
  document.getElementById('account-detail-subtitle').textContent = `${acc.id} · ${groupLabel}`;
  document.getElementById('account-detail-body').innerHTML = `
    <dl class="account-detail-list">
      <div><dt>姓名</dt><dd>${escapeHtml(acc.name)}</dd></div>
      <div><dt>登入帳號 (學號)</dt><dd class="mono">${escapeHtml(acc.id)}</dd></div>
      <div><dt>組別</dt><dd>${groupLabel}</dd></div>
      <div><dt>學校信箱</dt><dd class="mono" style="word-break:break-all;">${escapeHtml(acc.email)}</dd></div>
      <div><dt>角色權限</dt><dd>${cellHtml(4)}</dd></div>
      <div><dt>狀態</dt><dd>${cellHtml(5)}</dd></div>
      <div><dt>最後修改密碼</dt><dd>${pwDate}</dd></div>
    </dl>
    <div class="account-detail-actions">${cellHtml(6)}</div>
  `;
  // Close this sheet before any action opens another dialog
  document.querySelectorAll('#account-detail-body .account-detail-actions button').forEach(b => {
    b.addEventListener('click', () => closeModal('modal-account-detail'), { capture: true });
  });
  openModal('modal-account-detail');
};

function closeMobileMenu() {
  document.getElementById('mobile-drawer').classList.remove('open');
  document.getElementById('mobile-drawer').setAttribute('aria-hidden', 'true');
  document.getElementById('mobile-drawer-overlay').classList.add('hidden');
  document.getElementById('btn-mobile-menu').setAttribute('aria-expanded', 'false');
  document.body.classList.remove('drawer-open');
}

function openMobileMenu() {
  if (!state.user) return;
  // User info
  document.getElementById('drawer-user-avatar').textContent = state.user.name.charAt(0);
  document.getElementById('drawer-user-name').textContent = `${state.user.name} (${state.user.id})`;
  const adminTag = document.getElementById('user-display-admin');
  const isAdminShown = adminTag && !adminTag.classList.contains('hidden');
  document.getElementById('drawer-user-sub').textContent =
    (state.user.groupOrder ? `第 ${state.user.groupOrder} 組` : state.user.groupName || '') +
    (isAdminShown ? ` · ${adminTag.textContent.trim()}` : '');

  // Build nav from currently visible tab buttons
  const nav = document.getElementById('mobile-drawer-nav');
  nav.innerHTML = '';
  document.querySelectorAll('.tabs-left .tab-btn').forEach(btn => {
    if (btn.classList.contains('hidden')) return;
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'mobile-drawer-item' + (btn.classList.contains('active') ? ' active' : '') + (btn.classList.contains('tab-btn-blink-yellow') ? ' tab-btn-blink-yellow' : '');
    const svg = btn.querySelector('svg');
    item.innerHTML = (svg ? svg.outerHTML : '') + `<span>${escapeHtml(getTabLabel(btn))}</span>`;
    item.addEventListener('click', () => {
      btn.click();
      closeMobileMenu();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    nav.appendChild(item);
  });

  document.getElementById('mobile-drawer').classList.add('open');
  document.getElementById('mobile-drawer').setAttribute('aria-hidden', 'false');
  document.getElementById('mobile-drawer-overlay').classList.remove('hidden');
  document.getElementById('btn-mobile-menu').setAttribute('aria-expanded', 'true');
  document.body.classList.add('drawer-open');
}

function getTabLabel(btn) {
  const clone = btn.cloneNode(true);
  clone.querySelectorAll('svg, .tab-badge').forEach(el => el.remove());
  return clone.textContent.replace(/\s+/g, ' ').trim();
}

function updateMobilePageTitle() {
  const active = document.querySelector('.tabs-left .tab-btn.active');
  const el = document.getElementById('mobile-page-title');
  if (active && el) el.textContent = getTabLabel(active);
}

function initMobileMenu() {
  document.getElementById('btn-mobile-menu').addEventListener('click', openMobileMenu);
  document.getElementById('btn-mobile-menu-close').addEventListener('click', closeMobileMenu);
  document.getElementById('mobile-drawer-overlay').addEventListener('click', closeMobileMenu);
  document.getElementById('drawer-btn-sync').addEventListener('click', () => {
    closeMobileMenu();
    document.getElementById('btn-sync-google').click();
  });
  document.getElementById('drawer-btn-logout').addEventListener('click', () => {
    closeMobileMenu();
    document.getElementById('btn-logout-user').click();
  });
  document.querySelectorAll('.tabs-left .tab-btn').forEach(btn => btn.addEventListener('click', updateMobilePageTitle));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeMobileMenu();
  });
  updateMobilePageTitle();
}

document.addEventListener('DOMContentLoaded', initMobileMenu);

// ==================== HELPERS ====================
function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('is-closing', 'hidden');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (!el || el.classList.contains('hidden')) return;
  el.classList.add('is-closing');
  setTimeout(() => {
    el.classList.remove('is-closing');
    el.classList.add('hidden');
  }, 210);
}

function showToast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type === 'success' ? 'toast-success' : type === 'error' ? 'toast-error' : ''}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 4200);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(str) {
  return escapeHtml(str).replace(/'/g, '&#39;');
}

function truncate(str, maxLen) {
  const s = String(str ?? '');
  return s.length > maxLen ? s.slice(0, maxLen) + '…' : s;
}

function getFileTypeMeta(filename) {
  const name = String(filename || '').toLowerCase();
  if (name.endsWith('.pptx') || name.endsWith('.ppt')) {
    return { ext: 'PPT', label: 'PowerPoint 簡報檔', bg: '#d24726', lightBg: '#fff7ed' };
  }
  if (name.endsWith('.pdf')) {
    return { ext: 'PDF', label: 'PDF 文件檔', bg: '#dc2626', lightBg: '#fef2f2' };
  }
  if (name.endsWith('.docx') || name.endsWith('.doc')) {
    return { ext: 'DOC', label: 'Word 文件檔', bg: '#2563eb', lightBg: '#eff6ff' };
  }
  if (name.endsWith('.png') || name.endsWith('.jpg') || name.endsWith('.jpeg') || name.endsWith('.webp')) {
    return { ext: 'IMG', label: '圖片檔案', bg: '#7c3aed', lightBg: '#f5f3ff' };
  }
  if (name.endsWith('.zip') || name.endsWith('.rar')) {
    return { ext: 'ZIP', label: '壓縮檔案', bg: '#d97706', lightBg: '#fffbeb' };
  }
  return { ext: 'FILE', label: '報告檔案 / 連結', bg: '#0f766e', lightBg: '#f0fdfa' };
}

// ==================== FINAL REFLECTION (期末心得) ====================
const REFLECTION_MIN_CHARS = 1;

function countReflectionChars(text) {
  return String(text || '').replace(/\s/g, '').length;
}

function canCurrentUserEditReflection() {
  if (!state.user) return false;
  const cfg = state.reflectionSettings || {};
  const deadlineMs = Date.parse(cfg.deadlineIso || '2027-01-08T23:59:59+08:00');
  const pastDeadline = !isNaN(deadlineMs) && Date.now() > deadlineMs;
  if (!pastDeadline) return true;
  if (cfg.manualOpenAll) return true;
  const uid = String(state.user.id || '').trim().toLowerCase();
  if ((cfg.allowedUserIds || []).some(x => String(x).trim().toLowerCase() === uid)) return true;
  return false;
}

function updateReflectionCharCountUI() {
  const ta = document.getElementById('reflection-textarea');
  const badge = document.getElementById('reflection-char-count');
  if (!ta || !badge) return;
  const n = countReflectionChars(ta.value);
  badge.textContent = `目前字數：${n} 字`;
  if (n > 0) badge.classList.add('is-enough');
  else badge.classList.remove('is-enough');
}

function renderReflectionTab() {
  if (!state.user) return;
  const cfg = state.reflectionSettings || { publicOpen: true, manualOpenAll: false, allowedUserIds: [], deadlineIso: '2027-01-08T23:59:59+08:00' };
  const isAdmin = isUserAdmin();

  const adminPanel = document.getElementById('reflection-admin-panel');
  const adminListCard = document.getElementById('reflection-admin-list-card');
  if (adminPanel) {
    if (isAdmin) {
      adminPanel.classList.remove('hidden');
      document.getElementById('ref-cfg-manual-open').checked = Boolean(cfg.manualOpenAll);
      renderReflectionAllowedCheckboxes(cfg.allowedUserIds || []);
    } else {
      adminPanel.classList.add('hidden');
    }
  }

  const uid = String(state.user.id || '').trim().toLowerCase();
  const isTeacher = uid === 'teacher';
  const editorCard = document.getElementById('reflection-editor-card');
  if (editorCard) {
    if (isTeacher) editorCard.classList.add('hidden');
    else editorCard.classList.remove('hidden');
  }
  const mine = (state.reflections || []).find(r => String(r.userId || '').trim().toLowerCase() === uid);
  const ta = document.getElementById('reflection-textarea');
  const statusPill = document.getElementById('reflection-status-pill');
  const lastSaved = document.getElementById('reflection-last-saved');
  const lockedBanner = document.getElementById('reflection-locked-banner');
  const btnDraft = document.getElementById('btn-reflection-save-draft');
  const btnSubmit = document.getElementById('btn-reflection-submit');
  const btnDelete = document.getElementById('btn-reflection-delete');

  if (ta && document.activeElement !== ta) {
    ta.value = mine ? mine.content || '' : '';
  }
  updateReflectionCharCountUI();

  if (statusPill) {
    statusPill.classList.remove('is-draft', 'is-submitted');
    if (!mine) {
      statusPill.textContent = '尚未填寫';
    } else if (mine.status === 'submitted') {
      statusPill.textContent = '✓ 已正式繳交';
      statusPill.classList.add('is-submitted');
    } else {
      statusPill.textContent = '📝 草稿已儲存';
      statusPill.classList.add('is-draft');
    }
  }

  if (lastSaved) {
    lastSaved.textContent = mine && mine.updatedAt
      ? `最後儲存於：${new Date(mine.updatedAt).toLocaleString('zh-TW')}`
      : '尚未儲存至雲端';
  }

  const canEdit = canCurrentUserEditReflection();
  if (lockedBanner) {
    if (canEdit) lockedBanner.classList.add('hidden');
    else lockedBanner.classList.remove('hidden');
  }
  if (ta) ta.disabled = !canEdit;
  if (btnDraft) btnDraft.disabled = !canEdit;
  if (btnSubmit) btnSubmit.disabled = !canEdit;
  if (btnDelete) {
    if (mine && canEdit) btnDelete.classList.remove('hidden');
    else btnDelete.classList.add('hidden');
  }

  if (adminListCard) {
    if (isAdmin) {
      adminListCard.classList.remove('hidden');
      const list = state.reflections || [];
      const subCount = list.filter(r => r.status === 'submitted').length;
      const draftCount = list.filter(r => r.status !== 'submitted').length;
      document.getElementById('reflection-admin-stats').textContent = `已正式繳交 ${subCount} 人 ｜ 草稿 ${draftCount} 人`;
      const container = document.getElementById('reflection-admin-list');
      container.innerHTML = list.length
        ? list
            .map(r => {
              const hasGrade = r.score !== null && r.score !== undefined && r.score !== '';
              const isFail = hasGrade && Number(r.score) < 60;
              const borderClass = !hasGrade ? 'is-ungraded' : isFail ? 'is-graded-fail' : 'is-graded-pass';
              return `
              <div class="reflection-item-card ${borderClass}" onclick="openGradeReflectionModal('${escapeAttr(r.userId)}')">
                <div>
                  <div class="reflection-item-head" style="margin-bottom:6px;">
                    <div>
                      <strong>${escapeHtml(r.userName || r.userId)}</strong>
                      <div class="mono" style="font-size:11.5px; color:var(--text-secondary);">${escapeHtml(r.userId)}${r.groupOrder ? ` · 第 ${r.groupOrder} 組` : ''}</div>
                    </div>
                    <span class="reflection-status-pill ${r.status === 'submitted' ? 'is-submitted' : 'is-draft'}">${r.status === 'submitted' ? '已繳交' : '草稿'} · ${r.charCount || countReflectionChars(r.content)} 字</span>
                  </div>
                  <div class="reflection-item-preview">${escapeHtml(r.content || '（無內容）')}</div>
                </div>
                <div>
                  <div class="reflection-grade-summary" style="margin-top:4px; padding-top:8px;">
                    <div>
                      ${
                        hasGrade
                          ? `<strong style="color:${isFail ? '#dc2626' : '#059669'}; font-size:13.5px;">🏆 ${r.score} 分${isFail ? '（不及格）' : ''}</strong>`
                          : '<span class="field-hint">尚未評分</span>'
                      }
                    </div>
                    <span style="font-size:12px; font-weight:600; color:var(--accent);">${hasGrade ? '✏️ 修改分數' : '✏️ 檢視 / 評分'}</span>
                  </div>
                  ${r.adminComment ? `<div class="reflection-card-comment-preview">💬 ${escapeHtml(r.adminComment)}</div>` : ''}
                </div>
              </div>
            `;
            })
            .join('')
        : '<p class="score-empty" style="grid-column:1/-1; text-align:center; padding:16px;">目前尚未有任何心得紀錄</p>';
    } else {
      adminListCard.classList.add('hidden');
    }
  }
  updateReflectionScoreAndBlink();
  updateReflectionCountdown();
}

function initReflectionEvents() {
  const ta = document.getElementById('reflection-textarea');
  if (ta) ta.addEventListener('input', updateReflectionCharCountUI);

  async function saveReflection(status) {
    if (!state.user) return;
    const content = ta ? ta.value : '';
    const chars = countReflectionChars(content);
    if (status === 'submitted' && chars < REFLECTION_MIN_CHARS) {
      showToast('請輸入心得內容後再正式繳交。', 'error');
      return;
    }
    const btn = document.getElementById(status === 'submitted' ? 'btn-reflection-submit' : 'btn-reflection-save-draft');
    const origText = btn.textContent;
    btn.disabled = true;
    btn.textContent = '儲存中...';
    try {
      await portalCloudRequest({
        action: 'saveReflection',
        userId: state.user.id,
        userName: state.user.name,
        groupOrder: state.user.groupOrder || '',
        status,
        content,
        isAdmin: isUserAdmin()
      });
      renderReflectionTab();
      showToast(status === 'submitted' ? '期末心得已正式繳交並同步至雲端！' : '草稿已儲存至雲端！', 'success');
    } catch (err) {
      showToast('儲存失敗：' + friendlyCloudError(err), 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  }

  let pendingConfirmCallback = null;
  function openConfirmPopup({ title, subtitle, message, confirmText, isDanger, onConfirm }) {
    document.getElementById('confirm-action-title').textContent = title || '確認操作';
    document.getElementById('confirm-action-subtitle').textContent = subtitle || '';
    document.getElementById('confirm-action-message').textContent = message || '';
    const okBtn = document.getElementById('btn-confirm-action-ok');
    okBtn.textContent = confirmText || '確認';
    okBtn.className = isDanger ? 'btn-danger-sm' : 'btn btn-primary';
    if (isDanger) okBtn.style.padding = '8px 16px';
    else okBtn.style.padding = '';
    pendingConfirmCallback = onConfirm;
    openModal('modal-confirm-action');
  }

  const confirmOkBtn = document.getElementById('btn-confirm-action-ok');
  if (confirmOkBtn) {
    confirmOkBtn.addEventListener('click', async () => {
      const fn = pendingConfirmCallback;
      pendingConfirmCallback = null;
      closeModal('modal-confirm-action');
      if (typeof fn === 'function') await fn();
    });
  }

  const btnDraft = document.getElementById('btn-reflection-save-draft');
  if (btnDraft) {
    btnDraft.addEventListener('click', () => {
      const chars = countReflectionChars(ta ? ta.value : '');
      openConfirmPopup({
        title: '💾 確認儲存草稿？',
        subtitle: `目前字數：${chars} 字`,
        message: '確定要將目前的心得內容儲存為草稿至雲端嗎？之後隨時可以回來繼續修改。',
        confirmText: '確認儲存草稿',
        isDanger: false,
        onConfirm: () => saveReflection('draft')
      });
    });
  }

  const btnSubmit = document.getElementById('btn-reflection-submit');
  if (btnSubmit) {
    btnSubmit.addEventListener('click', () => {
      const chars = countReflectionChars(ta ? ta.value : '');
      if (chars < REFLECTION_MIN_CHARS) {
        showToast('請輸入心得內容後再正式繳交。', 'error');
        return;
      }
      const uid = state.user ? String(state.user.id || '').trim().toLowerCase() : '';
      const mine = (state.reflections || []).find(r => String(r.userId || '').trim().toLowerCase() === uid);
      const isUpdate = Boolean(mine && mine.status === 'submitted');
      openConfirmPopup({
        title: isUpdate ? '✅ 確認更新已繳交心得？' : '✅ 確認正式繳交心得？',
        subtitle: `目前字數：${chars} 字`,
        message: isUpdate
          ? '確定要覆蓋更新您先前已繳交的期末心得嗎？（截止時間前仍可再次修改或刪除）'
          : '確定要正式繳交這份期末心得嗎？（截止時間前仍可再次修改或刪除）',
        confirmText: isUpdate ? '確認更新' : '確認繳交',
        isDanger: false,
        onConfirm: () => saveReflection('submitted')
      });
    });
  }

  const btnDelete = document.getElementById('btn-reflection-delete');
  if (btnDelete) {
    btnDelete.addEventListener('click', () => {
      if (!state.user) return;
      openConfirmPopup({
        title: '🗑️ 確認刪除期末心得？',
        subtitle: '刪除後可重新撰寫新的心得',
        message: '確定要刪除您目前已儲存／繳交的期末心得嗎？此動作會清空雲端紀錄，刪除後您可以重新撰寫。',
        confirmText: '確認刪除',
        isDanger: true,
        onConfirm: async () => {
          try {
            await portalCloudRequest({ action: 'deleteReflection', userId: state.user.id, isAdmin: isUserAdmin() });
            if (ta) ta.value = '';
            renderClassStats();
            renderReflectionTab();
            showToast('已刪除您的期末心得', 'success');
          } catch (err) {
            showToast('刪除失敗：' + friendlyCloudError(err), 'error');
          }
        }
      });
    });
  }

  const btnSaveCfg = document.getElementById('btn-save-reflection-settings');
  if (btnSaveCfg) {
    btnSaveCfg.addEventListener('click', async () => {
      if (!isUserAdmin()) return;
      const publicOpen = true;
      const manualOpenAll = document.getElementById('ref-cfg-manual-open').checked;
      const allowedUserIds = Array.from(document.querySelectorAll('#ref-allowed-checkbox-list input[type="checkbox"]:checked')).map(
        cb => cb.value
      );
      btnSaveCfg.disabled = true;
      btnSaveCfg.textContent = '儲存中...';
      try {
        await portalCloudRequest({
          action: 'updateReflectionSettings',
          publicOpen,
          manualOpenAll,
          allowedUserIds,
          deadlineIso: (state.reflectionSettings && state.reflectionSettings.deadlineIso) || '2027-01-08T23:59:59+08:00'
        });
        updateUserTopbar();
        renderReflectionTab();
        showToast('已更新期末心得開放設定並同步至雲端！', 'success');
      } catch (err) {
        showToast('設定儲存失敗：' + friendlyCloudError(err), 'error');
      } finally {
        btnSaveCfg.disabled = false;
        btnSaveCfg.textContent = '💾 儲存開放設定並同步雲端';
      }
    });
  }
}


// ==================== REFLECTION COUNTDOWN, GRADING, BLINK & REMINDER ====================
let reflectionCountdownTimer = null;
let reflectionReminderShownThisVisit = false;

function updateReflectionCountdown() {
  const box = document.getElementById('reflection-countdown-box');
  const valEl = document.getElementById('reflection-countdown-val');
  if (!box || !valEl) return;
  const cfg = state.reflectionSettings || {};
  const deadlineMs = Date.parse(cfg.deadlineIso || '2027-01-08T23:59:59+08:00');
  if (isNaN(deadlineMs)) {
    valEl.textContent = '2027/1/8 23:59';
    return;
  }
  const diff = deadlineMs - Date.now();
  if (diff <= 0) {
    box.classList.add('is-expired');
    valEl.textContent = '已截止（2027/1/8 23:59）';
    return;
  }
  box.classList.remove('is-expired');
  const days = Math.floor(diff / 86400000);
  const hrs = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  valEl.textContent = `${days} 天 ${String(hrs).padStart(2, '0')} 時 ${String(mins).padStart(2, '0')} 分 ${String(secs).padStart(2, '0')} 秒`;
}

function startReflectionCountdown() {
  updateReflectionCountdown();
  if (!reflectionCountdownTimer) {
    reflectionCountdownTimer = setInterval(updateReflectionCountdown, 1000);
  }
}

function updateReflectionScoreAndBlink() {
  if (!state.user) return;
  const uid = String(state.user.id || '').trim().toLowerCase();
  const mine = (state.reflections || []).find(r => String(r.userId || '').trim().toLowerCase() === uid);

  // Own score box
  const scoreVal = document.getElementById('reflection-my-score-val');
  const scoreCmt = document.getElementById('reflection-my-score-comment');
  if (scoreVal) {
    if (mine && mine.score !== null && mine.score !== undefined && mine.score !== '') {
      scoreVal.textContent = `${mine.score} 分`;
    } else {
      scoreVal.textContent = '尚未評分';
    }
  }
  if (scoreVal && mine && mine.score !== null && mine.score !== undefined && mine.score !== '') {
    scoreVal.style.color = getScoreTierColor(mine.score);
  } else if (scoreVal) {
    scoreVal.style.color = '#b45309';
  }
  if (scoreCmt) {
    if (mine && mine.adminComment && String(mine.adminComment).trim()) {
      scoreCmt.innerHTML = `<strong>💬 評語</strong>${escapeHtml(mine.adminComment)}`;
      scoreCmt.classList.remove('hidden');
    } else {
      scoreCmt.classList.add('hidden');
    }
  }

  // Update submit button wording when already submitted
  const btnSubmit = document.getElementById('btn-reflection-submit');
  if (btnSubmit) {
    btnSubmit.textContent = mine && mine.status === 'submitted' ? '✅ 更新已繳交心得' : '✅ 正式繳交心得';
  }

  // Yellow blinking on tab button if not yet officially submitted
  const navTab = document.getElementById('nav-tab-reflection');
  const isWhitelisted = ((state.reflectionSettings && state.reflectionSettings.allowedUserIds) || []).some(
    x => String(x).trim().toLowerCase() === uid
  );
  const canView = true;
  const needsAction = canView && uid !== 'teacher' && (!mine || mine.status !== 'submitted');
  if (navTab) {
    if (needsAction) navTab.classList.add('tab-btn-blink-yellow');
    else navTab.classList.remove('tab-btn-blink-yellow');
  }

  // Show reminder popup once per visit if user hasn't started writing/submitting
  const hasPendingReminder = (state.reflectionReminders || []).some(
    r =>
      String(r.userId || '').trim().toLowerCase() === uid &&
      r.status === 'active' &&
      !isNaN(Date.parse(r.nextSendIso)) &&
      Date.parse(r.nextSendIso) > Date.now()
  );
  if (!reflectionReminderShownThisVisit && needsAction && state.user.id !== 'teacher' && !hasPendingReminder) {
    const pwdModal = document.getElementById('modal-password-policy');
    const pwdOpen = pwdModal && !pwdModal.classList.contains('hidden');
    if (!pwdOpen) {
      reflectionReminderShownThisVisit = true;
      const msgEl = document.getElementById('ref-remind-message');
      if (msgEl) {
        msgEl.innerHTML = mine && mine.status === 'draft'
          ? '您的期末心得目前僅儲存為<strong>草稿</strong>，尚未正式繳交！<br/>繳交截止時間為 <strong>2027/1/8 23:59</strong>，逾期將無法新增、修改或刪除。'
          : '您目前<strong>尚未開始撰寫與繳交</strong>期末心得！<br/>繳交截止時間為 <strong>2027/1/8 23:59</strong>，逾期將無法新增、修改或刪除。';
      }
      const emailHint = document.getElementById('ref-remind-email-hint');
      if (emailHint && state.user.email) {
        emailHint.textContent = `將寄送至：${state.user.email}`;
      }
      // Configure smart reminder options based on remaining time before deadline
      const cfgRem = state.reflectionSettings || {};
      const dlMs = Date.parse(cfgRem.deadlineIso || '2027-01-08T23:59:59+08:00');
      const remainMs = isNaN(dlMs) ? 86400000 * 10 : dlMs - Date.now();
      const emailWrap = document.getElementById('ref-remind-email-wrap');
      const btnLaterEl = document.getElementById('btn-ref-remind-later');
      const pSel = document.getElementById('ref-remind-preset');
      if (remainMs < 3600000) {
        // Less than 1 hour left: hide reminder option & button completely
        if (emailWrap) emailWrap.classList.add('hidden');
        if (btnLaterEl) btnLaterEl.classList.add('hidden');
      } else {
        if (emailWrap) emailWrap.classList.remove('hidden');
        if (btnLaterEl) btnLaterEl.classList.remove('hidden');
        if (typeof configureCustomReminderPresets === 'function') {
          configureCustomReminderPresets(remainMs);
        }
      }
      openModal('modal-reflection-reminder');
    }
  }
}

window.saveReflectionGrade = async function (userId) {
  if (!isUserAdmin()) return;
  const scoreEl = document.getElementById(`ref-grade-score-${userId}`);
  const cmtEl = document.getElementById(`ref-grade-cmt-${userId}`);
  const score = scoreEl ? scoreEl.value.trim() : '';
  const adminComment = cmtEl ? cmtEl.value.trim() : '';
  if (score !== '' && (isNaN(Number(score)) || Number(score) < 0 || Number(score) > 100)) {
    showToast('請輸入 0～100 之間的數字分數', 'error');
    return;
  }
  try {
    await portalCloudRequest({ action: 'gradeReflection', userId, score, adminComment });
    renderReflectionTab();
    showToast(`已儲存學號 ${userId} 的心得評分！`, 'success');
  } catch (err) {
    showToast('評分儲存失敗：' + friendlyCloudError(err), 'error');
  }
};

function bindReflectionExtraEvents() {
  startReflectionCountdown();

  const btnGoNow = document.getElementById('btn-ref-go-now');
  if (btnGoNow) {
    btnGoNow.addEventListener('click', () => {
      closeModal('modal-reflection-reminder');
      const refTab = document.getElementById('nav-tab-reflection');
      if (refTab) refTab.click();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // Failsafe: never allow loading overlay to stay stuck
  setTimeout(() => {
    const ov = document.getElementById('portal-loading-overlay');
    if (ov) ov.classList.add('is-hidden');
  }, 3500);

  const chkEmail = document.getElementById('ref-remind-send-email');
  const optsWrap = document.getElementById('ref-remind-options');
  const presetSel = document.getElementById('ref-remind-preset');
  const customWrap = document.getElementById('ref-remind-custom-wrap');
  if (chkEmail && optsWrap) {
    chkEmail.addEventListener('change', () => {
      if (chkEmail.checked) optsWrap.classList.remove('hidden');
      else optsWrap.classList.add('hidden');
    });
  }
  if (presetSel && customWrap) {
    presetSel.addEventListener('change', () => {
      if (presetSel.value === 'custom') customWrap.classList.remove('hidden');
      else customWrap.classList.add('hidden');
    });
  }

  const btnLater = document.getElementById('btn-ref-remind-later');
  if (btnLater) {
    btnLater.addEventListener('click', async () => {
      const sendEmail = document.getElementById('ref-remind-send-email')?.checked;
      if (!sendEmail) {
        closeModal('modal-reflection-reminder');
        return;
      }
      const cfg = state.reflectionSettings || {};
      const deadlineMs = Date.parse(cfg.deadlineIso || '2027-01-08T23:59:59+08:00');
      const nowMs = Date.now();
      let nextMs = nowMs + 86400000;
      const preset = presetSel ? presetSel.value : '24h';
      if (preset === '24h') nextMs = nowMs + 86400000;
      else if (preset === '12h') nextMs = nowMs + 43200000;
      else if (preset === '6h') nextMs = nowMs + 21600000;
      else if (preset === '1h') nextMs = nowMs + 3600000;
      else if (preset === 'custom') {
        nextMs = getCustomReminderDateMs();
      }
      if (isNaN(nextMs) || nextMs <= nowMs) {
        showToast('請選擇未來的提醒時間', 'error');
        return;
      }
      if (!isNaN(deadlineMs) && nextMs >= deadlineMs) {
        showToast('提醒時間不可超過截止時間（2027/1/8 23:59），請選擇較早的時間。', 'error');
        return;
      }
      const frequency = document.getElementById('ref-remind-freq')?.value || 'once';
      closeModal('modal-reflection-reminder');
      if (state.user && state.user.email) {
        showToast('正在設定定時提醒排程...', 'info');
        try {
          await portalCloudRequest({
            action: 'scheduleReflectionReminder',
            userId: state.user.id,
            userName: state.user.name,
            email: state.user.email,
            nextSendIso: new Date(nextMs).toISOString(),
            frequency
          });
          showToast(`已排程於 ${new Date(nextMs).toLocaleString('zh-TW')} 寄信提醒！`, 'success');
        } catch (err) {
          showToast('排程設定失敗：' + friendlyCloudError(err), 'error');
        }
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initReflectionEvents();
  bindReflectionExtraEvents();
});

// ==================== CUSTOM DROPDOWNS & DATE-TIME PICKER ====================
const customDtState = {
  viewYear: new Date().getFullYear(),
  viewMonth: new Date().getMonth(),
  selYear: new Date().getFullYear(),
  selMonth: new Date().getMonth(),
  selDay: new Date().getDate(),
  hour: 12,
  minute: 0
};

function getCustomReminderDateMs() {
  return new Date(
    customDtState.selYear,
    customDtState.selMonth,
    customDtState.selDay,
    customDtState.hour,
    customDtState.minute,
    0,
    0
  ).getTime();
}

function setCustomSelectValue(containerId, hiddenId, value) {
  const wrap = document.getElementById(containerId);
  const hidden = document.getElementById(hiddenId);
  if (!wrap || !hidden) return;
  const opt = wrap.querySelector(`.custom-select-opt[data-value="${value}"]`);
  if (!opt || opt.disabled) return;
  hidden.value = value;
  wrap.querySelectorAll('.custom-select-opt').forEach(b => b.classList.remove('selected'));
  opt.classList.add('selected');
  const lbl = wrap.querySelector('.custom-select-label');
  if (lbl) lbl.textContent = opt.textContent.trim();
  if (hiddenId === 'ref-remind-preset') {
    const cWrap = document.getElementById('ref-remind-custom-wrap');
    if (cWrap) {
      if (value === 'custom') {
        cWrap.classList.remove('hidden');
        renderCustomDtCalendar();
      } else {
        cWrap.classList.add('hidden');
      }
    }
  }
}

function configureCustomReminderPresets(remainMs) {
  const wrap = document.getElementById('cs-remind-preset');
  if (!wrap) return;
  const setDis = (val, dis) => {
    const b = wrap.querySelector(`.custom-select-opt[data-value="${val}"]`);
    if (b) b.disabled = dis;
  };
  setDis('24h', remainMs < 86400000);
  setDis('12h', remainMs < 43200000);
  setDis('6h', remainMs < 21600000);
  if (remainMs >= 86400000) setCustomSelectValue('cs-remind-preset', 'ref-remind-preset', '24h');
  else if (remainMs >= 43200000) setCustomSelectValue('cs-remind-preset', 'ref-remind-preset', '12h');
  else if (remainMs >= 21600000) setCustomSelectValue('cs-remind-preset', 'ref-remind-preset', '6h');
  else setCustomSelectValue('cs-remind-preset', 'ref-remind-preset', '1h');
}

function renderCustomDtCalendar() {
  const grid = document.getElementById('cdt-days-grid');
  const label = document.getElementById('cdt-month-label');
  const hrEl = document.getElementById('cdt-hr-val');
  const minEl = document.getElementById('cdt-min-val');
  const prevEl = document.getElementById('cdt-preview');
  if (!grid || !label) return;

  const y = customDtState.viewYear;
  const m = customDtState.viewMonth;
  label.textContent = `${y} 年 ${m + 1} 月`;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const cfg = state.reflectionSettings || {};
  const dlDate = new Date(Date.parse(cfg.deadlineIso || '2027-01-08T23:59:59+08:00'));
  const dlDayEnd = new Date(dlDate.getFullYear(), dlDate.getMonth(), dlDate.getDate(), 23, 59, 59);

  const firstDow = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  let html = '';
  for (let i = 0; i < firstDow; i++) html += '<span></span>';
  for (let d = 1; d <= daysInMonth; d++) {
    const cellDate = new Date(y, m, d);
    const disabled = cellDate < today || cellDate > dlDayEnd;
    const isSel = y === customDtState.selYear && m === customDtState.selMonth && d === customDtState.selDay;
    html += `<button type="button" class="cdt-day${isSel ? ' selected' : ''}" data-day="${d}" ${disabled ? 'disabled' : ''}>${d}</button>`;
  }
  grid.innerHTML = html;
  grid.querySelectorAll('.cdt-day:not(:disabled)').forEach(btn => {
    btn.addEventListener('click', () => {
      customDtState.selYear = y;
      customDtState.selMonth = m;
      customDtState.selDay = Number(btn.getAttribute('data-day'));
      renderCustomDtCalendar();
    });
  });

  if (hrEl) hrEl.textContent = String(customDtState.hour).padStart(2, '0');
  if (minEl) minEl.textContent = String(customDtState.minute).padStart(2, '0');
  if (prevEl) {
    const dt = new Date(getCustomReminderDateMs());
    prevEl.textContent = `預計提醒：${dt.getFullYear()}/${dt.getMonth() + 1}/${dt.getDate()} ${String(customDtState.hour).padStart(2, '0')}:${String(customDtState.minute).padStart(2, '0')}`;
  }
}

function initCustomSelectsAndPicker() {
  // Default custom picker to tomorrow
  const tmr = new Date(Date.now() + 86400000);
  customDtState.viewYear = customDtState.selYear = tmr.getFullYear();
  customDtState.viewMonth = customDtState.selMonth = tmr.getMonth();
  customDtState.selDay = tmr.getDate();
  customDtState.hour = tmr.getHours();
  customDtState.minute = 0;

  [['cs-remind-preset', 'ref-remind-preset'], ['cs-remind-freq', 'ref-remind-freq']].forEach(([cid, hid]) => {
    const wrap = document.getElementById(cid);
    if (!wrap) return;
    const trig = wrap.querySelector('.custom-select-trigger');
    const menu = wrap.querySelector('.custom-select-menu');
    trig.addEventListener('click', e => {
      e.stopPropagation();
      const isOpen = wrap.classList.contains('open');
      document.querySelectorAll('.custom-select.open').forEach(el => {
        el.classList.remove('open');
        el.querySelector('.custom-select-menu')?.classList.add('hidden');
      });
      if (!isOpen) {
        wrap.classList.add('open');
        menu.classList.remove('hidden');
      }
    });
    wrap.querySelectorAll('.custom-select-opt').forEach(opt => {
      opt.addEventListener('click', () => {
        if (opt.disabled) return;
        setCustomSelectValue(cid, hid, opt.getAttribute('data-value'));
        wrap.classList.remove('open');
        menu.classList.add('hidden');
      });
    });
  });

  document.addEventListener('click', () => {
    document.querySelectorAll('.custom-select.open').forEach(el => {
      el.classList.remove('open');
      el.querySelector('.custom-select-menu')?.classList.add('hidden');
    });
  });

  document.getElementById('cdt-prev-month')?.addEventListener('click', () => {
    customDtState.viewMonth -= 1;
    if (customDtState.viewMonth < 0) { customDtState.viewMonth = 11; customDtState.viewYear -= 1; }
    renderCustomDtCalendar();
  });
  document.getElementById('cdt-next-month')?.addEventListener('click', () => {
    customDtState.viewMonth += 1;
    if (customDtState.viewMonth > 11) { customDtState.viewMonth = 0; customDtState.viewYear += 1; }
    renderCustomDtCalendar();
  });
  document.getElementById('cdt-hr-minus')?.addEventListener('click', () => {
    customDtState.hour = (customDtState.hour + 23) % 24;
    renderCustomDtCalendar();
  });
  document.getElementById('cdt-hr-plus')?.addEventListener('click', () => {
    customDtState.hour = (customDtState.hour + 1) % 24;
    renderCustomDtCalendar();
  });
  document.getElementById('cdt-min-minus')?.addEventListener('click', () => {
    customDtState.minute = (customDtState.minute + 45) % 60;
    renderCustomDtCalendar();
  });
  document.getElementById('cdt-min-plus')?.addEventListener('click', () => {
    customDtState.minute = (customDtState.minute + 15) % 60;
    renderCustomDtCalendar();
  });
}

document.addEventListener('DOMContentLoaded', initCustomSelectsAndPicker);

// ==================== ALLOWED USERS CHECKBOX LIST & GRADE POPUP ====================
function updateAllowedCountLabel() {
  const lbl = document.getElementById('ref-allowed-count-label');
  if (!lbl) return;
  const count = document.querySelectorAll('#ref-allowed-checkbox-list input[type="checkbox"]:checked').length;
  lbl.textContent = `👥 指定特例開放成員名單（已勾選 ${count} 人）— 截止後允許補交／修改`;
}

function renderReflectionAllowedCheckboxes(allowedIds) {
  const container = document.getElementById('ref-allowed-checkbox-list');
  if (!container) return;
  const allowedSet = new Set((allowedIds || []).map(x => String(x).trim().toLowerCase()));
  const nonAdminAccounts = (state.accounts || []).filter(a => a.id !== 'teacher');
  container.innerHTML = nonAdminAccounts
    .map(a => {
      const checked = allowedSet.has(String(a.id || '').trim().toLowerCase()) ? 'checked' : '';
      const grp = a.groupOrder ? `第${a.groupOrder}組` : '未分組';
      return `
        <label class="ref-allowed-chk-item">
          <input type="checkbox" value="${escapeAttr(a.id)}" ${checked} onchange="updateAllowedCountLabel()" />
          <span><strong>${escapeHtml(a.name)}</strong> <small class="mono" style="color:var(--text-secondary);">${escapeHtml(a.id)} · ${grp}</small></span>
        </label>`;
    })
    .join('');
  updateAllowedCountLabel();
}

window.openGradeReflectionModal = function (userId) {
  if (!isUserAdmin()) return;
  const r = (state.reflections || []).find(x => String(x.userId || '').trim().toLowerCase() === String(userId).trim().toLowerCase());
  if (!r) return;
  document.getElementById('grade-ref-userid').value = r.userId;
  document.getElementById('grade-ref-subtitle').textContent = `${r.userName || r.userId}（${r.userId}）｜ ${r.charCount || countReflectionChars(r.content)} 字`;
  const fullEl = document.getElementById('grade-ref-full-content');
  if (fullEl) fullEl.textContent = r.content || '（無內容）';
  document.getElementById('grade-ref-score-input').value = r.score !== null && r.score !== undefined ? String(r.score) : '';
  document.getElementById('grade-ref-comment-input').value = r.adminComment || '';
  openModal('modal-grade-reflection');
};

document.addEventListener('DOMContentLoaded', () => {
  const toggleBtn = document.getElementById('btn-toggle-allowed-list');
  const listEl = document.getElementById('ref-allowed-checkbox-list');
  if (toggleBtn && listEl) {
    toggleBtn.addEventListener('click', () => {
      const isHidden = listEl.classList.toggle('hidden');
      toggleBtn.setAttribute('aria-expanded', isHidden ? 'false' : 'true');
    });
  }

  const confirmGradeBtn = document.getElementById('btn-confirm-grade-reflection');
  if (confirmGradeBtn) {
    confirmGradeBtn.addEventListener('click', async () => {
      if (!isUserAdmin()) return;
      const userId = document.getElementById('grade-ref-userid').value;
      const score = document.getElementById('grade-ref-score-input').value.trim();
      const adminComment = document.getElementById('grade-ref-comment-input').value.trim();
      if (score !== '' && (isNaN(Number(score)) || Number(score) < 0 || Number(score) > 100)) {
        showToast('請輸入 0～100 之間的數字分數', 'error');
        return;
      }
      confirmGradeBtn.disabled = true;
      confirmGradeBtn.textContent = '儲存中...';
      try {
        await portalCloudRequest({ action: 'gradeReflection', userId, score, adminComment });
        closeModal('modal-grade-reflection');
        renderClassStats();
        renderReflectionTab();
        showToast(`已儲存學號 ${userId} 的心得評分！`, 'success');
      } catch (err) {
        showToast('評分儲存失敗：' + friendlyCloudError(err), 'error');
      } finally {
        confirmGradeBtn.disabled = false;
        confirmGradeBtn.textContent = '確認送出';
      }
    });
  }
});

// ==================== ISSUE REPORTING & DEVELOPER VIEWER + REFLECTION REMINDER BUTTON ====================
function isSiteDeveloper() {
  return Boolean(state.user && String(state.user.id || '').trim() === '25101114');
}

function openReflectionReminderManual() {
  if (!state.user) return;
  const cfgRem = state.reflectionSettings || {};
  const dlMs = Date.parse(cfgRem.deadlineIso || '2027-01-08T23:59:59+08:00');
  const remainMs = isNaN(dlMs) ? 86400000 * 10 : dlMs - Date.now();
  if (remainMs < 3600000) {
    showToast('距離截止時間已不足 1 小時，無法設定寄信提醒。', 'info');
    return;
  }
  if (typeof resetManageReminderForm === 'function') resetManageReminderForm(remainMs);
  if (typeof renderManageRemindersModalList === 'function') renderManageRemindersModalList();
  openModal('modal-manage-reminders');
}

function renderDevIssuesList() {
  const container = document.getElementById('dev-issues-list');
  const sub = document.getElementById('dev-issues-subtitle');
  if (!container || !isSiteDeveloper()) return;
  const list = [...(state.issues || [])].reverse();
  const openCount = list.filter(x => x.status !== 'resolved').length;
  if (sub) sub.textContent = `共 ${list.length} 筆回報（待處理 ${openCount} 筆）`;
  const badgeEl = document.getElementById('dev-issues-badge');
  if (badgeEl) badgeEl.textContent = String(openCount);

  container.innerHTML = list.length
    ? list
        .map(item => {
          const isResolved = item.status === 'resolved';
          return `
            <div class="reflection-item-card ${isResolved ? 'is-graded-pass' : 'is-graded-fail'}" style="cursor:default; margin-bottom:12px;">
              <div class="reflection-item-head">
                <div>
                  <strong style="font-size:15px;">${escapeHtml(item.title)}</strong>
                  <div class="field-hint">${escapeHtml(item.userName)} (${escapeHtml(item.userId)}) · ${item.createdAt ? new Date(item.createdAt).toLocaleString('zh-TW') : ''}</div>
                </div>
                <span class="reflection-status-pill ${isResolved ? 'is-submitted' : 'is-draft'}">${isResolved ? '✓ 已修復' : '待處理'}</span>
              </div>
              <div class="reflection-item-content">${escapeHtml(item.content)}</div>
              ${item.imageUrl ? `<div style="margin-top:8px;"><a href="${escapeAttr(item.imageUrl)}" target="_blank" rel="noopener" class="ext-link">🖼️ 開啟使用者附圖 ↗</a></div>` : ''}
              <div style="display:flex; justify-content:flex-end; margin-top:8px;">
                <button type="button" class="btn ${isResolved ? 'btn-outline' : 'btn-primary'} btn-sm" onclick="toggleIssueStatus('${escapeAttr(item.id)}', '${isResolved ? 'open' : 'resolved'}')">
                  ${isResolved ? '標記為待處理' : '✓ 標記為已修復'}
                </button>
              </div>
            </div>
          `;
        })
        .join('')
    : '<p class="score-empty" style="text-align:center; padding:24px;">目前沒有任何使用者問題回報 🎉</p>';
}

window.toggleIssueStatus = async function (id, nextStatus) {
  if (!isSiteDeveloper()) return;
  try {
    await portalCloudRequest({ action: 'updateIssueStatus', id, status: nextStatus });
    renderDevIssuesList();
    showToast(nextStatus === 'resolved' ? '已標記為已修復' : '已重新標記為待處理', 'success');
  } catch (err) {
    showToast('更新狀態失敗：' + friendlyCloudError(err), 'error');
  }
};

document.addEventListener('DOMContentLoaded', () => {
  // Reflection page manual reminder button
  const btnOpenRem = document.getElementById('btn-open-reflection-reminder');
  if (btnOpenRem) btnOpenRem.addEventListener('click', openReflectionReminderManual);

  // Open report issue modal (desktop + mobile drawer)
  const openReport = () => {
    const form = document.getElementById('form-report-issue');
    if (form) form.reset();
    const prevWrap = document.getElementById('issue-image-preview-wrap');
    if (prevWrap) prevWrap.classList.add('hidden');
    const fnEl = document.getElementById('issue-image-filename');
    if (fnEl) fnEl.textContent = '尚未選擇圖片';
    document.getElementById('btn-clear-issue-image')?.classList.add('hidden');
    openModal('modal-report-issue');
  };
  document.getElementById('btn-report-issue')?.addEventListener('click', openReport);
  document.getElementById('drawer-btn-report-issue')?.addEventListener('click', () => {
    closeMobileMenu();
    openReport();
  });

  // Open developer issues modal (desktop + mobile drawer)
  const openDevIssues = () => {
    if (!isSiteDeveloper()) return;
    renderDevIssuesList();
    openModal('modal-dev-issues');
  };
  document.getElementById('btn-view-issues')?.addEventListener('click', openDevIssues);
  document.getElementById('drawer-btn-view-issues')?.addEventListener('click', () => {
    closeMobileMenu();
    openDevIssues();
  });

  // Image preview on file select
  const imgInput = document.getElementById('issue-image');
  if (imgInput) {
    imgInput.addEventListener('change', () => {
      const f = imgInput.files && imgInput.files[0];
      const prevWrap = document.getElementById('issue-image-preview-wrap');
      const prevImg = document.getElementById('issue-image-preview');
      const fnEl = document.getElementById('issue-image-filename');
      const clearBtn = document.getElementById('btn-clear-issue-image');
      if (f && prevWrap && prevImg) {
        if (f.size > 10 * 1024 * 1024) {
          showToast('附圖大小不可超過 10 MB', 'error');
          imgInput.value = '';
          prevWrap.classList.add('hidden');
          if (fnEl) fnEl.textContent = '尚未選擇圖片';
          if (clearBtn) clearBtn.classList.add('hidden');
          return;
        }
        prevImg.src = URL.createObjectURL(f);
        prevWrap.classList.remove('hidden');
        if (fnEl) fnEl.textContent = f.name;
        if (clearBtn) clearBtn.classList.remove('hidden');
      } else {
        if (prevWrap) prevWrap.classList.add('hidden');
        if (fnEl) fnEl.textContent = '尚未選擇圖片';
        if (clearBtn) clearBtn.classList.add('hidden');
      }
    });
  }

  document.getElementById('btn-clear-issue-image')?.addEventListener('click', () => {
    if (imgInput) imgInput.value = '';
    document.getElementById('issue-image-preview-wrap')?.classList.add('hidden');
    const fnEl = document.getElementById('issue-image-filename');
    if (fnEl) fnEl.textContent = '尚未選擇圖片';
    document.getElementById('btn-clear-issue-image')?.classList.add('hidden');
  });

  // Submit issue report
  const formIssue = document.getElementById('form-report-issue');
  if (formIssue) {
    formIssue.addEventListener('submit', async e => {
      e.preventDefault();
      if (!state.user) return;
      const title = document.getElementById('issue-title').value.trim();
      const content = document.getElementById('issue-content').value.trim();
      if (!title || !content) {
        showToast('請填寫問題標題與內容', 'error');
        return;
      }
      const btn = document.getElementById('btn-submit-issue');
      btn.disabled = true;
      btn.textContent = '送出中...';
      try {
        let imageBase64 = '';
        let imageName = '';
        let imageMimeType = '';
        const f = imgInput && imgInput.files && imgInput.files[0];
        if (f) {
          imageBase64 = await fileToBase64(f);
          imageName = f.name;
          imageMimeType = f.type || 'image/png';
        }
        await portalCloudRequest({
          action: 'submitIssueReport',
          userId: state.user.id,
          userName: state.user.name,
          title,
          content,
          imageBase64,
          imageName,
          imageMimeType
        });
        closeModal('modal-report-issue');
        updateUserTopbar();
        showToast('已成功送出問題回報，感謝您的回饋！', 'success');
      } catch (err) {
        showToast('回報送出失敗：' + friendlyCloudError(err), 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = '送出回報';
      }
    });
  }
});

function renderCurrentReminderBox() {
  const box = document.getElementById('ref-remind-current-box');
  const listEl = document.getElementById('ref-remind-current-list');
  if (!box || !listEl || !state.user) return;
  const uid = String(state.user.id || '').trim().toLowerCase();
  const rems = (state.reflectionReminders || [])
    .filter(r => String(r.userId || '').trim().toLowerCase() === uid && r.status === 'active' && !isNaN(Date.parse(r.nextSendIso)))
    .sort((a, b) => Date.parse(a.nextSendIso) - Date.parse(b.nextSendIso));

  if (rems.length > 0) {
    const freqLabels = { once: '僅提醒一次', daily: '每天一次', every12h: '每 12 小時一次', every6h: '每 6 小時一次' };
    listEl.innerHTML = rems
      .map(rem => {
        const dtStr = new Date(rem.nextSendIso).toLocaleString('zh-TW');
        const isPast = Date.parse(rem.nextSendIso) <= Date.now();
        return `
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; padding:6px 8px; background:#ffffff; border:1px solid #ccfbf1; border-radius:6px;">
            <span style="font-size:12.5px; color:#0f766e;">${dtStr}（${freqLabels[rem.frequency] || '僅提醒一次'}）${isPast ? ' · <em>即將寄出</em>' : ''}</span>
            <button type="button" class="btn-danger-sm" style="font-size:11.5px; padding:3px 8px; flex-shrink:0;" onclick="event.stopPropagation(); cancelSingleReminder('${escapeAttr(rem.createdAt || '')}', '${escapeAttr(rem.nextSendIso || '')}', this)">取消</button>
          </div>`;
      })
      .join('');
    box.classList.remove('hidden');
  } else {
    box.classList.add('hidden');
  }
}

window.cancelSingleReminder = async function (createdAt, nextSendIso, btnEl) {
  if (!state.user) return;
  if (btnEl) {
    btnEl.disabled = true;
    btnEl.textContent = '取消中...';
  }
  try {
    await portalCloudRequest({
      action: 'cancelReflectionReminder',
      userId: state.user.id,
      createdAt,
      nextSendIso
    });
    renderCurrentReminderBox();
    if (typeof renderManageRemindersModalList === 'function') renderManageRemindersModalList();
    showToast('已取消該筆定時寄信提醒', 'success');
  } catch (err) {
    if (btnEl) {
      btnEl.disabled = false;
      btnEl.textContent = '取消';
    }
    showToast('取消失敗：' + friendlyCloudError(err), 'error');
  }
};

// ==================== MANAGE REMINDERS MODAL (ADD / EDIT / CANCEL) ====================
const mgrDtState = {
  viewYear: new Date().getFullYear(),
  viewMonth: new Date().getMonth(),
  selYear: new Date().getFullYear(),
  selMonth: new Date().getMonth(),
  selDay: new Date().getDate(),
  hour: 12,
  minute: 0
};
let editingReminderTarget = null; // { createdAt, nextSendIso } or null

function getMgrCustomDateMs() {
  return new Date(mgrDtState.selYear, mgrDtState.selMonth, mgrDtState.selDay, mgrDtState.hour, mgrDtState.minute, 0, 0).getTime();
}

function setMgrSelectValue(containerId, hiddenId, value) {
  const wrap = document.getElementById(containerId);
  const hidden = document.getElementById(hiddenId);
  if (!wrap || !hidden) return;
  const opt = wrap.querySelector(`.custom-select-opt[data-value="${value}"]`);
  if (!opt || opt.disabled) return;
  hidden.value = value;
  wrap.querySelectorAll('.custom-select-opt').forEach(b => b.classList.remove('selected'));
  opt.classList.add('selected');
  const lbl = wrap.querySelector('.custom-select-label');
  if (lbl) lbl.textContent = opt.textContent.trim();
  if (hiddenId === 'mgr-remind-preset') {
    const cWrap = document.getElementById('mgr-remind-custom-wrap');
    if (cWrap) {
      if (value === 'custom') {
        cWrap.classList.remove('hidden');
        renderMgrDtCalendar();
      } else {
        cWrap.classList.add('hidden');
      }
    }
  }
}

function renderMgrDtCalendar() {
  const grid = document.getElementById('mgr-cdt-days-grid');
  const label = document.getElementById('mgr-cdt-month-label');
  const hrEl = document.getElementById('mgr-cdt-hr-val');
  const minEl = document.getElementById('mgr-cdt-min-val');
  const prevEl = document.getElementById('mgr-cdt-preview');
  if (!grid || !label) return;

  const y = mgrDtState.viewYear;
  const m = mgrDtState.viewMonth;
  label.textContent = `${y} 年 ${m + 1} 月`;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const cfg = state.reflectionSettings || {};
  const dlDate = new Date(Date.parse(cfg.deadlineIso || '2027-01-08T23:59:59+08:00'));
  const dlDayEnd = new Date(dlDate.getFullYear(), dlDate.getMonth(), dlDate.getDate(), 23, 59, 59);

  const firstDow = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  let html = '';
  for (let i = 0; i < firstDow; i++) html += '<span></span>';
  for (let d = 1; d <= daysInMonth; d++) {
    const cellDate = new Date(y, m, d);
    const disabled = cellDate < today || cellDate > dlDayEnd;
    const isSel = y === mgrDtState.selYear && m === mgrDtState.selMonth && d === mgrDtState.selDay;
    html += `<button type="button" class="cdt-day${isSel ? ' selected' : ''}" data-day="${d}" ${disabled ? 'disabled' : ''}>${d}</button>`;
  }
  grid.innerHTML = html;
  grid.querySelectorAll('.cdt-day:not(:disabled)').forEach(btn => {
    btn.addEventListener('click', () => {
      mgrDtState.selYear = y;
      mgrDtState.selMonth = m;
      mgrDtState.selDay = Number(btn.getAttribute('data-day'));
      renderMgrDtCalendar();
    });
  });

  if (hrEl) hrEl.textContent = String(mgrDtState.hour).padStart(2, '0');
  if (minEl) minEl.textContent = String(mgrDtState.minute).padStart(2, '0');
  if (prevEl) {
    const dt = new Date(getMgrCustomDateMs());
    prevEl.textContent = `預計提醒：${dt.getFullYear()}/${dt.getMonth() + 1}/${dt.getDate()} ${String(mgrDtState.hour).padStart(2, '0')}:${String(mgrDtState.minute).padStart(2, '0')}`;
  }
}

function resetManageReminderForm(remainMs) {
  editingReminderTarget = null;
  document.getElementById('manage-rem-mode-title').textContent = '➕ 新增提醒';
  document.getElementById('btn-manage-rem-reset-mode')?.classList.add('hidden');
  document.getElementById('btn-manage-rem-submit').textContent = '確認新增';

  const cfgRem = state.reflectionSettings || {};
  const dlMs = Date.parse(cfgRem.deadlineIso || '2027-01-08T23:59:59+08:00');
  const rem = typeof remainMs === 'number' ? remainMs : (isNaN(dlMs) ? 86400000 * 10 : dlMs - Date.now());
  const wrap = document.getElementById('cs-mgr-preset');
  if (wrap) {
    const setDis = (v, dis) => { const b = wrap.querySelector(`.custom-select-opt[data-value="${v}"]`); if (b) b.disabled = dis; };
    setDis('24h', rem < 86400000);
    setDis('12h', rem < 43200000);
    setDis('6h', rem < 21600000);
    if (rem >= 86400000) setMgrSelectValue('cs-mgr-preset', 'mgr-remind-preset', '24h');
    else if (rem >= 43200000) setMgrSelectValue('cs-mgr-preset', 'mgr-remind-preset', '12h');
    else if (rem >= 21600000) setMgrSelectValue('cs-mgr-preset', 'mgr-remind-preset', '6h');
    else setMgrSelectValue('cs-mgr-preset', 'mgr-remind-preset', '1h');
  }
  setMgrSelectValue('cs-mgr-freq', 'mgr-remind-freq', 'once');
  renderManageRemindersModalList();
}

window.selectReminderForEdit = function (createdAt, nextSendIso, frequency) {
  editingReminderTarget = { createdAt, nextSendIso };
  document.getElementById('manage-rem-mode-title').textContent = '✏️ 修改已選取的提醒';
  document.getElementById('btn-manage-rem-reset-mode')?.classList.remove('hidden');
  document.getElementById('btn-manage-rem-submit').textContent = '確認修改';

  const dt = new Date(Date.parse(nextSendIso));
  if (!isNaN(dt.getTime())) {
    mgrDtState.viewYear = mgrDtState.selYear = dt.getFullYear();
    mgrDtState.viewMonth = mgrDtState.selMonth = dt.getMonth();
    mgrDtState.selDay = dt.getDate();
    mgrDtState.hour = dt.getHours();
    mgrDtState.minute = Math.floor(dt.getMinutes() / 15) * 15;
  }
  setMgrSelectValue('cs-mgr-preset', 'mgr-remind-preset', 'custom');
  setMgrSelectValue('cs-mgr-freq', 'mgr-remind-freq', frequency || 'once');
  renderManageRemindersModalList();
};

function renderManageRemindersModalList() {
  const wrap = document.getElementById('manage-rem-list-wrap');
  const listEl = document.getElementById('manage-rem-list');
  if (!wrap || !listEl || !state.user) return;
  const uid = String(state.user.id || '').trim().toLowerCase();
  const rems = (state.reflectionReminders || [])
    .filter(r => String(r.userId || '').trim().toLowerCase() === uid && r.status === 'active' && !isNaN(Date.parse(r.nextSendIso)))
    .sort((a, b) => Date.parse(a.nextSendIso) - Date.parse(b.nextSendIso));

  if (rems.length > 0) {
    const freqLabels = { once: '僅提醒一次', daily: '每天一次', every12h: '每 12 小時一次', every6h: '每 6 小時一次' };
    listEl.innerHTML = rems
      .map(rem => {
        const dtStr = new Date(rem.nextSendIso).toLocaleString('zh-TW');
        const isPast = Date.parse(rem.nextSendIso) <= Date.now();
        const isSel =
          editingReminderTarget &&
          editingReminderTarget.createdAt === (rem.createdAt || '') &&
          editingReminderTarget.nextSendIso === (rem.nextSendIso || '');
        return `
          <div class="rem-row-item ${isSel ? 'is-selected' : ''}" onclick="selectReminderForEdit('${escapeAttr(rem.createdAt || '')}', '${escapeAttr(rem.nextSendIso || '')}', '${escapeAttr(rem.frequency || 'once')}')">
            <span style="font-size:12.5px; color:#0f766e;">${dtStr}（${freqLabels[rem.frequency] || '僅提醒一次'}）${isPast ? ' · <em>即將寄出</em>' : ''}</span>
            <button type="button" class="btn-danger-sm" style="font-size:11.5px; padding:3px 8px; flex-shrink:0;" onclick="event.stopPropagation(); cancelSingleReminder('${escapeAttr(rem.createdAt || '')}', '${escapeAttr(rem.nextSendIso || '')}', this)">取消</button>
          </div>`;
      })
      .join('');
    wrap.classList.remove('hidden');
  } else {
    wrap.classList.add('hidden');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const tmr = new Date(Date.now() + 86400000);
  mgrDtState.viewYear = mgrDtState.selYear = tmr.getFullYear();
  mgrDtState.viewMonth = mgrDtState.selMonth = tmr.getMonth();
  mgrDtState.selDay = tmr.getDate();
  mgrDtState.hour = tmr.getHours();
  mgrDtState.minute = 0;

  [['cs-mgr-preset', 'mgr-remind-preset'], ['cs-mgr-freq', 'mgr-remind-freq']].forEach(([cid, hid]) => {
    const wrap = document.getElementById(cid);
    if (!wrap) return;
    const trig = wrap.querySelector('.custom-select-trigger');
    const menu = wrap.querySelector('.custom-select-menu');
    trig.addEventListener('click', e => {
      e.stopPropagation();
      const isOpen = wrap.classList.contains('open');
      document.querySelectorAll('.custom-select.open').forEach(el => {
        el.classList.remove('open');
        el.querySelector('.custom-select-menu')?.classList.add('hidden');
      });
      if (!isOpen) {
        wrap.classList.add('open');
        menu.classList.remove('hidden');
      }
    });
    wrap.querySelectorAll('.custom-select-opt').forEach(opt => {
      opt.addEventListener('click', () => {
        if (opt.disabled) return;
        setMgrSelectValue(cid, hid, opt.getAttribute('data-value'));
        wrap.classList.remove('open');
        menu.classList.add('hidden');
      });
    });
  });

  document.getElementById('mgr-cdt-prev-month')?.addEventListener('click', () => {
    mgrDtState.viewMonth -= 1;
    if (mgrDtState.viewMonth < 0) { mgrDtState.viewMonth = 11; mgrDtState.viewYear -= 1; }
    renderMgrDtCalendar();
  });
  document.getElementById('mgr-cdt-next-month')?.addEventListener('click', () => {
    mgrDtState.viewMonth += 1;
    if (mgrDtState.viewMonth > 11) { mgrDtState.viewMonth = 0; mgrDtState.viewYear += 1; }
    renderMgrDtCalendar();
  });
  document.getElementById('mgr-cdt-hr-minus')?.addEventListener('click', () => {
    mgrDtState.hour = (mgrDtState.hour + 23) % 24;
    renderMgrDtCalendar();
  });
  document.getElementById('mgr-cdt-hr-plus')?.addEventListener('click', () => {
    mgrDtState.hour = (mgrDtState.hour + 1) % 24;
    renderMgrDtCalendar();
  });
  document.getElementById('mgr-cdt-min-minus')?.addEventListener('click', () => {
    mgrDtState.minute = (mgrDtState.minute + 45) % 60;
    renderMgrDtCalendar();
  });
  document.getElementById('mgr-cdt-min-plus')?.addEventListener('click', () => {
    mgrDtState.minute = (mgrDtState.minute + 15) % 60;
    renderMgrDtCalendar();
  });

  document.getElementById('btn-manage-rem-reset-mode')?.addEventListener('click', () => resetManageReminderForm());

  document.getElementById('btn-manage-rem-submit')?.addEventListener('click', async () => {
    if (!state.user || !state.user.email) return;
    const cfg = state.reflectionSettings || {};
    const deadlineMs = Date.parse(cfg.deadlineIso || '2027-01-08T23:59:59+08:00');
    const nowMs = Date.now();
    const preset = document.getElementById('mgr-remind-preset')?.value || '24h';
    let nextMs = nowMs + 86400000;
    if (preset === '24h') nextMs = nowMs + 86400000;
    else if (preset === '12h') nextMs = nowMs + 43200000;
    else if (preset === '6h') nextMs = nowMs + 21600000;
    else if (preset === '1h') nextMs = nowMs + 3600000;
    else if (preset === 'custom') nextMs = getMgrCustomDateMs();

    if (isNaN(nextMs) || nextMs <= nowMs) {
      showToast('請選擇未來的提醒時間', 'error');
      return;
    }
    if (!isNaN(deadlineMs) && nextMs >= deadlineMs) {
      showToast('提醒時間不可超過截止時間（2027/1/8 23:59）', 'error');
      return;
    }

    const frequency = document.getElementById('mgr-remind-freq')?.value || 'once';
    const btn = document.getElementById('btn-manage-rem-submit');
    const isEdit = Boolean(editingReminderTarget);
    btn.disabled = true;
    btn.textContent = isEdit ? '修改中...' : '新增中...';
    try {
      if (isEdit) {
        await portalCloudRequest({
          action: 'updateReflectionReminder',
          userId: state.user.id,
          origCreatedAt: editingReminderTarget.createdAt,
          origNextSendIso: editingReminderTarget.nextSendIso,
          nextSendIso: new Date(nextMs).toISOString(),
          frequency
        });
        showToast(`已更新提醒時間為 ${new Date(nextMs).toLocaleString('zh-TW')}！`, 'success');
      } else {
        await portalCloudRequest({
          action: 'scheduleReflectionReminder',
          userId: state.user.id,
          userName: state.user.name,
          email: state.user.email,
          nextSendIso: new Date(nextMs).toISOString(),
          frequency
        });
        showToast(`已新增提醒：${new Date(nextMs).toLocaleString('zh-TW')}！`, 'success');
      }
      resetManageReminderForm();
    } catch (err) {
      showToast((isEdit ? '修改失敗：' : '新增失敗：') + friendlyCloudError(err), 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = editingReminderTarget ? '確認修改' : '確認新增';
    }
  });
});
