# WorkTrack — employee daily task, hours & attendance tracker

Static web app (no build step). Pages: Dashboard, Attendance, Work Calendar, Today's Task, Analyses.

## Preview now (demo mode)
Open `index.html` through any static server, or publish with GitHub Pages
(repo → Settings → Pages → deploy from branch, root folder). Demo mode ships sample employees
and stores data **in the visitor's browser only**.

## Go live for all employees (Google login + shared data)
1. Create a free project at https://console.firebase.google.com
2. Build → Authentication → enable **Google**. Add your Pages domain under Authorized domains.
3. Build → **Realtime Database** → Create → locked mode, then Rules tab, paste:
   ```
   {"rules":{".read":false,".write":false,
     "users":{".read":"auth!=null",".indexOn":["uid"],"$id":{".write":"auth!=null && (auth.uid==$id || root.child('users/'+auth.uid+'/role').val()=='manager')"}},
     "tasks":{".read":"auth!=null",".indexOn":["uid"],"$id":{".write":"auth!=null && (root.child('users/'+auth.uid+'/role').val()=='manager' || newData.child('uid').val()==auth.uid)"}},
     "attendance":{".read":"auth!=null",".indexOn":["uid"],"$id":{".write":"auth!=null && (root.child('users/'+auth.uid+'/role').val()=='manager' || newData.child('uid').val()==auth.uid)"}}}}
   ```
4. Project settings → add a Web app → copy its config into `js/config.js`, set `enabled: true`.
5. Put manager emails in `managerEmails` (they get team Analytics). Others become employees.
