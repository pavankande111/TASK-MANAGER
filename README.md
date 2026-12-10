# WorkTrack — employee daily task, hours & attendance tracker

Static web app (no build step). Pages: Dashboard, Attendance, Work Calendar, Today's Task, Analyses.

## Preview now (demo mode)
Open `index.html` through any static server, or publish with GitHub Pages
(repo → Settings → Pages → deploy from branch, root folder). Demo mode ships sample employees
and stores data **in the visitor's browser only**.

## Go live for all employees (Google login + shared data)
1. Create a free project at https://console.firebase.google.com
2. Build → Authentication → enable **Google**. Add your Pages domain under Authorized domains.
3. Build → Firestore Database → create (production mode), then paste rules:
   ```
   rules_version = '2';
   service cloud.firestore { match /databases/{db}/documents {
     function me(){ return get(/databases/$(db)/documents/users/$(request.auth.uid)).data; }
     match /users/{id} { allow read: if request.auth != null; allow create: if request.auth.uid == id && request.resource.data.role == 'employee'; allow update: if request.auth.uid == id && request.resource.data.role == resource.data.role || me().role == 'manager'; }
     match /tasks/{id} { allow read, write: if request.auth != null && (me().role == 'manager' || (resource == null ? request.resource.data.uid == request.auth.uid : resource.data.uid == request.auth.uid)); }
     match /attendance/{id} { allow read, write: if request.auth != null && (me().role == 'manager' || (resource == null ? request.resource.data.uid == request.auth.uid : resource.data.uid == request.auth.uid)); }
   } }
   ```
4. Project settings → add a Web app → copy its config into `js/config.js`, set `enabled: true`.
5. Put manager emails in `managerEmails` (they get team Analytics). Others become employees.
