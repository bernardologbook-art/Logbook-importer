/* Adds the native pieces Capacitor does not generate: the IMAP plugin, the sign-in
   redirect, backup settings. Run automatically by `npm run add:android` / `add:ios`. */
const fs = require("fs"), path = require("path");
const root = path.join(__dirname, "..");
const platform = process.argv[2];
const read = p => fs.readFileSync(p, "utf8");
const write = (p, s) => fs.writeFileSync(p, s);
const SCHEME = "com.pilotlogbook.app";

if (platform === "android") {
  const dir = path.join(root, "android/app/src/main/java/com/pilotlogbook/app");
  fs.copyFileSync(path.join(root, "native/android/ImapPlugin.java"), path.join(dir, "ImapPlugin.java"));

  const ma = path.join(dir, "MainActivity.java");
  let m = read(ma);
  if (!m.includes("ImapPlugin")) {
    m = m.replace(/public class MainActivity extends BridgeActivity\s*\{\s*\}/,
`public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(ImapPlugin.class);
        super.onCreate(savedInstanceState);
    }
}`);
    write(ma, m);
  }

  const gr = path.join(root, "android/app/build.gradle");
  let g = read(gr);
  if (!g.includes("android-mail")) {
    g = g.replace(/dependencies\s*\{/, `dependencies {
    implementation 'com.sun.mail:android-mail:1.6.7'
    implementation 'com.sun.mail:android-activation:1.6.7'`);
  }
  if (!g.includes("META-INF/NOTICE.md")) {
    g = g.replace(/android\s*\{/, `android {
    packagingOptions {
        resources {
            excludes += ['META-INF/NOTICE.md', 'META-INF/LICENSE.md', 'META-INF/NOTICE', 'META-INF/LICENSE', 'META-INF/DEPENDENCIES']
        }
    }`);
  }
  if (!g.includes("signing/debug.keystore")) {
    g = g.replace(/android\s*\{/, `android {
    signingConfigs {
        debug {
            storeFile file('../../signing/debug.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
    }`);
  }
  write(gr, g);

  const mf = path.join(root, "android/app/src/main/AndroidManifest.xml");
  let x = read(mf);
  if (!x.includes('android:scheme="' + SCHEME + '"')) {
    x = x.replace("</activity>", `
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="${SCHEME}" />
            </intent-filter>
        </activity>`);
  }
  if (!x.includes("android:allowBackup")) x = x.replace("<application", '<application android:allowBackup="true"');
  write(mf, x);
  console.log("Android: native pieces applied.");
} else if (platform === "ios") {
  const dir = path.join(root, "ios/App/App");
  fs.copyFileSync(path.join(root, "native/ios/ImapPlugin.swift"), path.join(dir, "ImapPlugin.swift"));
  console.log("iOS: copied ImapPlugin.swift. Now follow the iOS steps in SETUP.md (3 short edits in Xcode).");
} else {
  console.log("usage: node scripts/apply-native.js android|ios");
}
