import {initializeApp} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import {getAuth,GoogleAuthProvider,signInWithPopup,onAuthStateChanged,signOut} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {getFirestore,collection,doc,onSnapshot,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import {firebaseConfig} from './firebase-config.js';
import {actorFor,content,changesBetween,assertRevision,validateContent,applyPlaceChange,readPlaces,mergePlaces,parsePlaceImport} from './model.js?v=455ca0ca68a2';

// Live listeners are intentional: changes must appear on both household phones.
// No persistent Firestore cache; logout removes records from the page.
export function connect({onUser,onRecords,onStatus,onPlaces}) {
  if(!firebaseConfig?.projectId)throw Error('The shared service is still being configured. Your preview has not been changed.');
  const app=initializeApp(firebaseConfig),auth=getAuth(app),db=getFirestore(app,'household');
  const notes=collection(db,'households','gelman-kuhn','records');
  const placeDoc=onPlaces?doc(db,'households','gelman-kuhn','settings','places'):null;
  let stop=null,stopPlaces=null,actor=null,ready=false,epoch=0;
  const display=(id,d)=>({...content(d),id,addedBy:d.addedBy,updatedBy:d.updatedBy,revision:d.revision,
    created:d.createdAt?.toDate().toISOString()||'',updated:d.updatedAt?.toDate().toISOString()||''});
  onAuthStateChanged(auth,async user=>{
    const generation=++epoch;stop?.();stop=null;stopPlaces?.();stopPlaces=null;ready=false;actor=actorFor(user);onRecords([]);onUser(null);
    if(!user){onStatus('Sign in to your shared space.');return;}
    let token;
    try{token=await user.getIdTokenResult();}
    catch{onStatus('Could not verify your account. Reconnect and try signing in again.');return;}
    if(!actor || token.signInProvider!=='google.com'){
      await signOut(auth);onStatus('This space is only available to the two invited Google accounts.');return;
    }
    if(generation!==epoch)return;
    onUser({actor,email:user.email});onStatus('Loading your household…');
    stop=onSnapshot(notes,{includeMetadataChanges:true},snapshot=>{
      if(generation!==epoch)return;
      if(snapshot.metadata.hasPendingWrites)return;
      ready=!snapshot.metadata.fromCache;
      const rows=snapshot.docs.filter(d=>!d.data().deleted).map(d=>display(d.id,d.data()));
      rows.sort((a,b)=>b.updated.localeCompare(a.updated));onRecords(rows);
      onStatus(ready?'Shared and up to date.':'Reconnecting. Saving is paused until you are online.');
    },()=>{ready=false;onRecords([]);onStatus('Could not load shared notes. Check your connection and account access.');});
    if(placeDoc)stopPlaces=onSnapshot(placeDoc,{includeMetadataChanges:true},snapshot=>{
      if(generation!==epoch||snapshot.metadata.hasPendingWrites||snapshot.metadata.fromCache)return;
      onPlaces(readPlaces(snapshot.data()?.rooms));
    },()=>{if(generation===epoch)onPlaces(null);});
  });
  async function updatePlaces(update) {
    if(!auth.currentUser||!actor||!placeDoc)throw Error('Sign in before updating places.');
    const generation=epoch;
    await runTransaction(db,async tx=>{
      const snapshot=await tx.get(placeDoc);
      if(generation!==epoch)throw Error('Your account changed. Sign in again.');
      const rooms=JSON.stringify(update(readPlaces(snapshot.data()?.rooms)));
      if(rooms.length>24000)throw Error('Your shared list is full.');
      tx.set(placeDoc,{rooms,updatedAt:serverTimestamp()});
    });
  }
  return {
    changePlaces(change){
      return updatePlaces(rooms=>applyPlaceChange(rooms,change));
    },
    importPlaces(value){
      const additions=parsePlaceImport(value);
      return updatePlaces(rooms=>mergePlaces(rooms,additions));
    },
    async assist(data){
      if(!auth.currentUser||!actor)throw Error('Sign in before using AI.');
      const generation=epoch;
      const token=await auth.currentUser.getIdToken();
      if(generation!==epoch)throw Error('Your account changed. Try again.');
      const response=await fetch('https://remy-git-875617979437.us-east4.run.app/happy-together/cleanup',{
        method:'POST',headers:{'Authorization':'Bearer '+token,'Content-Type':'application/json'},
        body:JSON.stringify({action:'cleanup',title:data.title,body:data.body}),
        signal:AbortSignal.timeout(60000),credentials:'omit'
      });
      if(generation!==epoch)throw Error('Your account changed. The suggestion was discarded.');
      const result=await response.json();
      if(!response.ok)throw Error(typeof result.detail==='string'?result.detail:'Claude is unavailable.');
      return result;
    },
    async login(){const provider=new GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});await signInWithPopup(auth,provider);},
    async logout(){await signOut(auth);},
    async save(before,after){
      const user=auth.currentUser,person=actor,generation=epoch;
      if(!user||!person||!ready)throw Error('Reconnect and sign in before saving. Your draft is still here.');
      const changes=changesBetween(before,after);
      if(!changes.length)return;
      if(changes.length>40)throw Error('Import up to 40 notes at a time.');
      for(const c of changes) if(c.after)validateContent(content(c.after));
      await runTransaction(db,async tx=>{
        const loaded=await Promise.all(changes.map(c=>tx.get(doc(notes,c.id))));
        if(generation!==epoch)throw Error('Your account changed. Sign in again before saving.');
        changes.forEach((c,i)=>{
          const old=loaded[i].exists()?loaded[i].data():null;
          assertRevision(old,c.before);
          const payload=c.after?content(c.after):content(old);
          tx.set(doc(notes,c.id),{...payload,addedBy:old?.addedBy||person,updatedBy:person,
            createdUid:old?.createdUid||user.uid,updatedUid:user.uid,
            createdAt:old?.createdAt||serverTimestamp(),updatedAt:serverTimestamp(),
            revision:(old?.revision||0)+1,deleted:!c.after});
        });
      });
      return changes.map(c=>({id:c.id,before:c.before,revision:(c.before?.revision||0)+1}));
    },
    async undo(journal){
      const user=auth.currentUser,person=actor,generation=epoch;
      if(!user||!person||!ready)throw Error('Reconnect and sign in before undoing.');
      await runTransaction(db,async tx=>{
        const loaded=await Promise.all(journal.map(c=>tx.get(doc(notes,c.id))));
        if(generation!==epoch)throw Error('Your account changed. Sign in again.');
        journal.forEach((c,i)=>{
          const old=loaded[i].exists()?loaded[i].data():null;
          assertRevision(old,{revision:c.revision});
          tx.set(doc(notes,c.id),{...old,...content(c.before||old),updatedBy:person,updatedUid:user.uid,
            updatedAt:serverTimestamp(),revision:old.revision+1,deleted:!c.before});
        });
      });
    }
  };
}
