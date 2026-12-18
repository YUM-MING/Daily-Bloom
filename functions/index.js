/**
 * Daily Bloom - Cloud Functions
 *
 * sendPushOnNotification:
 *   Whenever the web app writes a document to `notifications/{id}`, look up the
 *   recipient's saved FCM tokens (users/{uid}.fcmTokens) and send a web push.
 *   The browser's service worker (service-worker.js) shows it, so the user gets
 *   the alert even when Daily Bloom is closed.
 *
 * Deploy (requires the Blaze plan):  firebase deploy --only functions
 */
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { setGlobalOptions } = require("firebase-functions/v2");
const admin = require("firebase-admin");

admin.initializeApp();
setGlobalOptions({ region: "asia-northeast3", maxInstances: 10 }); // Seoul

const TYPE_LABEL = { bloom: "🌸 Bloom", tag: "📌 Tag", comment: "💬 Bloom" };

exports.sendPushOnNotification = onDocumentCreated("notifications/{notiId}", async (event) => {
  const noti = event.data && event.data.data();
  if (!noti || !noti.toUserId) return;

  const userRef = admin.firestore().collection("users").doc(noti.toUserId);
  const userSnap = await userRef.get();
  const tokens = (userSnap.exists && userSnap.data().fcmTokens) || [];
  if (tokens.length === 0) return;

  // Deep link back into the app (main.js opens ?date=YYYY-MM-DD on login)
  const url = noti.date ? `/?date=${noti.date}` : "/";

  const message = {
    tokens,
    // Data-only message: service-worker.js decides how to display it
    data: {
      title: `Daily Bloom · ${TYPE_LABEL[noti.type] || "🌸"}`,
      body: String(noti.message || "You have a new bloom!").slice(0, 200),
      url,
      notiId: event.params.notiId,
    },
    webpush: {
      headers: { Urgency: "high", TTL: String(7 * 24 * 60 * 60) },
    },
  };

  const response = await admin.messaging().sendEachForMulticast(message);

  // Drop tokens that are no longer valid (user uninstalled / cleared site data)
  const stale = [];
  response.responses.forEach((r, i) => {
    if (r.success) return;
    const code = r.error && r.error.code;
    if (code === "messaging/registration-token-not-registered" ||
        code === "messaging/invalid-registration-token" ||
        code === "messaging/invalid-argument") {
      stale.push(tokens[i]);
    }
  });
  if (stale.length > 0) {
    await userRef.update({ fcmTokens: admin.firestore.FieldValue.arrayRemove(...stale) });
  }

  console.log(`push: ${response.successCount} sent, ${response.failureCount} failed, ${stale.length} stale removed`);
});
