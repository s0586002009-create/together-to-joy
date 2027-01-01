#!/bin/bash
# בונה וחותם את קובץ ההתקנה. המפתח לא נמצא במאגר: KEY ו-PASS מגיעים מבחוץ
set -e; cd "$(dirname "$0")"; J=/usr/lib/android-sdk/platforms/android-23/android.jar; rm -rf out; mkdir -p out/c
aapt2 compile --dir res -o out/res.zip
aapt2 link -I $J --manifest AndroidManifest.xml --min-sdk-version 24 --target-sdk-version 34 -o out/a.apk out/res.zip
# הגדרת האבטחה חדשה יותר מספריית הבנייה, לכן מחליפים את המזהה שלה בקובץ המוכן
python3 - <<'P'
import zipfile,struct
z=zipfile.ZipFile('out/a.apk');o=zipfile.ZipFile('out/b.apk','w')
for i in z.infolist():
    d=z.read(i)
    if i.filename=='AndroidManifest.xml':
        a,b=struct.pack('<I',0x010104eb),struct.pack('<I',0x01010527);assert d.count(a)==1;d=d.replace(a,b)
    o.writestr(i,d,i.compress_type)
o.close()
P
javac -nowarn -source 8 -target 8 -bootclasspath $J -d out/c src/com/togethertojoy/app/*.java
dalvik-exchange --dex --min-sdk-version=24 --output=out/classes.dex out/c
(cd out && zip -q b.apk classes.dex); zipalign -f 4 out/b.apk out/c.apk
apksigner sign --ks "$KEY" --ks-pass env:PASS --ks-key-alias ttj --min-sdk-version 24 --out out/TogetherToJoy.apk out/c.apk
apksigner verify --print-certs out/TogetherToJoy.apk | grep -i "SHA-256" ; ls -l out/TogetherToJoy.apk
