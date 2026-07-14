/* 실제 운영용 Firebase 저장소 예시: npm 또는 CDN 모듈 환경에서 사용 */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js';
import { getFirestore, doc, runTransaction, serverTimestamp } from 'https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js';
import { firebaseConfig } from './firebase.example.js';
const app=initializeApp(firebaseConfig);
export const firestore=getFirestore(app);

export async function enrollWithServerTransaction({studentId,courseId,term,category,time,limits}){
  return runTransaction(firestore,async tx=>{
    const courseRef=doc(firestore,'courses',courseId);
    const studentRef=doc(firestore,'students',studentId);
    const courseSnap=await tx.get(courseRef), studentSnap=await tx.get(studentRef);
    if(!courseSnap.exists()||!studentSnap.exists())throw new Error('NOT_FOUND');
    const course=courseSnap.data(),student=studentSnap.data(),selected=student.selected||[];
    if(course.closed||course.taken>=course.cap)throw new Error('FULL');
    if(selected.some(x=>x.courseId===courseId))throw new Error('DUPLICATE');
    if(selected.filter(x=>x.term===term&&x.category===category).length>=limits[category])throw new Error('LIMIT');
    if(selected.some(x=>x.term===term&&x.time===time))throw new Error('TIME_CONFLICT');
    tx.update(courseRef,{taken:course.taken+1});
    tx.update(studentRef,{selected:[...selected,{courseId,term,category,time,createdAt:Date.now()}]});
    tx.set(doc(firestore,'auditLogs',crypto.randomUUID()),{studentId,courseId,action:'ENROLL',at:serverTimestamp()});
    return {ok:true};
  });
}
