const {onCall,HttpsError}=require('firebase-functions/v2/https');
const {initializeApp}=require('firebase-admin/app');
const {getFirestore,FieldValue}=require('firebase-admin/firestore');
initializeApp();const db=getFirestore();

exports.enroll=onCall(async req=>{
 if(!req.auth)throw new HttpsError('unauthenticated','로그인이 필요합니다.');
 const studentId=req.auth.uid,courseId=String(req.data.courseId||'');
 if(!courseId)throw new HttpsError('invalid-argument','과목 정보가 없습니다.');
 return db.runTransaction(async tx=>{
  const courseRef=db.doc(`courses/${courseId}`),studentRef=db.doc(`students/${studentId}`),settingsRef=db.doc('system/settings');
  const [courseSnap,studentSnap,settingsSnap]=await Promise.all([tx.get(courseRef),tx.get(studentRef),tx.get(settingsRef)]);
  if(!courseSnap.exists||!studentSnap.exists)throw new HttpsError('not-found','학생 또는 과목을 찾을 수 없습니다.');
  const c=courseSnap.data(),s=studentSnap.data(),settings=settingsSnap.data()||{},selected=s.selected||[];
  if(settings.status!=='open')throw new HttpsError('failed-precondition','신청 기간이 아닙니다.');
  if(c.closed||c.taken>=c.cap)throw new HttpsError('resource-exhausted','정원이 마감되었습니다.');
  if(selected.some(x=>x.courseId===courseId||x.name===c.name))throw new HttpsError('already-exists','중복 신청입니다.');
  const categoryLimit=c.category==='주제선택'?(settings.subjectLimit||2):(settings.careerLimit||1);
  if(selected.filter(x=>x.term===c.term&&x.category===c.category).length>=categoryLimit)throw new HttpsError('failed-precondition','카테고리 신청 한도를 초과했습니다.');
  if(settings.conflict!==false&&selected.some(x=>x.term===c.term&&x.time===c.time))throw new HttpsError('failed-precondition','운영 시간이 중복됩니다.');
  const item={courseId,name:c.name,term:c.term,category:c.category,time:c.time,createdAt:Date.now()};
  tx.update(courseRef,{taken:FieldValue.increment(1)});tx.update(studentRef,{selected:[...selected,item]});
  tx.create(db.collection('auditLogs').doc(),{studentId,courseId,action:'ENROLL',at:FieldValue.serverTimestamp()});
  return {ok:true,item};
 });
});

exports.cancelEnrollment=onCall(async req=>{
 if(!req.auth)throw new HttpsError('unauthenticated','로그인이 필요합니다.');
 const studentId=req.auth.uid,courseId=String(req.data.courseId||'');
 return db.runTransaction(async tx=>{
  const courseRef=db.doc(`courses/${courseId}`),studentRef=db.doc(`students/${studentId}`);
  const [courseSnap,studentSnap]=await Promise.all([tx.get(courseRef),tx.get(studentRef)]);
  if(!courseSnap.exists||!studentSnap.exists)throw new HttpsError('not-found','정보를 찾을 수 없습니다.');
  const selected=studentSnap.data().selected||[];
  if(!selected.some(x=>x.courseId===courseId))throw new HttpsError('not-found','신청 내역이 없습니다.');
  tx.update(courseRef,{taken:FieldValue.increment(-1)});tx.update(studentRef,{selected:selected.filter(x=>x.courseId!==courseId)});
  tx.create(db.collection('auditLogs').doc(),{studentId,courseId,action:'CANCEL',at:FieldValue.serverTimestamp()});
  return {ok:true};
 });
});
