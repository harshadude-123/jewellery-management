import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { getTodayISO, isOrderDelayed, getOverdueDays, getDaysUntilDue } from '../lib/constants';
import { sendManagerEmailNotification } from '../lib/emailService';

// --- Image Helper (Spark-plan friendly compressed Data URL for uploaded designs) ---
export function compressImageToDataUrl(file, maxWidth = 720, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

// --- Activity Log ---
export async function logActivity({ actionType, description, entityId = null, entityType = 'system', performedBy, performedByName, metadata = {} }) {
  if (!db) return;
  await addDoc(collection(db, 'activityLogs'), {
    actionType,
    description,
    entityId,
    entityType,
    performedBy,
    performedByName: performedByName || 'Manager',
    metadata,
    createdAt: serverTimestamp(),
  });
}

// --- Manager Profile ---
export async function getManagerProfile(uid) {
  if (!db || !uid) return null;
  const snap = await getDoc(doc(db, 'managers', uid));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function createManagerProfile({ uid, email, fullName }) {
  if (!db) throw new Error('Firestore not configured');
  const managerRef = doc(db, 'managers', uid);
  const payload = {
    uid,
    email,
    fullName,
    role: 'manager',
    pinEnabled: false,
    pinHash: null,
    pinSalt: null,
    shopSettings: {
      shopName: 'JEWELLERY MANAGEMENT',
      phone: '',
      address: '',
      gstNumber: '',
    },
    billingSettings: {
      currency: 'INR',
      invoicePrefix: 'JM-INV',
      defaultPaymentStatus: 'Unpaid',
    },
    orderSettings: {
      defaultOrderStatus: 'Order Created',
      defaultDueDays: 7,
      approachingDueDays: 2,
      enableDelayAlerts: true,
      enableEmailAlerts: false,
    },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(managerRef, payload);
  await logActivity({
    actionType: 'Manager Setup',
    description: `Manager profile created for ${fullName}`,
    entityId: uid,
    entityType: 'manager',
    performedBy: uid,
    performedByName: fullName,
  });
  return payload;
}

export async function updateManagerProfile(uid, updates, performedByName) {
  if (!db) throw new Error('Firestore not configured');
  await updateDoc(doc(db, 'managers', uid), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
  await logActivity({
    actionType: 'Profile / Settings Updated',
    description: 'Updated manager profile or system settings',
    entityId: uid,
    entityType: 'manager',
    performedBy: uid,
    performedByName,
  });
}

// --- Metal Rates ---
export function subscribeMetalRates(callback) {
  if (!db) return () => {};
  const q = query(collection(db, 'metalRates'), orderBy('metalType', 'asc'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

export async function upsertMetalRate({ metalType, quality, ratePerGram, performedBy, performedByName }) {
  if (!db) throw new Error('Firestore not configured');
  const rateNum = Number(ratePerGram);
  if (Number.isNaN(rateNum) || rateNum < 0) throw new Error('Invalid metal rate');
  const docId = `${metalType}_${quality}`.replace(/[^a-zA-Z0-9_-]/g, '_');
  await setDoc(
    doc(db, 'metalRates', docId),
    {
      metalType,
      quality,
      ratePerGram: rateNum,
      unit: 'g',
      updatedBy: performedBy,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  await logActivity({
    actionType: 'Rate Update',
    description: `Updated ${metalType} (${quality}) rate to ₹${rateNum.toFixed(2)}/g`,
    entityId: docId,
    entityType: 'metalRate',
    performedBy,
    performedByName,
  });
}

// --- Unique Order ID Generator ---
export async function generateUniqueOrderId() {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const prefix = `JM-${yy}${mm}${dd}`;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const rand = String(Math.floor(1000 + Math.random() * 9000));
    const candidate = `${prefix}-${rand}`;
    if (!db) return candidate;
    const q = query(collection(db, 'orders'), where('orderId', '==', candidate));
    const snap = await getDocs(q);
    if (snap.empty) return candidate;
  }
  return `${prefix}-${Date.now().toString().slice(-4)}`;
}

// --- Orders ---
export function subscribeOrders(callback) {
  if (!db) return () => {};
  const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

export function subscribeGoldsmithOrders(goldsmithUid, callback) {
  if (!db || !goldsmithUid) return () => {};
  const q = query(
    collection(db, 'orders'),
    where('assignedGoldsmithUid', '==', goldsmithUid)
  );
  return onSnapshot(q, (snap) => {
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    items.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    callback(items);
  });
}

export async function createOrder(orderData, manager) {
  if (!db) throw new Error('Firestore not configured');

  // Ensure unique Order ID
  const q = query(collection(db, 'orders'), where('orderId', '==', orderData.orderId));
  const existing = await getDocs(q);
  const finalOrderId = existing.empty ? orderData.orderId : await generateUniqueOrderId();

  const finalAmount = Number(orderData.finalAmount || 0);
  const advancePaid = Number(orderData.advancePaid || 0);
  const remainingBalance = Math.max(0, finalAmount - advancePaid);
  const paymentStatus =
    advancePaid <= 0 ? 'Unpaid' : advancePaid >= finalAmount ? 'Paid' : 'Partially Paid';

  const nowIso = new Date().toISOString();
  const docRef = await addDoc(collection(db, 'orders'), {
    ...orderData,
    orderId: finalOrderId,
    advancePaid,
    remainingBalance,
    paymentStatus,
    assignedGoldsmithId: null,
    assignedGoldsmithName: null,
    assignedGoldsmithUid: null,
    assignmentStatus: 'Unassigned',
    orderStatus: orderData.orderStatus || 'Order Created',
    createdBy: manager.uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    completedAt: null,
    deliveredAt: null,
    history: [
      {
        action: 'Order Created',
        by: manager.fullName,
        at: nowIso,
        note: `Order created with estimated amount ₹${finalAmount.toFixed(2)}`,
      },
    ],
  });

  await createNotification({
    type: 'Order Created',
    title: `New Order ${finalOrderId}`,
    message: `${orderData.orderName} for ${orderData.customerName} created (₹${finalAmount.toFixed(2)}).`,
    orderId: finalOrderId,
    orderDocId: docRef.id,
    targetManagerUid: manager.uid,
  });

  await logActivity({
    actionType: 'Order Created',
    description: `Created order ${finalOrderId} (${orderData.orderName}) for ${orderData.customerName}`,
    entityId: docRef.id,
    entityType: 'order',
    performedBy: manager.uid,
    performedByName: manager.fullName,
  });

  return { id: docRef.id, orderId: finalOrderId };
}

export async function updateOrder(orderDocId, updates, manager, logDescription = 'Updated order details') {
  if (!db) throw new Error('Firestore not configured');
  const orderRef = doc(db, 'orders', orderDocId);
  const snap = await getDoc(orderRef);
  if (!snap.exists()) throw new Error('Order not found');
  const current = snap.data();

  const history = Array.isArray(current.history) ? [...current.history] : [];
  history.push({
    action: 'Order Edited',
    by: manager.fullName,
    at: new Date().toISOString(),
    note: logDescription,
  });

  await updateDoc(orderRef, {
    ...updates,
    history,
    updatedAt: serverTimestamp(),
  });

  await logActivity({
    actionType: 'Order Edited',
    description: `${current.orderId}: ${logDescription}`,
    entityId: orderDocId,
    entityType: 'order',
    performedBy: manager.uid,
    performedByName: manager.fullName,
  });
}

export async function assignGoldsmithToOrder({ orderDocId, goldsmith, note = '', manager }) {
  if (!db) throw new Error('Firestore not configured');
  const orderRef = doc(db, 'orders', orderDocId);
  const snap = await getDoc(orderRef);
  if (!snap.exists()) throw new Error('Order not found');
  const current = snap.data();

  const isReassign = Boolean(current.assignedGoldsmithId);
  const history = Array.isArray(current.history) ? [...current.history] : [];
  history.push({
    action: isReassign ? 'Goldsmith Reassigned' : 'Assigned to Goldsmith',
    by: manager.fullName,
    at: new Date().toISOString(),
    note: `Assigned to ${goldsmith.fullName}${note ? ` — "${note}"` : ''}`,
  });

  await updateDoc(orderRef, {
    assignedGoldsmithId: goldsmith.id,
    assignedGoldsmithName: goldsmith.fullName,
    assignedGoldsmithUid: goldsmith.authUid || null,
    assignmentStatus: 'Assigned',
    assignmentNote: note,
    assignedAt: serverTimestamp(),
    orderStatus: 'Assigned to Goldsmith',
    history,
    updatedAt: serverTimestamp(),
  });

  await createNotification({
    type: 'Order Assigned',
    title: `Order ${current.orderId} Assigned`,
    message: `Assigned ${current.orderName} to goldsmith ${goldsmith.fullName}. Due ${current.dueDate}.`,
    orderId: current.orderId,
    orderDocId,
    goldsmithId: goldsmith.id,
    targetManagerUid: manager.uid,
  });

  await logActivity({
    actionType: 'Goldsmith Assignment',
    description: `${isReassign ? 'Reassigned' : 'Assigned'} ${current.orderId} to ${goldsmith.fullName}`,
    entityId: orderDocId,
    entityType: 'order',
    performedBy: manager.uid,
    performedByName: manager.fullName,
  });
}

export async function updateOrderStatus({ orderDocId, newStatus, actorName, actorUid, note = '', managerEmail = '', isGoldsmith = false }) {
  if (!db) throw new Error('Firestore not configured');
  const orderRef = doc(db, 'orders', orderDocId);
  const snap = await getDoc(orderRef);
  if (!snap.exists()) throw new Error('Order not found');
  const current = snap.data();

  const history = Array.isArray(current.history) ? [...current.history] : [];
  history.push({
    action: `Status → ${newStatus}`,
    by: actorName,
    at: new Date().toISOString(),
    note: note || `Status changed from ${current.orderStatus} to ${newStatus}`,
  });

  const payload = {
    orderStatus: newStatus,
    history,
    updatedAt: serverTimestamp(),
  };

  if (newStatus === 'Completed') {
    payload.completedAt = serverTimestamp();
  }
  if (newStatus === 'Delivered') {
    payload.deliveredAt = serverTimestamp();
  }

  await updateDoc(orderRef, payload);

  // Notification mapping
  let notifType = null;
  let notifTitle = `Order ${current.orderId} Updated`;
  let notifMessage = `Status updated to ${newStatus}.`;

  if (newStatus === 'In Production') {
    notifType = 'Goldsmith Started Production';
    notifTitle = `Production Started: ${current.orderId}`;
    notifMessage = `${current.assignedGoldsmithName || actorName} started production on ${current.orderName}.`;
  } else if (newStatus === 'Completed') {
    notifType = 'Goldsmith Completed Work';
    notifTitle = `Work Completed: ${current.orderId}`;
    notifMessage = `${current.assignedGoldsmithName || actorName} marked ${current.orderName} as Completed. Manager review required.`;
  } else if (newStatus === 'Manager Review') {
    notifType = 'Manager Review Required';
    notifTitle = `Review Required: ${current.orderId}`;
    notifMessage = `${current.orderName} is awaiting manager quality review.`;
  } else if (newStatus === 'Ready for Delivery') {
    notifType = 'Order Ready for Delivery';
    notifTitle = `Ready for Delivery: ${current.orderId}`;
    notifMessage = `${current.orderName} for ${current.customerName} is approved and ready for delivery.`;
  } else if (newStatus === 'Delivered') {
    notifType = 'Order Delivered';
    notifTitle = `Order Delivered: ${current.orderId}`;
    notifMessage = `${current.orderName} has been delivered to ${current.customerName}.`;
  }

  if (notifType) {
    await createNotification({
      type: notifType,
      title: notifTitle,
      message: notifMessage,
      orderId: current.orderId,
      orderDocId,
      targetManagerUid: current.createdBy || actorUid,
    });
  }

  if (newStatus === 'Completed' && managerEmail) {
    await sendManagerEmailNotification({
      toEmail: managerEmail,
      managerName: 'Manager',
      subject: notifTitle,
      message: notifMessage,
      orderId: current.orderId,
    });
  }

  await logActivity({
    actionType: 'Status Change',
    description: `${current.orderId} status changed to ${newStatus} by ${actorName}`,
    entityId: orderDocId,
    entityType: 'order',
    performedBy: actorUid,
    performedByName: actorName,
    metadata: { isGoldsmith },
  });
}

export async function recordOrderPayment({ orderDocId, amount, method = 'Cash', note = '', manager }) {
  if (!db) throw new Error('Firestore not configured');
  const amt = Number(amount);
  if (Number.isNaN(amt) || amt <= 0) throw new Error('Payment amount must be greater than zero');

  const orderRef = doc(db, 'orders', orderDocId);
  const snap = await getDoc(orderRef);
  if (!snap.exists()) throw new Error('Order not found');
  const current = snap.data();

  const finalAmount = Number(current.finalAmount || 0);
  const newAdvance = Number(current.advancePaid || 0) + amt;
  const remainingBalance = Math.max(0, finalAmount - newAdvance);
  const paymentStatus = newAdvance >= finalAmount ? 'Paid' : 'Partially Paid';

  await addDoc(collection(db, 'paymentRecords'), {
    orderDocId,
    orderId: current.orderId,
    customerName: current.customerName,
    amount: amt,
    method,
    note,
    recordedBy: manager.uid,
    recordedAt: serverTimestamp(),
  });

  const history = Array.isArray(current.history) ? [...current.history] : [];
  history.push({
    action: 'Payment Recorded',
    by: manager.fullName,
    at: new Date().toISOString(),
    note: `Received ₹${amt.toFixed(2)} via ${method}. Status: ${paymentStatus}`,
  });

  await updateDoc(orderRef, {
    advancePaid: newAdvance,
    remainingBalance,
    paymentStatus,
    history,
    updatedAt: serverTimestamp(),
  });

  await createNotification({
    type: 'Payment/Billing Updates',
    title: `Payment Recorded: ${current.orderId}`,
    message: `₹${amt.toFixed(2)} received from ${current.customerName} (${paymentStatus}).`,
    orderId: current.orderId,
    orderDocId,
    targetManagerUid: manager.uid,
  });

  await logActivity({
    actionType: 'Billing Update',
    description: `Recorded ₹${amt.toFixed(2)} (${method}) for ${current.orderId}`,
    entityId: orderDocId,
    entityType: 'order',
    performedBy: manager.uid,
    performedByName: manager.fullName,
  });
}

export async function deleteOrder(orderDocId, orderId, manager) {
  if (!db) throw new Error('Firestore not configured');
  await deleteDoc(doc(db, 'orders', orderDocId));
  await logActivity({
    actionType: 'Order Deleted',
    description: `Deleted/Cancelled order ${orderId}`,
    entityId: orderDocId,
    entityType: 'order',
    performedBy: manager.uid,
    performedByName: manager.fullName,
  });
}

// --- Goldsmiths ---
export function subscribeGoldsmiths(callback) {
  if (!db) return () => {};
  const q = query(collection(db, 'goldsmiths'), orderBy('fullName', 'asc'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

export async function addGoldsmith(data, manager) {
  if (!db) throw new Error('Firestore not configured');
  const docRef = await addDoc(collection(db, 'goldsmiths'), {
    ...data,
    status: data.status || 'Active',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await logActivity({
    actionType: 'Goldsmith Added',
    description: `Added goldsmith ${data.fullName} (${data.specialisation})`,
    entityId: docRef.id,
    entityType: 'goldsmith',
    performedBy: manager.uid,
    performedByName: manager.fullName,
  });
  return docRef.id;
}

export async function updateGoldsmith(id, updates, manager) {
  if (!db) throw new Error('Firestore not configured');
  await updateDoc(doc(db, 'goldsmiths', id), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
  await logActivity({
    actionType: 'Goldsmith Updated',
    description: `Updated goldsmith ${updates.fullName || id}`,
    entityId: id,
    entityType: 'goldsmith',
    performedBy: manager.uid,
    performedByName: manager.fullName,
  });
}

export async function reassignPendingOrdersFromGoldsmith({ fromGoldsmithId, toGoldsmith, manager }) {
  if (!db) throw new Error('Firestore not configured');
  const q = query(collection(db, 'orders'), where('assignedGoldsmithId', '==', fromGoldsmithId));
  const snap = await getDocs(q);
  const batch = writeBatch(db);
  let count = 0;

  snap.docs.forEach((orderDoc) => {
    const data = orderDoc.data();
    if (data.orderStatus !== 'Delivered' && data.orderStatus !== 'Completed' && data.orderStatus !== 'Ready for Delivery') {
      const history = Array.isArray(data.history) ? [...data.history] : [];
      history.push({
        action: 'Goldsmith Reassigned',
        by: manager.fullName,
        at: new Date().toISOString(),
        note: `Reassigned to ${toGoldsmith.fullName} due to deactivation`,
      });
      batch.update(orderDoc.ref, {
        assignedGoldsmithId: toGoldsmith.id,
        assignedGoldsmithName: toGoldsmith.fullName,
        assignedGoldsmithUid: toGoldsmith.authUid || null,
        history,
        updatedAt: serverTimestamp(),
      });
      count += 1;
    }
  });

  if (count > 0) {
    await batch.commit();
    await logActivity({
      actionType: 'Bulk Reassignment',
      description: `Reassigned ${count} pending order(s) to ${toGoldsmith.fullName}`,
      entityId: toGoldsmith.id,
      entityType: 'goldsmith',
      performedBy: manager.uid,
      performedByName: manager.fullName,
    });
  }
  return count;
}

// --- Notifications & Automatic Delay Detection ---
export function subscribeNotifications(callback) {
  if (!db) return () => {};
  const q = query(collection(db, 'notifications'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

export async function createNotification({ type, title, message, orderId = null, orderDocId = null, goldsmithId = null, targetManagerUid = null, dedupeKey = null }) {
  if (!db) return;
  if (dedupeKey) {
    const q = query(collection(db, 'notifications'), where('dedupeKey', '==', dedupeKey));
    const existing = await getDocs(q);
    if (!existing.empty) return;
  }
  await addDoc(collection(db, 'notifications'), {
    type,
    title,
    message,
    orderId,
    orderDocId,
    goldsmithId,
    dedupeKey: dedupeKey || null,
    targetManagerUid,
    isRead: false,
    isArchived: false,
    createdAt: serverTimestamp(),
  });
}

export async function runDelayAndDeadlineChecks(orders, manager) {
  if (!db || !orders?.length || !manager) return;
  const today = getTodayISO();
  const approachingThreshold = manager.orderSettings?.approachingDueDays ?? 2;

  for (const order of orders) {
    if (isOrderDelayed(order)) {
      const daysOverdue = getOverdueDays(order.dueDate);
      const dedupeKey = `delay_${order.id}_${today}`;
      await createNotification({
        type: 'Order Delayed',
        title: `Order Delayed: ${order.orderId} (${daysOverdue}d overdue)`,
        message: `${order.orderName} for ${order.customerName} crossed due date ${order.dueDate}. ${
          order.assignedGoldsmithName ? `Assigned to ${order.assignedGoldsmithName}.` : 'Unassigned.'
        }`,
        orderId: order.orderId,
        orderDocId: order.id,
        targetManagerUid: manager.uid,
        dedupeKey,
      });

      if (manager.orderSettings?.enableEmailAlerts && manager.email) {
        await sendManagerEmailNotification({
          toEmail: manager.email,
          managerName: manager.fullName,
          subject: `Delayed Order Alert: ${order.orderId}`,
          message: `${order.orderName} for ${order.customerName} is ${daysOverdue} day(s) overdue.`,
          orderId: order.orderId,
        });
      }
    } else if (
      order.orderStatus !== 'Delivered' &&
      order.orderStatus !== 'Ready for Delivery' &&
      order.orderStatus !== 'Completed'
    ) {
      const daysLeft = getDaysUntilDue(order.dueDate);
      if (daysLeft !== null && daysLeft >= 0 && daysLeft <= approachingThreshold) {
        const dedupeKey = `due_${order.id}_${today}`;
        await createNotification({
          type: 'Order Approaching Due Date',
          title: `Due Soon: ${order.orderId} (${daysLeft === 0 ? 'Due Today' : `${daysLeft}d left`})`,
          message: `${order.orderName} for ${order.customerName} is due on ${order.dueDate}.`,
          orderId: order.orderId,
          orderDocId: order.id,
          targetManagerUid: manager.uid,
          dedupeKey,
        });
      }
    }
  }
}

export async function markNotificationRead(id) {
  if (!db) return;
  await updateDoc(doc(db, 'notifications', id), { isRead: true });
}

export async function markAllNotificationsRead(notifications) {
  if (!db || !notifications?.length) return;
  const batch = writeBatch(db);
  notifications.forEach((n) => {
    if (!n.isRead) {
      batch.update(doc(db, 'notifications', n.id), { isRead: true });
    }
  });
  await batch.commit();
}

export async function archiveNotifications(notifications) {
  if (!db || !notifications?.length) return;
  const batch = writeBatch(db);
  notifications.forEach((n) => {
    batch.update(doc(db, 'notifications', n.id), { isArchived: true, isRead: true });
  });
  await batch.commit();
}

// --- Activity Logs Subscription ---
export function subscribeActivityLogs(callback) {
  if (!db) return () => {};
  const q = query(collection(db, 'activityLogs'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

// --- Payment Records Subscription ---
export function subscribePaymentRecords(orderDocId, callback) {
  if (!db || !orderDocId) return () => {};
  const q = query(
    collection(db, 'paymentRecords'),
    where('orderDocId', '==', orderDocId)
  );
  return onSnapshot(q, (snap) => {
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    items.sort((a, b) => (b.recordedAt?.seconds || 0) - (a.recordedAt?.seconds || 0));
    callback(items);
  });
}

// --- Design Gallery ---
export function subscribeDesignGallery(callback) {
  if (!db) return () => {};
  const q = query(collection(db, 'designGallery'), orderBy('createdAt', 'desc'));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  });
}

export async function addCustomDesign({ name, category, imageUrl, manager }) {
  if (!db) throw new Error('Firestore not configured');
  await addDoc(collection(db, 'designGallery'), {
    name,
    category,
    imageUrl,
    isCustom: true,
    createdBy: manager.uid,
    createdAt: serverTimestamp(),
  });
}
