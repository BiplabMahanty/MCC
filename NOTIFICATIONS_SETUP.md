# Android publication notifications

Implemented events are Exam Published and Result Published. Admins open Notifications from their dashboard to control the master switch and both event switches. Settings default to enabled. Publication offers Notify students or Publish silently when the corresponding institute setting permits delivery.

Register Android package `com.coaching.demo` in Firebase. Place its client configuration at `mcc_mobile/google-services.json`, or set `GOOGLE_SERVICES_JSON` to its path. Rebuild with `npx expo prebuild --platform android` followed by `npx expo run:android`. Existing development clients need rebuilding. Expo Go cannot receive these native Firebase notifications.

Set backend `GOOGLE_APPLICATION_CREDENTIALS` to the absolute path of a Firebase service-account JSON file provisioned through deployment secrets. Never put the service-account file in the mobile app. Start MongoDB, Redis and the backend. The backend starts the BullMQ worker. Pending notifications are recovered every 15 seconds. No exam reminder or cron job is configured.

History works without Firebase credentials. Push remains pending until backend credentials are supplied. FCM acceptance does not prove device delivery. Retries can occasionally redisplay a notification after a process crash. The Android notification tag replaces the previous tray entry.

Deduplication currently allows one notification per event, exam and student. Unpublishing and republishing does not send another notification to an already notified student.

Test on a physical Android device with two student accounts in different batches. Publish an exam and its results, verify targeting, unread history and tap navigation in foreground, background and after closing the app. Test both institute toggles, silent publication and logout. Publication notifications require a published, nondeleted exam at delivery time.

Remaining operational validation requires Firebase project configuration and a rebuilt device app. Database publication and notification creation are separate writes. A MongoDB failure during notification creation is logged and can leave a published event without a notification.
