/**
 * 科技文選 — 雲端資料 API (Google Apps Script)  v2
 * --------------------------------------------------------------
 * 1. 帳號與密碼雜湊跨裝置同步（第 1 個工作表）
 * 2. 各組報告資訊（工作表「報告資訊」）
 * 3. 全班評分紀錄（工作表「評分紀錄」）
 * 4. 各組上傳簡報 → 存進 Google Drive 資料夾
 *
 * 對應私人試算表：科技文選_帳號與密碼雜湊資料庫
 * Spreadsheet ID: 1mDdrTCfHW6fihf7nVi-zveMJINFfUbvprnMRmEzV6c8
 *
 * 帳號工作表欄位 (A~H)：
 * A: id | B: name | C: email | D: groupOrder | E: role | F: active | G: passwordHash | H: passwordUpdatedAt
 *
 * ⚠️ 更新方式：貼上本檔全部內容 → 儲存 → 「部署」→「管理部署作業」→ 鉛筆圖示 →
 *    版本選「新版本」→「部署」。（這樣網址不會改變，網站不用改設定）
 *    第一次執行會要求授權 Google Drive，請按「允許」。
 */

const SHEET_ID = '1mDdrTCfHW6fihf7nVi-zveMJINFfUbvprnMRmEzV6c8';
const UPLOAD_FOLDER_ID = '1sQZsZQxmORHisAjgWAwe8qw5lROCjWCz'; // 科技文選_各組上傳簡報 (網站自動儲存)
const GROUPS_SHEET = '報告資訊';
const RATINGS_SHEET = '評分紀錄';
const REFLECTIONS_SHEET = '期末心得';
const REFLECTION_SETTINGS_SHEET = '心得設定';
const REFLECTION_REMINDERS_SHEET = '心得提醒排程';
const ISSUES_SHEET = '問題回報';
const ISSUE_HEADERS = ['回報ID', '回報者學號', '回報者姓名', '問題標題', '問題內容', '附圖連結', '狀態', '回報時間'];
const REFLECTION_REMINDER_HEADERS = ['學號', '姓名', '信箱', '下次寄信時間', '頻率', '狀態', '建立時間'];
const MAX_UPLOAD_MB = 30;

const GROUP_HEADERS = ['組別', '報告題目', '參考來源', '上傳檔案(JSON)', '最後更新'];
const RATING_HEADERS = ['評分ID', '組別', '評分者信箱', '評分者姓名', '時間', '內容掌握', '簡報設計', '口語台風', '時間問答', '團隊表現', '總分', '評語'];
const SCORE_KEYS = ['content', 'visuals', 'delivery', 'qna', 'teamwork'];
const REFLECTION_HEADERS = ['學號', '姓名', '組別', '狀態', '字數', '心得內容', '最後更新時間', '總評分', '管理員評語'];
const REFLECTION_SETTINGS_HEADERS = ['publicOpen', 'manualOpenAll', 'allowedUserIds', 'deadlineIso', 'updatedAt'];
const DEFAULT_REFLECTION_DEADLINE = '2027-01-08T23:59:59+08:00';

// ==================== 共用工具 ====================
function getSpreadsheet() {
  return SpreadsheetApp.openById(SHEET_ID);
}

function getAccountsSheet() {
  return getSpreadsheet().getSheets()[0];
}

function getOrCreateSheet(name, headers) {
  const ss = getSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function withLock(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

// ==================== 帳號 ====================
function readAccounts() {
  const values = getAccountsSheet().getDataRange().getValues();
  const accounts = [];
  for (let i = 1; i < values.length; i++) {
    const r = values[i];
    if (!r[0] && !r[2]) continue;
    accounts.push({
      id: String(r[0] || '').trim(),
      name: String(r[1] || '').trim(),
      email: String(r[2] || '').trim().toLowerCase(),
      groupOrder: r[3] ? Number(r[3]) : null,
      role: String(r[4] || 'student').trim(),
      active: String(r[5]).toUpperCase() !== 'FALSE',
      passwordHash: String(r[6] || '').trim(),
      password: String(r[6] || '').trim(),
      passwordUpdatedAt: r[7] ? String(r[7]).trim() : null
    });
  }
  return accounts;
}

// ==================== 報告資訊 & 評分 ====================
function readPortalData() {
  const ss = getSpreadsheet();
  const gSheet = ss.getSheetByName(GROUPS_SHEET);
  const rSheet = ss.getSheetByName(RATINGS_SHEET);
  const groups = [];
  const ratings = [];

  if (gSheet) {
    const gv = gSheet.getDataRange().getDisplayValues();
    for (let i = 1; i < gv.length; i++) {
      const r = gv[i];
      if (!r[0]) continue;
      let files = [];
      try {
        files = r[3] ? JSON.parse(r[3]) : [];
      } catch (e) {
        files = [];
      }
      groups.push({ order: Number(r[0]), title: r[1], sourceUrl: r[2], files: files, updatedAt: r[4] });
    }
  }

  if (rSheet) {
    const rv = rSheet.getDataRange().getDisplayValues();
    for (let i = 1; i < rv.length; i++) {
      const r = rv[i];
      if (!r[0]) continue;
      const scores = {};
      SCORE_KEYS.forEach((k, idx) => (scores[k] = Number(r[5 + idx]) || 0));
      ratings.push({
        id: r[0],
        groupOrder: Number(r[1]),
        reviewerEmail: String(r[2]).toLowerCase(),
        reviewerName: r[3],
        timestamp: r[4],
        scores: scores,
        comment: r[11] || ''
      });
    }
  }

  const reflections = [];
  const rfSheet = ss.getSheetByName(REFLECTIONS_SHEET);
  if (rfSheet) {
    const rfv = rfSheet.getDataRange().getDisplayValues();
    for (let i = 1; i < rfv.length; i++) {
      const r = rfv[i];
      if (!r[0]) continue;
      reflections.push({
        userId: String(r[0]).trim(),
        userName: String(r[1] || '').trim(),
        groupOrder: r[2] ? Number(r[2]) : null,
        status: String(r[3] || 'draft').trim(),
        charCount: Number(r[4]) || 0,
        content: String(r[5] || ''),
        updatedAt: String(r[6] || ''),
        score: r[7] !== '' && r[7] !== undefined ? Number(r[7]) : null,
        adminComment: String(r[8] || '')
      });
    }
  }

  let reflectionSettings = {
    publicOpen: false,
    manualOpenAll: false,
    allowedUserIds: [],
    deadlineIso: DEFAULT_REFLECTION_DEADLINE,
    updatedAt: ''
  };
  const rsSheet = ss.getSheetByName(REFLECTION_SETTINGS_SHEET);
  if (rsSheet) {
    const rsv = rsSheet.getDataRange().getDisplayValues();
    if (rsv.length >= 2) {
      const r = rsv[1];
      reflectionSettings = {
        publicOpen: String(r[0]).toUpperCase() === 'TRUE',
        manualOpenAll: String(r[1]).toUpperCase() === 'TRUE',
        allowedUserIds: String(r[2] || '').split(/[,，\s]+/).map(x => x.trim()).filter(Boolean),
        deadlineIso: String(r[3] || DEFAULT_REFLECTION_DEADLINE).trim() || DEFAULT_REFLECTION_DEADLINE,
        updatedAt: String(r[4] || '')
      };
    }
  }

  const issues = [];
  const isSheet = ss.getSheetByName(ISSUES_SHEET);
  if (isSheet) {
    const isv = isSheet.getDataRange().getDisplayValues();
    for (let i = 1; i < isv.length; i++) {
      const r = isv[i];
      if (!r[0]) continue;
      issues.push({
        id: String(r[0]).trim(),
        userId: String(r[1] || '').trim(),
        userName: String(r[2] || '').trim(),
        title: String(r[3] || ''),
        content: String(r[4] || ''),
        imageUrl: String(r[5] || ''),
        status: String(r[6] || 'open').trim(),
        createdAt: String(r[7] || '')
      });
    }
  }

  const reflectionReminders = [];
  const rmSheet = ss.getSheetByName(REFLECTION_REMINDERS_SHEET);
  if (rmSheet) {
    const rmv = rmSheet.getDataRange().getDisplayValues();
    for (let i = 1; i < rmv.length; i++) {
      const r = rmv[i];
      if (!r[0]) continue;
      reflectionReminders.push({
        userId: String(r[0]).trim(),
        userName: String(r[1] || '').trim(),
        email: String(r[2] || '').trim(),
        nextSendIso: String(r[3] || '').trim(),
        frequency: String(r[4] || 'once').trim(),
        status: String(r[5] || 'active').trim(),
        createdAt: String(r[6] || '').trim()
      });
    }
  }

  return {
    initialized: Boolean(gSheet && rSheet),
    groups: groups,
    ratings: ratings,
    reflections: reflections,
    reflectionSettings: reflectionSettings,
    issues: issues,
    reflectionReminders: reflectionReminders
  };
}

function findGroupRow(sheet, order) {
  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (Number(values[i][0]) === Number(order)) return { row: i + 1, values: values[i] };
  }
  return null;
}

function getGroupFiles(sheet, order) {
  const found = findGroupRow(sheet, order);
  if (!found) return [];
  try {
    return found.values[3] ? JSON.parse(found.values[3]) : [];
  } catch (e) {
    return [];
  }
}

function writeGroupFields(order, fields) {
  const sheet = getOrCreateSheet(GROUPS_SHEET, GROUP_HEADERS);
  const found = findGroupRow(sheet, order);
  const now = new Date().toISOString();
  if (found) {
    if (fields.title !== undefined) sheet.getRange(found.row, 2).setValue(fields.title);
    if (fields.sourceUrl !== undefined) sheet.getRange(found.row, 3).setValue(fields.sourceUrl);
    if (fields.files !== undefined) sheet.getRange(found.row, 4).setValue(JSON.stringify(fields.files));
    sheet.getRange(found.row, 5).setValue(now);
  } else {
    sheet.appendRow([
      Number(order),
      fields.title || '',
      fields.sourceUrl || '',
      JSON.stringify(fields.files || []),
      now
    ]);
  }
}

function getGroupFolder(order) {
  const root = DriveApp.getFolderById(UPLOAD_FOLDER_ID);
  const name = '第 ' + order + ' 組';
  const it = root.getFoldersByName(name);
  return it.hasNext() ? it.next() : root.createFolder(name);
}

// ==================== GET ====================
function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'accounts';
    if (action === 'portalData') {
      return jsonResponse({ success: true, portal: readPortalData() });
    }
    return jsonResponse({ success: true, accounts: readAccounts() });
  } catch (err) {
    return jsonResponse({ success: false, error: err.message });
  }
}

// ==================== POST ====================
function doPost(e) {
  try {
    const payload = JSON.parse((e.postData && e.postData.contents) || '{}');
    const action = payload.action;

    // ---------- 帳號 ----------
    if (action === 'updatePassword' || action === 'upsertAccount' || action === 'deleteAccount') {
      return withLock(() => handleAccountAction(action, payload));
    }

    // ---------- 報告資訊 ----------
    if (action === 'updateGroupInfo') {
      withLock(() =>
        writeGroupFields(payload.groupOrder, {
          title: String(payload.title || '').trim(),
          sourceUrl: String(payload.sourceUrl || '').trim()
        })
      );
      return jsonResponse({ success: true, portal: readPortalData() });
    }

    // ---------- 上傳簡報到 Google Drive ----------
    if (action === 'uploadFile') {
      const order = Number(payload.groupOrder);
      if (!order) throw new Error('缺少組別');
      const bytes = Utilities.base64Decode(String(payload.base64 || ''));
      if (!bytes.length) throw new Error('檔案內容是空的');
      if (bytes.length > MAX_UPLOAD_MB * 1024 * 1024) throw new Error('檔案超過 ' + MAX_UPLOAD_MB + ' MB');

      const blob = Utilities.newBlob(bytes, payload.mimeType || 'application/octet-stream', payload.fileName || 'upload');
      const driveFile = getGroupFolder(order).createFile(blob);
      try {
        driveFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      } catch (shareErr) {
        // 若帳號政策不允許公開連結，則維持私人（只有擁有者可開啟）
      }

      const record = {
        id: driveFile.getId(),
        name: payload.fileName || driveFile.getName(),
        url: driveFile.getUrl(),
        driveId: driveFile.getId(),
        size: bytes.length,
        uploadedBy: String(payload.uploadedBy || ''),
        uploadedAt: new Date().toISOString()
      };

      withLock(() => {
        const sheet = getOrCreateSheet(GROUPS_SHEET, GROUP_HEADERS);
        const files = getGroupFiles(sheet, order);
        files.unshift(record);
        writeGroupFields(order, { files: files });
      });
      return jsonResponse({ success: true, file: record, portal: readPortalData() });
    }

    // ---------- 移除簡報 ----------
    if (action === 'deleteFile') {
      const order = Number(payload.groupOrder);
      const fileId = String(payload.fileId || '');
      withLock(() => {
        const sheet = getOrCreateSheet(GROUPS_SHEET, GROUP_HEADERS);
        const files = getGroupFiles(sheet, order);
        const target = files.find(f => f.id === fileId);
        if (target && target.driveId) {
          try {
            DriveApp.getFileById(target.driveId).setTrashed(true); // 移到垃圾桶，30 天內可復原
          } catch (trashErr) {}
        }
        writeGroupFields(order, { files: files.filter(f => f.id !== fileId) });
      });
      return jsonResponse({ success: true, portal: readPortalData() });
    }

    // ---------- 新增 / 修改評分 ----------
    if (action === 'upsertRating') {
      const r = payload.rating || {};
      const email = String(r.reviewerEmail || '').trim().toLowerCase();
      const order = Number(r.groupOrder);
      if (!email || !order) throw new Error('評分資料不完整');
      const scores = SCORE_KEYS.map(k => Number((r.scores || {})[k]) || 0);
      const total = scores.reduce((a, b) => a + b, 0);

      withLock(() => {
        const sheet = getOrCreateSheet(RATINGS_SHEET, RATING_HEADERS);
        const values = sheet.getDataRange().getValues();
        let id = r.id || 'r_' + order + '_' + Date.now();
        let targetRow = -1;
        for (let i = 1; i < values.length; i++) {
          if (Number(values[i][1]) === order && String(values[i][2]).trim().toLowerCase() === email) {
            targetRow = i + 1;
            id = values[i][0] || id;
            break;
          }
        }
        const rowData = [id, order, email, r.reviewerName || '', r.timestamp || new Date().toLocaleString('zh-TW')]
          .concat(scores)
          .concat([total, String(r.comment || '')]);
        if (targetRow > 0) {
          sheet.getRange(targetRow, 1, 1, rowData.length).setValues([rowData]);
        } else {
          sheet.appendRow(rowData);
        }
      });
      return jsonResponse({ success: true, portal: readPortalData() });
    }

    // ---------- 刪除評分 ----------
    if (action === 'deleteRating') {
      const rid = String(payload.ratingId || '');
      withLock(() => {
        const sheet = getOrCreateSheet(RATINGS_SHEET, RATING_HEADERS);
        const values = sheet.getDataRange().getValues();
        for (let i = values.length - 1; i >= 1; i--) {
          if (String(values[i][0]) === rid) sheet.deleteRow(i + 1);
        }
      });
      return jsonResponse({ success: true, portal: readPortalData() });
    }

    // ---------- 期末心得：儲存草稿 / 正式繳交 ----------
    if (action === 'saveReflection') {
      const userId = String(payload.userId || '').trim();
      const userName = String(payload.userName || '').trim();
      const groupOrder = payload.groupOrder ? Number(payload.groupOrder) : '';
      const status = payload.status === 'submitted' ? 'submitted' : 'draft';
      const content = String(payload.content || '');
      const charCount = content.replace(/\s/g, '').length;
      if (!userId) throw new Error('缺少學號');
      if (status === 'submitted' && charCount < 1) throw new Error('正式繳交的心得不能為空白');

      const portalNow = readPortalData();
      const cfg = portalNow.reflectionSettings;
      const nowMs = Date.now();
      const deadlineMs = Date.parse(cfg.deadlineIso || DEFAULT_REFLECTION_DEADLINE);
      const isAllowed = cfg.manualOpenAll || cfg.allowedUserIds.indexOf(userId) !== -1 || Boolean(payload.isAdmin);
      if (!isNaN(deadlineMs) && nowMs > deadlineMs && !isAllowed) {
        throw new Error('已超過截止時間，目前停止新增與修改');
      }

      const nowIso = new Date().toISOString();
      withLock(() => {
        const sheet = getOrCreateSheet(REFLECTIONS_SHEET, REFLECTION_HEADERS);
        const values = sheet.getDataRange().getValues();
        for (let i = 1; i < values.length; i++) {
          if (String(values[i][0] || '').trim().toLowerCase() === userId.toLowerCase()) {
            const existingScore = values[i][7] !== undefined ? values[i][7] : '';
            const existingComment = values[i][8] !== undefined ? values[i][8] : '';
            const rowData = [userId, userName, groupOrder, status, charCount, content, nowIso, existingScore, existingComment];
            sheet.getRange(i + 1, 1, 1, rowData.length).setValues([rowData]);
            return;
          }
        }
        sheet.appendRow([userId, userName, groupOrder, status, charCount, content, nowIso, '', '']);
      });
      return jsonResponse({ success: true, portal: readPortalData() });
    }

    // ---------- 期末心得：刪除 ----------
    if (action === 'deleteReflection') {
      const userId = String(payload.userId || '').trim();
      if (!userId) throw new Error('缺少學號');

      const portalNow = readPortalData();
      const cfg = portalNow.reflectionSettings;
      const nowMs = Date.now();
      const deadlineMs = Date.parse(cfg.deadlineIso || DEFAULT_REFLECTION_DEADLINE);
      const isAllowed = cfg.manualOpenAll || cfg.allowedUserIds.indexOf(userId) !== -1 || Boolean(payload.isAdmin);
      if (!isNaN(deadlineMs) && nowMs > deadlineMs && !isAllowed) {
        throw new Error('已超過截止時間，目前停止刪除');
      }

      withLock(() => {
        const sheet = getOrCreateSheet(REFLECTIONS_SHEET, REFLECTION_HEADERS);
        const values = sheet.getDataRange().getValues();
        for (let i = values.length - 1; i >= 1; i--) {
          if (String(values[i][0] || '').trim().toLowerCase() === userId.toLowerCase()) {
            sheet.deleteRow(i + 1);
          }
        }
      });
      return jsonResponse({ success: true, portal: readPortalData() });
    }

    // ---------- 期末心得：管理員評分 ----------
    if (action === 'gradeReflection') {
      const userId = String(payload.userId || '').trim();
      const scoreVal = payload.score === '' || payload.score === null || payload.score === undefined ? '' : Number(payload.score);
      const adminComment = String(payload.adminComment || '').trim();
      if (!userId) throw new Error('缺少學號');

      withLock(() => {
        const sheet = getOrCreateSheet(REFLECTIONS_SHEET, REFLECTION_HEADERS);
        const values = sheet.getDataRange().getValues();
        for (let i = 1; i < values.length; i++) {
          if (String(values[i][0] || '').trim().toLowerCase() === userId.toLowerCase()) {
            sheet.getRange(i + 1, 8, 1, 2).setValues([[scoreVal, adminComment]]);
            return;
          }
        }
        throw new Error('找不到該學生的心得紀錄');
      });
      return jsonResponse({ success: true, portal: readPortalData() });
    }

    // ---------- 期末心得：排程定時提醒信 ----------
    if (action === 'scheduleReflectionReminder') {
      const userId = String(payload.userId || '').trim();
      const userName = String(payload.userName || '同學').trim();
      const email = String(payload.email || '').trim();
      const nextSendIso = String(payload.nextSendIso || '').trim();
      const frequency = String(payload.frequency || 'once').trim(); // once | daily | every12h | every6h
      if (!email || email.indexOf('@') === -1) throw new Error('無效的信箱');
      const nextMs = Date.parse(nextSendIso);
      const portalNow = readPortalData();
      const deadlineMs = Date.parse((portalNow.reflectionSettings && portalNow.reflectionSettings.deadlineIso) || DEFAULT_REFLECTION_DEADLINE);
      if (isNaN(nextMs)) throw new Error('提醒時間格式錯誤');
      if (!isNaN(deadlineMs) && (deadlineMs - Date.now() < 3600000 || nextMs >= deadlineMs)) {
        throw new Error('距離截止不到 1 小時或提醒時間已超過截止時間，無法設定提醒');
      }

      const nowIso = new Date().toISOString();
      withLock(() => {
        const sheet = getOrCreateSheet(REFLECTION_REMINDERS_SHEET, REFLECTION_REMINDER_HEADERS);
        const rowData = [userId, userName, email, new Date(nextMs).toISOString(), frequency, 'active', nowIso];
        sheet.appendRow(rowData);
      });
      return jsonResponse({ success: true, scheduled: true, portal: readPortalData() });
    }

    // ---------- 期末心得：修改定時提醒排程 ----------
    if (action === 'updateReflectionReminder') {
      const userId = String(payload.userId || '').trim().toLowerCase();
      const origCreatedAt = String(payload.origCreatedAt || '').trim();
      const origNextSendIso = String(payload.origNextSendIso || '').trim();
      const nextSendIso = String(payload.nextSendIso || '').trim();
      const frequency = String(payload.frequency || 'once').trim();
      const nextMs = Date.parse(nextSendIso);
      const portalNow = readPortalData();
      const deadlineMs = Date.parse((portalNow.reflectionSettings && portalNow.reflectionSettings.deadlineIso) || DEFAULT_REFLECTION_DEADLINE);
      if (isNaN(nextMs)) throw new Error('提醒時間格式錯誤');
      if (!isNaN(deadlineMs) && (deadlineMs - Date.now() < 3600000 || nextMs >= deadlineMs)) {
        throw new Error('距離截止不到 1 小時或提醒時間已超過截止時間，無法設定提醒');
      }

      withLock(() => {
        const sheet = getOrCreateSheet(REFLECTION_REMINDERS_SHEET, REFLECTION_REMINDER_HEADERS);
        const values = sheet.getDataRange().getDisplayValues();
        for (let i = 1; i < values.length; i++) {
          const rowUid = String(values[i][0] || '').trim().toLowerCase();
          if (rowUid !== userId) continue;
          if (origCreatedAt && String(values[i][6] || '').trim() !== origCreatedAt) continue;
          if (!origCreatedAt && origNextSendIso && String(values[i][3] || '').trim() !== origNextSendIso) continue;
          sheet.getRange(i + 1, 4, 1, 2).setValues([[new Date(nextMs).toISOString(), frequency]]);
          return;
        }
        throw new Error('找不到要修改的提醒排程');
      });
      return jsonResponse({ success: true, portal: readPortalData() });
    }

    // ---------- 期末心得：取消定時提醒排程 ----------
    if (action === 'cancelReflectionReminder') {
      const userId = String(payload.userId || '').trim().toLowerCase();
      const createdAt = String(payload.createdAt || '').trim();
      const nextSendIso = String(payload.nextSendIso || '').trim();
      withLock(() => {
        const sheet = getOrCreateSheet(REFLECTION_REMINDERS_SHEET, REFLECTION_REMINDER_HEADERS);
        const values = sheet.getDataRange().getDisplayValues();
        for (let i = values.length - 1; i >= 1; i--) {
          const rowUid = String(values[i][0] || '').trim().toLowerCase();
          if (rowUid !== userId) continue;
          if (createdAt && String(values[i][6] || '').trim() !== createdAt) continue;
          if (!createdAt && nextSendIso && String(values[i][3] || '').trim() !== nextSendIso) continue;
          sheet.deleteRow(i + 1);
          if (createdAt || nextSendIso) break;
        }
      });
      return jsonResponse({ success: true, portal: readPortalData() });
    }

    // ---------- 期末心得：寄送提醒信 ----------
    if (action === 'sendReflectionReminderEmail') {
      const email = String(payload.email || '').trim();
      const userName = String(payload.userName || '同學').trim();
      const deadlineText = String(payload.deadlineText || '2027/1/8 23:59');
      if (!email || email.indexOf('@') === -1) throw new Error('無效的信箱');
      MailApp.sendEmail(
        email,
        '【科技文選】期末心得繳交提醒',
        userName + ' 同學您好：\n\n提醒您尚未完成「科技文選」期末課程心得的撰寫與繳交。\n\n・繳交截止時間：' + deadlineText + '\n・入口網站：https://pengu1nbest.github.io/sci-report-portal/\n\n請於截止時間前登入網站並進入「期末心得」分頁完成填寫與繳交！'
      );
      return jsonResponse({ success: true, sent: true });
    }

    // ---------- 網站問題回報 ----------
    if (action === 'submitIssueReport') {
      const userId = String(payload.userId || '').trim();
      const userName = String(payload.userName || '').trim();
      const title = String(payload.title || '').trim();
      const content = String(payload.content || '').trim();
      if (!title || !content) throw new Error('問題標題與內容皆為必填');

      let imageUrl = '';
      if (payload.imageBase64) {
        const bytes = Utilities.base64Decode(String(payload.imageBase64));
        if (bytes.length > 10 * 1024 * 1024) throw new Error('附圖大小不可超過 10 MB');
        const root = DriveApp.getFolderById(UPLOAD_FOLDER_ID);
        const it = root.getFoldersByName('問題回報附圖');
        const folder = it.hasNext() ? it.next() : root.createFolder('問題回報附圖');
        const blob = Utilities.newBlob(bytes, payload.imageMimeType || 'image/png', payload.imageName || ('issue_' + Date.now() + '.png'));
        const driveFile = folder.createFile(blob);
        try {
          driveFile.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        } catch (e) {}
        imageUrl = driveFile.getUrl();
      }

      const id = 'iss_' + Date.now();
      const nowIso = new Date().toISOString();
      withLock(() => {
        const sheet = getOrCreateSheet(ISSUES_SHEET, ISSUE_HEADERS);
        sheet.appendRow([id, userId, userName, title, content, imageUrl, 'open', nowIso]);
      });
      return jsonResponse({ success: true, portal: readPortalData() });
    }

    // ---------- 開發者更新問題回報狀態 ----------
    if (action === 'updateIssueStatus') {
      const id = String(payload.id || '').trim();
      const status = payload.status === 'resolved' ? 'resolved' : 'open';
      withLock(() => {
        const sheet = getOrCreateSheet(ISSUES_SHEET, ISSUE_HEADERS);
        const values = sheet.getDataRange().getValues();
        for (let i = 1; i < values.length; i++) {
          if (String(values[i][0] || '').trim() === id) {
            sheet.getRange(i + 1, 7).setValue(status);
            return;
          }
        }
      });
      return jsonResponse({ success: true, portal: readPortalData() });
    }

    // ---------- 期末心得：管理員更新開放設定 ----------
    if (action === 'updateReflectionSettings') {
      const publicOpen = Boolean(payload.publicOpen);
      const manualOpenAll = Boolean(payload.manualOpenAll);
      const allowedList = Array.isArray(payload.allowedUserIds)
        ? payload.allowedUserIds.map(x => String(x).trim()).filter(Boolean)
        : String(payload.allowedUserIds || '').split(/[,，\s]+/).map(x => x.trim()).filter(Boolean);
      const deadlineIso = String(payload.deadlineIso || DEFAULT_REFLECTION_DEADLINE).trim() || DEFAULT_REFLECTION_DEADLINE;
      const nowIso = new Date().toISOString();

      withLock(() => {
        const sheet = getOrCreateSheet(REFLECTION_SETTINGS_SHEET, REFLECTION_SETTINGS_HEADERS);
        sheet.getRange(2, 1, 1, 5).setValues([[
          publicOpen ? 'TRUE' : 'FALSE',
          manualOpenAll ? 'TRUE' : 'FALSE',
          allowedList.join(', '),
          deadlineIso,
          nowIso
        ]]);
      });
      return jsonResponse({ success: true, portal: readPortalData() });
    }

    return jsonResponse({ success: false, error: '未知的操作類型: ' + action });
  } catch (err) {
    return jsonResponse({ success: false, error: err.message });
  }
}

// ==================== 帳號操作（與 v1 相同） ====================
function handleAccountAction(action, payload) {
  const sheet = getAccountsSheet();
  const values = sheet.getDataRange().getValues();

  if (action === 'updatePassword') {
    const targetId = String(payload.id || '').trim().toLowerCase();
    const targetEmail = String(payload.email || '').trim().toLowerCase();
    const newHash = String(payload.passwordHash || '').trim();
    const updatedAt = String(payload.passwordUpdatedAt || new Date().toISOString());

    for (let i = 1; i < values.length; i++) {
      const rowId = String(values[i][0] || '').trim().toLowerCase();
      const rowEmail = String(values[i][2] || '').trim().toLowerCase();
      if ((targetId && rowId === targetId) || (targetEmail && rowEmail === targetEmail)) {
        if (newHash) sheet.getRange(i + 1, 7).setValue(newHash);
        sheet.getRange(i + 1, 8).setValue(updatedAt);
        return jsonResponse({ success: true, updated: true });
      }
    }
    return jsonResponse({ success: false, error: '找不到對應帳號' });
  }

  if (action === 'upsertAccount') {
    const acc = payload.account || {};
    const origEmail = String(payload.originalEmail || acc.email || '').trim().toLowerCase();
    const rowData = [
      String(acc.id || '').trim(),
      String(acc.name || '').trim(),
      String(acc.email || '').trim().toLowerCase(),
      acc.groupOrder ? Number(acc.groupOrder) : '',
      acc.role === 'admin' ? 'admin' : 'student',
      acc.active !== false ? 'TRUE' : 'FALSE',
      String(acc.passwordHash || acc.password || '').trim(),
      acc.passwordUpdatedAt ? String(acc.passwordUpdatedAt) : ''
    ];

    for (let i = 1; i < values.length; i++) {
      const rowEmail = String(values[i][2] || '').trim().toLowerCase();
      const rowId = String(values[i][0] || '').trim().toLowerCase();
      if (rowEmail === origEmail || (acc.id && rowId === String(acc.id).trim().toLowerCase())) {
        sheet.getRange(i + 1, 1, 1, 8).setValues([rowData]);
        return jsonResponse({ success: true, mode: 'updated' });
      }
    }

    sheet.appendRow(rowData);
    return jsonResponse({ success: true, mode: 'inserted' });
  }

  if (action === 'deleteAccount') {
    const targetEmail = String(payload.email || '').trim().toLowerCase();
    for (let i = 1; i < values.length; i++) {
      const rowEmail = String(values[i][2] || '').trim().toLowerCase();
      if (rowEmail === targetEmail) {
        sheet.deleteRow(i + 1);
        return jsonResponse({ success: true, deleted: true });
      }
    }
    return jsonResponse({ success: false, error: '找不到要刪除的帳號' });
  }

  return jsonResponse({ success: false, error: '未知的操作類型: ' + action });
}

// ==================== 定時觸發：自動寄送已到期的心得提醒信 ====================
// 請在 Apps Script 左側「觸發條件」新增時間驅動觸發：每小時執行一次 processDueReflectionReminders
function processDueReflectionReminders() {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName(REFLECTION_REMINDERS_SHEET);
  if (!sheet) return;
  const portal = readPortalData();
  const deadlineMs = Date.parse((portal.reflectionSettings && portal.reflectionSettings.deadlineIso) || DEFAULT_REFLECTION_DEADLINE);
  const submittedIds = new Set(
    (portal.reflections || []).filter(r => r.status === 'submitted').map(r => String(r.userId).trim().toLowerCase())
  );
  const nowMs = Date.now();
  const values = sheet.getDataRange().getValues();
  const freqMsMap = { daily: 86400000, every12h: 43200000, every6h: 21600000 };

  for (let i = 1; i < values.length; i++) {
    const [userId, userName, email, nextSendStr, freq, status] = values[i];
    if (String(status) !== 'active' || !email) continue;
    const uid = String(userId || '').trim().toLowerCase();
    if (submittedIds.has(uid) || (!isNaN(deadlineMs) && nowMs >= deadlineMs)) {
      sheet.getRange(i + 1, 6).setValue('done');
      continue;
    }
    const nextMs = Date.parse(nextSendStr);
    if (isNaN(nextMs) || nowMs < nextMs) continue;

    MailApp.sendEmail(
      String(email).trim(),
      '【科技文選】期末心得繳交提醒',
      (userName || '同學') + ' 同學您好：\n\n提醒您尚未完成「科技文選」期末課程心得的撰寫與正式繳交。\n\n・繳交截止時間：2027/1/8 23:59\n・入口網站：https://pengu1nbest.github.io/sci-report-portal/\n\n請於截止時間前登入網站並進入「期末心得」分頁完成填寫與繳交！'
    );

    const step = freqMsMap[String(freq)] || 0;
    if (step > 0 && (isNaN(deadlineMs) || nowMs + step < deadlineMs)) {
      sheet.getRange(i + 1, 4).setValue(new Date(nowMs + step).toISOString());
    } else {
      sheet.getRange(i + 1, 6).setValue('done');
    }
  }
}
