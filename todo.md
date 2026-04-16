## Pre-release Android Firebase setup (package `com.roccorosadev.visitbrindisimontagna`)

- [ ] Crea app Android in Firebase Console → Impostazioni progetto → Le tue app → Android: usa package `com.roccorosadev.visitbrindisimontagna`, registra SHA-1 e SHA-256 del keystore di prerelease (quelle usate da EAS/Gradle).
- [ ] Scarica `google-services.json` e aggiungilo alla build Android (per Expo config `android.googleServicesFile` o `android/app/google-services.json` se bare).
- [ ] Crea anche una Web App in Firebase (icona `</>`) per ottenere `apiKey`, `authDomain`, `projectId`, `appId` da mettere in `mobile/src/config/firebase.js` (usa il progetto reale, non l’emulatore).
- [ ] In Authentication → Metodo di accesso: abilita Google e Facebook; per Apple non serve su Android ma puoi lasciarla pronta per iOS.
  - Google: il client Web verrà usato per verificare l’idToken; assicurati che `authDomain` punti al dominio del progetto.
  - Facebook: inserisci App ID/Secret, aggiungi key-hash del keystore prerelease e URI di redirect proposti da Firebase.
- [ ] In Configurazione progetto → Generali: verifica che i dati pubblici corrispondano ai valori usati in app (projectId `new-horizon-vm-dafc8`, ecc.).
- [ ] Nella app, usa `EXPO_PUBLIC_USE_FIREBASE_EMULATOR=false` per la prerelease (l’emulatore non supporta i social).
- [ ] Installa dipendenze necessarie per login (es. `expo-crypto`, `expo-auth-session`, eventuali SDK Facebook/Google) e ricostruisci la build Android con lo stesso keystore registrato.
