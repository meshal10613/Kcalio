import * as webPush from "web-push";

const keys = webPush.generateVAPIDKeys();
console.log("Generated VAPID keys for Web Push:\n");
console.log(`VAPID_PUBLIC_KEY="${keys.publicKey}"`);
console.log(`VAPID_PRIVATE_KEY="${keys.privateKey}"`);
console.log(`VAPID_SUBJECT="mailto:admin@kcalio.local"`);
