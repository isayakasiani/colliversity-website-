# COLLIVERSITY Website (starter)

This is a responsive React/Vite website starter based on the uploaded Android project's visible workflows and brand assets. It currently runs as a **prototype** with local sample content and a role selector. It does not yet authenticate real users or read/write Firestore.

## Run locally
1. Install Node.js 20 or newer.
2. Open this folder in a terminal.
3. Run `npm install`
4. Run `npm run dev`

## Next integration step: Firebase Web app
The Android project contains Firebase Android configuration and Firestore/Auth dependencies, but no Firebase Web app configuration. In Firebase Console, open project `gen-lang-client-0080091590`, add a Web app, enable the desired sign-in providers, and copy the Web SDK configuration. Then configure `src/firebase.js` and implement role-based access and Firestore rules before using real student data.

Do not treat the prototype's role selector as security. Authorization must be enforced in Firebase rules and trusted backend logic. Do not upload real student information until rules are tested.
